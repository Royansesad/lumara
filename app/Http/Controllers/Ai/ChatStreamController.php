<?php

namespace App\Http\Controllers\Ai;

use App\Events\ConversationUpdated;
use App\Http\Controllers\Controller;
use App\Jobs\GenerateConversationTitle;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use App\Models\UserPreference;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\Ai\Dto\Usage;
use App\Services\Ai\HistorySelector;
use App\Services\Ai\SystemPrompt;
use App\Services\Ai\UsageRecorder;
use App\Services\Moderation\Guardrail;
use App\Services\Moderation\PromptRedactor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ChatStreamController extends Controller
{
    private const CHECKPOINT_SECONDS = 2.0;

    private const MAX_MODEL_ATTEMPTS = 3;

    public function __invoke(
        Request $request,
        Conversation $conversation,
        AiManager $ai,
        UsageRecorder $usage,
        HistorySelector $historySelector,
        SystemPrompt $systemPromptBuilder,
    ): StreamedResponse|JsonResponse {
        abort_unless($conversation->user_id === $request->user()->id, 403);

        $data = $request->validate([
            'message' => ['nullable', 'string', 'max:500000'],
            'model' => ['nullable', 'string', 'max:120'],
        ]);

        $user = $request->user();

        $message = trim((string) ($data['message'] ?? ''));
        $apiTokenId = $request->attributes->get('apiToken')?->id;

        // Guardrail berjalan sebelum kredensial provider diperiksa: prompt yang
        // diblokir tidak boleh bergantung pada konfigurasi provider pengguna.
        if ($message !== '' && config('moderation.preflight.enabled', true)) {
            $violation = app(Guardrail::class)->scan($message);

            if ($violation !== null) {
                $usage->record(
                    user: $user,
                    providerId: null,
                    preset: 'platform',
                    modelSlug: $conversation->model_slug,
                    tokensIn: 0,
                    tokensOut: 0,
                    cost: 0.0,
                    kind: 'chat',
                    status: 'blocked',
                    error: $violation['reason'],
                    promptExcerpt: app(PromptRedactor::class)->excerpt($message),
                    guardrailSignal: $violation['signal'],
                    apiTokenId: $apiTokenId,
                );

                return response()->json([
                    'message' => 'Permintaan diblokir guardrail '.$violation['title'].'. Ubah prompt lalu coba lagi.',
                ], 422);
            }
        }

        try {
            $model = $data['model'] ?? $conversation->model_slug ?? $ai->defaultModel($user);
            $credentials = $ai->credentialsForModel($user, $model);
            $client = $ai->clientForCredentials($credentials);
        } catch (AiException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        }

        if ($message !== '') {
            $conversation->messages()->create([
                'role' => 'user',
                'content' => $message,
            ]);
        }

        $history = $conversation->messages()
            ->orderBy('id')
            ->get(['role', 'content'])
            ->map(fn ($message): array => ['role' => $message->role, 'content' => $message->content])
            ->all();

        if ($history === []) {
            return response()->json(['message' => 'Tidak ada pesan untuk diproses.'], 422);
        }

        $conversation->update([
            'status' => 'draft',
            'model_slug' => $model,
            'ai_provider_id' => $credentials->providerId,
            'last_message_at' => now(),
        ]);

        $preference = $user->preference()->first();
        $systemPrompt = $systemPromptBuilder->build($conversation->mode, $preference);
        $temperature = $preference instanceof UserPreference ? (float) $preference->temperature : 0.7;
        $contextWindow = $this->contextWindow($ai, $user, $model);
        $maxOutput = $historySelector->maxOutputTokens($contextWindow);
        $selection = $historySelector->select($history, $historySelector->inputBudget($contextWindow));
        $dropped = $selection['dropped'];
        $truncated = $selection['truncated'];
        $payload = array_merge([['role' => 'system', 'content' => $systemPrompt]], $selection['messages']);
        $gemini = $credentials->preset === 'gemini'
            || str_contains($credentials->baseUrl, 'generativelanguage.googleapis.com');
        $candidates = $this->candidateModels($ai, $user, $model, $gemini, $credentials->providerId);

        $conversationId = $conversation->id;

        return response()->stream(function () use ($payload, $model, $candidates, $client, $conversationId, $credentials, $usage, $user, $dropped, $truncated, $temperature, $maxOutput, $message, $apiTokenId): void {
            // Streaming token bisa jauh lebih lama dari max_execution_time default
            // (30 detik); tanpa ini respons terpotong di tengah.
            set_time_limit(0);

            $full = '';
            $finishReason = null;
            $usedModel = $model;
            $partial = null;
            $lastCheckpoint = 0.0;
            $startedAt = microtime(true);

            // Saat pengujian, buffer milik test harness harus dipertahankan agar
            // streamedContent() bisa menangkap keluaran SSE.
            if (! app()->runningUnitTests()) {
                while (ob_get_level() > 0) {
                    ob_end_flush();
                }
            }

            echo ": lumara\n\n";
            flush();

            try {
                $answered = false;

                foreach ($candidates as $index => $candidate) {
                    $usedModel = $candidate;
                    $attempt = 0;
                    $finishReason = null;

                    while (true) {
                        $attempt++;

                        try {
                            foreach ($client->streamChat($payload, $candidate, ['temperature' => $temperature, 'max_tokens' => $maxOutput]) as $chunk) {
                                if (connection_aborted() === 1) {
                                    $this->checkpoint($conversationId, $partial, $full, $usedModel, force: true);
                                    Conversation::query()->whereKey($conversationId)->update(['status' => 'draft']);

                                    return;
                                }

                                $finishReason = $chunk->finishReason ?? $finishReason;

                                if ($chunk->delta === '') {
                                    continue;
                                }

                                $full .= $chunk->delta;
                                echo 'data: '.json_encode(['delta' => $chunk->delta], JSON_UNESCAPED_UNICODE)."\n\n";
                                flush();

                                if (microtime(true) - $lastCheckpoint >= self::CHECKPOINT_SECONDS) {
                                    $partial = $this->checkpoint($conversationId, $partial, $full, $usedModel);
                                    $lastCheckpoint = microtime(true);
                                }
                            }

                            break;
                        } catch (Throwable $exception) {
                            if ($full !== '') {
                                throw $exception;
                            }

                            if ($attempt === 1 && $exception instanceof AiException && $exception->retryable) {
                                usleep(600_000);

                                continue;
                            }

                            $next = $candidates[$index + 1] ?? null;

                            if ($next === null) {
                                throw $exception;
                            }

                            echo "event: fallback\n";
                            echo 'data: '.json_encode([
                                'message' => $exception->getMessage(),
                                'model' => $next,
                            ], JSON_UNESCAPED_UNICODE)."\n\n";
                            flush();

                            continue 2;
                        }
                    }

                    // Kandidat yang sudah mengirim teks adalah jawaban final.
                    // Melanjutkan ke kandidat berikutnya akan menambah jawaban
                    // kedua atau mengubah respons sukses menjadi galat.
                    if ($full !== '') {
                        $answered = true;

                        break;
                    }
                }

                if (! $answered) {
                    throw new AiException('Provider tidak mengirim jawaban. Coba lagi atau pilih model lain.');
                }

                if ($finishReason === 'length') {
                    $notice = "\n\n> Catatan: jawaban dipotong karena mencapai batas token model. Kirim \"lanjutkan\" untuk meneruskan.";
                    $full .= $notice;
                    echo 'data: '.json_encode(['delta' => $notice], JSON_UNESCAPED_UNICODE)."\n\n";
                    flush();
                }
            } catch (Throwable $exception) {
                $partial = $this->checkpoint($conversationId, $partial, $full, $usedModel, force: true);

                Conversation::query()->whereKey($conversationId)->update(['status' => 'error']);

                echo "event: error\n";
                echo 'data: '.json_encode([
                    'message' => $exception->getMessage(),
                    'partial' => $partial instanceof Message && $full !== '',
                ], JSON_UNESCAPED_UNICODE)."\n\n";
                flush();

                return;
            }

            $conversation = Conversation::query()->find($conversationId);

            if (! $conversation instanceof Conversation) {
                return;
            }

            $tokensOut = max(1, (int) ceil(mb_strlen($full) / 4));
            $tokensIn = max(1, (int) ceil(mb_strlen(implode(' ', array_column($payload, 'content'))) / 4));
            $latencyMs = (int) ((microtime(true) - $startedAt) * 1000);

            if ($partial instanceof Message) {
                $partial->update([
                    'content' => $full,
                    'tokens' => $tokensOut,
                    'latency_ms' => $latencyMs,
                    'model_slug' => $usedModel,
                ]);
            } else {
                $conversation->messages()->create([
                    'role' => 'assistant',
                    'content' => $full,
                    'tokens' => $tokensOut,
                    'latency_ms' => $latencyMs,
                    'model_slug' => $usedModel,
                ]);
            }

            $conversation->update([
                'status' => 'selesai',
                'model_slug' => $usedModel,
                'tokens_in' => $conversation->tokens_in + $tokensIn,
                'tokens_out' => $conversation->tokens_out + $tokensOut,
                'last_message_at' => now(),
            ]);

            try {
                $usage->record(
                    user: $user,
                    providerId: $credentials->providerId,
                    preset: $credentials->preset,
                    modelSlug: $usedModel,
                    tokensIn: $tokensIn,
                    tokensOut: $tokensOut,
                    cost: app(AiManager::class)->costFor($usedModel, new Usage($tokensIn, $tokensOut)),
                    latencyMs: $latencyMs,
                    promptExcerpt: app(PromptRedactor::class)->excerpt($message),
                    apiTokenId: $apiTokenId,
                );

                GenerateConversationTitle::dispatch($conversation->id);
            } catch (Throwable $exception) {
                // Usage dan judul tidak boleh menelan event penutup stream.
                report($exception);
            }

            try {
                ConversationUpdated::dispatch($conversation);
            } catch (Throwable $exception) {
                // Realtime opsional: server websocket mati tidak boleh memutus stream.
                report($exception);
            }

            echo 'event: done'."\n";
            echo 'data: '.json_encode([
                'tokens' => $tokensOut,
                'tokens_in' => $tokensIn,
                'title' => $conversation->title,
                'model' => $usedModel,
                'dropped' => $dropped,
                'truncated' => $truncated,
            ], JSON_UNESCAPED_UNICODE)."\n\n";
            flush();
        }, 200, [
            'Content-Type' => 'text/event-stream; charset=utf-8',
            'Cache-Control' => 'no-cache, no-transform',
            'Connection' => 'keep-alive',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    /**
     * Ukuran context window model terpilih, bila provider melaporkannya.
     */
    private function contextWindow(AiManager $ai, User $user, string $model): ?int
    {
        try {
            foreach ($ai->catalog($user) as $option) {
                if ($option['id'] === $model) {
                    return $option['context'] ?? null;
                }
            }
        } catch (Throwable) {
            // Tanpa info ukuran konteks, pemanggil memakai anggaran cadangan.
        }

        return null;
    }

    /**
     * Menyimpan potongan jawaban secara berkala agar jawaban tidak hilang bila
     * tab ditutup atau provider gagal di tengah jalan.
     */
    private function checkpoint(int $conversationId, ?Message $partial, string $content, string $model, bool $force = false): ?Message
    {
        if ($content === '' || (! $force && $partial instanceof Message && $partial->content === $content)) {
            return $partial;
        }

        if ($partial instanceof Message) {
            $partial->update(['content' => $content, 'model_slug' => $model]);

            return $partial;
        }

        $conversation = Conversation::query()->find($conversationId);

        if (! $conversation instanceof Conversation) {
            return null;
        }

        return $conversation->messages()->create([
            'role' => 'assistant',
            'content' => $content,
            'model_slug' => $model,
        ]);
    }

    /**
     * Model pilihan pengguna lalu alternatif dari provider yang sama untuk fallback.
     *
     * @return array<int, string>
     */
    private function candidateModels(AiManager $ai, User $user, string $primary, bool $gemini, ?int $providerId): array
    {
        $candidates = [$primary];

        try {
            $alternatives = $ai->catalog($user);
        } catch (Throwable) {
            $alternatives = [];
        }

        foreach ($alternatives as $alternative) {
            if (count($candidates) >= self::MAX_MODEL_ATTEMPTS) {
                break;
            }

            if ($alternative['kind'] !== 'chat' || in_array($alternative['id'], $candidates, true)) {
                continue;
            }

            // Model dari provider lain tidak bisa dipakai klien provider ini.
            if (($alternative['provider_id'] ?? null) !== $providerId) {
                continue;
            }

            if ($gemini && ! $this->supportsGeminiChat($alternative['id'])) {
                continue;
            }

            $candidates[] = $alternative['id'];
        }

        return $candidates;
    }

    /**
     * Katalog Gemini memuat model agen/eksperimental yang tidak mendukung
     * percakapan multi-turn lewat endpoint chat. Model seperti itu tidak layak
     * dijadikan fallback karena selalu menolak riwayat percakapan.
     */
    private function supportsGeminiChat(string $model): bool
    {
        $model = strtolower($model);

        foreach ([
            'antigravity',
            'deep-research',
            'computer-use',
            'robotics',
            'live',
            'translate',
            'aqa',
            'decision',
            'lyria',
            'genie',
            'imagen',
            'image',
            'nano-banana',
            'embedding',
            'tts',
            'audio',
            'sora',
            'veo',
        ] as $unsupported) {
            if (str_contains($model, $unsupported)) {
                return false;
            }
        }

        return true;
    }
}
