<?php

namespace App\Http\Controllers\Ai;

use App\Http\Controllers\Controller;
use App\Jobs\GenerateImage;
use App\Models\AiProvider;
use App\Models\AiRequest;
use App\Models\Generation;
use App\Models\User;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\Ai\Dto\ModelInfo;
use App\Services\Ai\GenerationWatchdog;
use App\Services\Ai\UsageRecorder;
use App\Services\Moderation\Guardrail;
use App\Services\Moderation\PromptRedactor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ImageStudioController extends Controller
{
    public function text(Request $request, AiManager $ai, GenerationWatchdog $watchdog): Response
    {
        return $this->studio($request, 'text-to-image', 'Teks ke Gambar', $ai, $watchdog);
    }

    public function sketch(Request $request, AiManager $ai, GenerationWatchdog $watchdog): Response
    {
        return $this->studio($request, 'sketch-to-image', 'Sketsa ke Gambar', $ai, $watchdog);
    }

    private function studio(Request $request, string $kind, string $title, AiManager $ai, GenerationWatchdog $watchdog): Response
    {
        $user = $request->user();
        $providerId = $request->integer('provider_id') ?: null;

        if ($request->boolean('refresh')) {
            try {
                $ai->forgetModelsFor($ai->credentialsForProvider($user, $providerId));
            } catch (AiException) {
                // Belum ada provider; tidak ada cache model untuk disegarkan.
            }
        }

        $models = $this->imageModels($request, $ai, $providerId);

        $averageLatency = AiRequest::query()
            ->where('user_id', $user->id)
            ->where('kind', 'image')
            ->where('status', 'success')
            ->where('created_at', '>=', now()->subDays(30))
            ->avg('latency_ms');

        return Inertia::render('studio/image-studio', [
            'kind' => $kind,
            'title' => $title,
            'providerReady' => $ai->hasProvider($user),
            'providers' => $this->providers($user),
            'models' => $models,
            'defaultModel' => $this->defaultModel($models),
            'generations' => $this->generations($request, $kind, $watchdog),
            'stats' => [
                'images_this_month' => Generation::query()
                    ->where('user_id', $user->id)
                    ->where('status', 'completed')
                    ->where('created_at', '>=', now()->startOfMonth())
                    ->count(),
                'average_latency_ms' => $averageLatency === null ? null : (int) round((float) $averageLatency),
            ],
            'aspectRatios' => ['1:1', '4:5', '16:9'],
            'styles' => ['Cinematic', 'Minimalis', 'Ilustrasi', 'Fotorealistik', '3D Render', 'Watercolor'],
        ]);
    }

    public function store(Request $request, AiManager $ai): JsonResponse
    {
        $data = $request->validate([
            'prompt' => ['required', 'string', 'max:2000'],
            'kind' => ['required', 'string', 'in:text-to-image,sketch-to-image'],
            'aspect_ratio' => ['nullable', 'string', 'in:1:1,4:5,16:9'],
            'style' => ['nullable', 'string', 'max:60'],
            'count' => ['nullable', 'integer', 'min:1', 'max:4'],
            'model' => ['nullable', 'string', 'max:120'],
            'provider_id' => ['nullable', 'integer', 'exists:ai_providers,id'],
            'source' => ['nullable', 'image', 'max:4096'],
        ]);

        if (config('moderation.preflight.enabled', true)) {
            $violation = app(Guardrail::class)->scan($data['prompt']);

            if ($violation !== null) {
                app(UsageRecorder::class)->record(
                    user: $request->user(),
                    providerId: null,
                    preset: 'platform',
                    modelSlug: $data['model'] ?? null,
                    tokensIn: 0,
                    tokensOut: 0,
                    cost: 0.0,
                    kind: 'image',
                    status: 'blocked',
                    error: $violation['reason'],
                    promptExcerpt: app(PromptRedactor::class)->excerpt($data['prompt']),
                    guardrailSignal: $violation['signal'],
                );

                return response()->json([
                    'message' => 'Permintaan diblokir guardrail '.$violation['title'].'. Ubah prompt lalu coba lagi.',
                ], 422);
            }
        }

        $providerId = isset($data['provider_id']) ? (int) $data['provider_id'] : null;

        try {
            $credentials = $ai->credentialsForProvider($request->user(), $providerId);
        } catch (AiException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        }

        if ($data['kind'] === 'sketch-to-image' && ! $request->hasFile('source')) {
            return response()->json(['message' => 'Unggah sketsa terlebih dahulu untuk mode Sketsa ke Gambar.'], 422);
        }

        $activeGenerations = Generation::query()
            ->where('user_id', $request->user()->id)
            ->whereIn('status', ['queued', 'processing'])
            ->where('updated_at', '>=', now()->subMinutes(GenerationWatchdog::TIMEOUT_MINUTES))
            ->count();

        if ($activeGenerations >= 3) {
            return response()->json([
                'message' => 'Masih ada '.$activeGenerations.' generasi yang diproses. Tunggu hingga selesai sebelum memulai yang baru.',
            ], 429);
        }

        $models = $this->imageModels($request, $ai, $providerId);
        $available = array_column($models, 'id');

        $selectedModel = trim((string) ($data['model'] ?? ''));

        if ($selectedModel === '') {
            $selectedModel = $available[0] ?? '';
        }

        if ($selectedModel === '' && $available === []) {
            return response()->json(['message' => 'Provider AI Anda belum menyediakan model gambar. Hubungkan provider dengan dukungan Images API, atau ketik id model custom.'], 422);
        }
        $sourcePath = null;

        if ($request->hasFile('source')) {
            $sourcePath = $request->file('source')->store('generations/source', 'public');
        }

        $generation = Generation::create([
            'user_id' => $request->user()->id,
            'ai_provider_id' => $credentials->providerId,
            'prompt' => $data['prompt'],
            'style' => $data['style'] ?? null,
            'aspect_ratio' => $data['aspect_ratio'] ?? '16:9',
            'kind' => $data['kind'],
            'count' => $data['count'] ?? 1,
            'model_slug' => $selectedModel,
            'status' => 'queued',
            'source_path' => $sourcePath,
        ]);

        GenerateImage::dispatch($generation->id);

        return response()->json([
            'uuid' => $generation->uuid,
            'status' => $generation->status,
        ]);
    }

    public function status(Request $request, Generation $generation, GenerationWatchdog $watchdog): JsonResponse
    {
        abort_unless($generation->user_id === $request->user()->id, 403);

        $generation = $watchdog->reap($generation);

        return response()->json([
            'uuid' => $generation->uuid,
            'status' => $generation->status,
            'error' => $generation->error,
            'images' => $generation->imageUrls(),
        ]);
    }

    /**
     * Provider tersimpan & terhubung (aktif + kunci) untuk dipilih model custom.
     *
     * @return array<int, array{id: int, name: string, preset: string, base_url: string, is_default: bool}>
     */
    private function providers(?User $user): array
    {
        if (! $user instanceof User) {
            return [];
        }

        return $user->aiProviders()
            ->where('enabled', true)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get()
            ->filter(fn (AiProvider $provider): bool => $provider->hasKey())
            ->map(fn (AiProvider $provider): array => [
                'id' => $provider->id,
                'name' => $provider->name,
                'preset' => $provider->preset,
                'base_url' => $provider->base_url,
                'is_default' => $provider->is_default,
            ])
            ->values()
            ->all();
    }

    /**
     * Semua model gambar yang dilaporkan endpoint provider (bukan katalog
     * statis dan bukan model LLM/chat), apa pun preset providernya. Kalau
     * endpoint tidak mengembalikan model gambar sama sekali, pakai fallback
     * model gambar per preset.
     *
     * @return array<int, array{id: string, label: string, kind: string, pricing: float, context: int|null}>
     */
    private function imageModels(Request $request, AiManager $ai, ?int $providerId = null): array
    {
        try {
            $credentials = $ai->credentialsForProvider($request->user(), $providerId);
            $models = $ai->modelsFor($credentials);
        } catch (AiException) {
            return [];
        }

        $images = array_values(array_map(fn (ModelInfo $model): array => [
            'id' => $model->id,
            'label' => $model->label,
            'kind' => $model->kind,
            'pricing' => 0.0,
            'context' => $model->contextWindow,
        ], array_values(array_filter(
            $models,
            fn (ModelInfo $model): bool => $model->kind === 'image',
        ))));

        return $images !== [] ? $images : $this->fallbackImageModels($credentials->effectivePreset());
    }

    /**
     * Default model gambar pertama.
     *
     * @param  array<int, array{id: string, label: string, kind: string, pricing: float, context: int|null}>  $models
     */
    private function defaultModel(array $models): string
    {
        return $models[0]['id'] ?? '';
    }

    /**
     * Daftar model gambar bawaan preset agar pemilih model tidak kosong ketika
     * endpoint provider sedang tidak mengembalikan daftar model.
     *
     * @return array<int, array{id: string, label: string, kind: string, pricing: float, context: int|null}>
     */
    private function fallbackImageModels(string $preset): array
    {
        $ids = AiProvider::imageModelFallbacks($preset);

        return array_map(fn (string $id): array => [
            'id' => $id,
            'label' => str($id)->replace(['-', '_'], ' ')->title()->toString(),
            'kind' => 'image',
            'pricing' => 0.0,
            'context' => null,
        ], $ids);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function generations(Request $request, string $kind, GenerationWatchdog $watchdog): array
    {
        return $request->user()->generations()
            ->where('kind', $kind)
            ->orderByDesc('id')
            ->limit(12)
            ->get()
            ->map(function (Generation $generation) use ($watchdog): array {
                $generation = $watchdog->reap($generation);

                return [
                    'uuid' => $generation->uuid,
                    'prompt' => $generation->prompt,
                    'status' => $generation->status,
                    'aspect_ratio' => $generation->aspect_ratio,
                    'style' => $generation->style,
                    'model_slug' => $generation->model_slug,
                    'latency_ms' => $generation->latency_ms,
                    'error' => $generation->error,
                    'images' => $generation->imageUrls(),
                    'created_at' => $generation->created_at?->toIso8601String(),
                ];
            })
            ->all();
    }
}
