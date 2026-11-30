<?php

namespace App\Http\Controllers\Ai;

use App\Events\ConversationUpdated;
use App\Http\Controllers\Controller;
use App\Jobs\GenerateConversationTitle;
use App\Models\Conversation;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\Ai\Dto\Usage;
use App\Services\Ai\UsageRecorder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ChatStreamController extends Controller
{
    private const MODE_PROMPTS = [
        'menulis' => 'Anda adalah asisten menulis Lumara. Jawab dalam Bahasa Indonesia yang rapi, terstruktur, dan siap pakai.',
        'pemrograman' => 'Anda adalah asisten rekayasa perangkat lunak Lumara. Berikan kode yang benar, jelaskan keputusan teknis, dan gunakan blok kode dengan bahasa yang tepat.',
        'edukasi' => 'Anda adalah tutor Lumara. Jelaskan konsep sulit dengan analogi sederhana dan langkah bertahap.',
        'gambar' => 'Anda adalah direktur seni Lumara. Bantu pengguna menyusun prompt visual yang detail, termasuk gaya, komposisi, dan pencahayaan.',
    ];

    public function __invoke(
        Request $request,
        Conversation $conversation,
        AiManager $ai,
        UsageRecorder $usage,
    ): StreamedResponse|JsonResponse {
        abort_unless($conversation->user_id === $request->user()->id, 403);

        $data = $request->validate([
            'message' => ['nullable', 'string', 'max:120000'],
            'model' => ['nullable', 'string', 'max:120'],
        ]);

        $user = $request->user();

        try {
            $credentials = $ai->credentialsFor($user);
            $client = $ai->clientFor($user);
            $model = $data['model'] ?? $conversation->model_slug ?? $ai->defaultModel($user);
        } catch (AiException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        }

        if (filled($data['message'] ?? null)) {
            $conversation->messages()->create([
                'role' => 'user',
                'content' => trim((string) $data['message']),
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
            'status' => 'streaming',
            'model_slug' => $model,
            'ai_provider_id' => $credentials->providerId,
            'last_message_at' => now(),
        ]);

        $systemPrompt = self::MODE_PROMPTS[$conversation->mode] ?? self::MODE_PROMPTS['menulis'];
        $payload = array_merge([['role' => 'system', 'content' => $systemPrompt]], array_slice($history, -20));

        $conversationId = $conversation->id;

        return response()->stream(function () use ($payload, $model, $client, $conversationId, $credentials, $usage, $user): void {
            $full = '';
            $finishReason = null;
            $startedAt = microtime(true);

            while (ob_get_level() > 0) {
                ob_end_flush();
            }

            echo ": lumara\n\n";
            flush();

            try {
                foreach ($client->streamChat($payload, $model) as $chunk) {
                    $finishReason = $chunk->finishReason ?? $finishReason;

                    if ($chunk->delta === '') {
                        continue;
                    }

                    $full .= $chunk->delta;
                    echo 'data: '.json_encode(['delta' => $chunk->delta], JSON_UNESCAPED_UNICODE)."\n\n";
                    flush();
                }

                if ($finishReason === 'length') {
                    $notice = "\n\n> Catatan: jawaban dipotong karena mencapai batas token model. Kirim \"lanjutkan\" untuk meneruskan.";
                    $full .= $notice;
                    echo 'data: '.json_encode(['delta' => $notice], JSON_UNESCAPED_UNICODE)."\n\n";
                    flush();
                }
            } catch (Throwable $exception) {
                $conversation = Conversation::query()->find($conversationId);
                $conversation?->update(['status' => 'error']);

                echo 'event: error'."\n";
                echo 'data: '.json_encode(['message' => $exception->getMessage()], JSON_UNESCAPED_UNICODE)."\n\n";
                flush();

                return;
            }

            $conversation = Conversation::query()->find($conversationId);

            if (! $conversation instanceof Conversation) {
                return;
            }

            $tokensOut = max(1, (int) ceil(mb_strlen($full) / 4));
            $tokensIn = max(1, (int) ceil(mb_strlen(implode(' ', array_column($payload, 'content'))) / 4));

            $conversation->messages()->create([
                'role' => 'assistant',
                'content' => $full,
                'tokens' => $tokensOut,
                'model_slug' => $model,
            ]);

            $conversation->update([
                'status' => 'selesai',
                'tokens_in' => $conversation->tokens_in + $tokensIn,
                'tokens_out' => $conversation->tokens_out + $tokensOut,
                'last_message_at' => now(),
            ]);

            try {
                $usage->record(
                    user: $user,
                    providerId: $credentials->providerId,
                    preset: $credentials->preset,
                    modelSlug: $model,
                    tokensIn: $tokensIn,
                    tokensOut: $tokensOut,
                    cost: app(AiManager::class)->costFor($model, new Usage($tokensIn, $tokensOut)),
                    latencyMs: (int) ((microtime(true) - $startedAt) * 1000),
                );

                GenerateConversationTitle::dispatch($conversation->id);
            } catch (Throwable $exception) {
                // Usage and title generation must never swallow the closing event of the stream.
                report($exception);
            }

            try {
                ConversationUpdated::dispatch($conversation);
            } catch (Throwable $exception) {
                // Realtime is optional: a missing websocket server must not break the stream.
                report($exception);
            }

            echo 'event: done'."\n";
            echo 'data: '.json_encode([
                'tokens' => $tokensOut,
                'tokens_in' => $tokensIn,
                'title' => $conversation->title,
            ], JSON_UNESCAPED_UNICODE)."\n\n";
            flush();
        }, 200, [
            'Content-Type' => 'text/event-stream; charset=utf-8',
            'Cache-Control' => 'no-cache, no-transform',
            'Connection' => 'keep-alive',
            'X-Accel-Buffering' => 'no',
        ]);
    }
}
