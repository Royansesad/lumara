<?php

namespace App\Http\Controllers\Ai;

use App\Http\Controllers\Controller;
use App\Jobs\GenerateImage;
use App\Models\AiRequest;
use App\Models\Generation;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\Ai\Dto\ModelInfo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ImageStudioController extends Controller
{
    public function text(Request $request, AiManager $ai): Response
    {
        return $this->studio($request, 'text-to-image', 'Teks ke Gambar', $ai);
    }

    public function sketch(Request $request, AiManager $ai): Response
    {
        return $this->studio($request, 'sketch-to-image', 'Sketsa ke Gambar', $ai);
    }

    private function studio(Request $request, string $kind, string $title, AiManager $ai): Response
    {
        if ($request->boolean('refresh')) {
            try {
                $ai->forgetModelsFor($ai->credentialsFor($request->user()));
            } catch (AiException) {
                // Belum ada provider; tidak ada cache model untuk disegarkan.
            }
        }

        $models = $this->imageModels($request, $ai);
        $user = $request->user();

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
            'models' => $models,
            'defaultModel' => $models[0]['id'] ?? '',
            'generations' => $this->generations($request, $kind),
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
            'source' => ['nullable', 'image', 'max:4096'],
        ]);

        try {
            $credentials = $ai->credentialsFor($request->user());
        } catch (AiException $exception) {
            return response()->json(['message' => $exception->getMessage()], 422);
        }

        if ($data['kind'] === 'sketch-to-image' && ! $request->hasFile('source')) {
            return response()->json(['message' => 'Unggah sketsa terlebih dahulu untuk mode Sketsa ke Gambar.'], 422);
        }

        $models = $this->imageModels($request, $ai);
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

    public function status(Request $request, Generation $generation): JsonResponse
    {
        abort_unless($generation->user_id === $request->user()->id, 403);

        return response()->json([
            'uuid' => $generation->uuid,
            'status' => $generation->status,
            'error' => $generation->error,
            'images' => collect($generation->paths ?? [])->map(fn (string $path): string => str_starts_with($path, 'http') ? $path : Storage::disk('public')->url($path))->all(),
        ]);
    }

    /**
     * Model gambar yang benar-benar dilaporkan endpoint provider (bukan katalog statis).
     *
     * @return array<int, array{id: string, label: string, kind: string, pricing: float, context: int|null}>
     */
    private function imageModels(Request $request, AiManager $ai): array
    {
        try {
            $models = $ai->modelsFor($ai->credentialsFor($request->user()));
        } catch (AiException) {
            return [];
        }

        return array_map(fn (ModelInfo $model): array => [
            'id' => $model->id,
            'label' => $model->label,
            'kind' => $model->kind,
            'pricing' => 0.0,
            'context' => $model->contextWindow,
        ], array_values(array_filter(
            $models,
            fn (ModelInfo $model): bool => $model->kind === 'image',
        )));
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function generations(Request $request, string $kind): array
    {
        return $request->user()->generations()
            ->where('kind', $kind)
            ->orderByDesc('id')
            ->limit(12)
            ->get()
            ->map(fn (Generation $generation): array => [
                'uuid' => $generation->uuid,
                'prompt' => $generation->prompt,
                'status' => $generation->status,
                'aspect_ratio' => $generation->aspect_ratio,
                'style' => $generation->style,
                'model_slug' => $generation->model_slug,
                'latency_ms' => $generation->latency_ms,
                'error' => $generation->error,
                'images' => collect($generation->paths ?? [])->map(fn (string $path): string => str_starts_with($path, 'http') ? $path : Storage::disk('public')->url($path))->all(),
                'created_at' => $generation->created_at?->toIso8601String(),
            ])
            ->all();
    }
}
