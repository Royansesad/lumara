<?php

namespace App\Jobs;

use App\Events\GenerationProgress;
use App\Models\Generation;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\Ai\OpenAiCompatibleClient;
use App\Services\Ai\UsageRecorder;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

class GenerateImage implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 300;

    public function __construct(public int $generationId) {}

    public function handle(AiManager $ai, UsageRecorder $usage): void
    {
        $generation = Generation::query()->with('user')->find($this->generationId);

        if (! $generation instanceof Generation) {
            return;
        }

        $generation->update(['status' => 'processing', 'error' => null]);
        $this->announce($generation);

        try {
            $credentials = $ai->credentialsFor($generation->user);
            $client = $ai->clientFor($generation->user);
            $startedAt = microtime(true);

            $prompt = $this->promptFor($generation);
            $options = [
                'count' => $generation->count,
                'model' => $generation->model_slug ?: 'gpt-image-1',
                'size' => $this->sizeFor($generation->aspect_ratio),
                'aspect_ratio' => $generation->aspect_ratio,
            ];

            $source = filled($generation->source_path)
                ? Storage::disk('public')->path((string) $generation->source_path)
                : null;

            $images = $this->renderImages(
                $client,
                $prompt,
                $options,
                $source !== null && is_file($source) ? $source : null,
            );

            $latencyMs = (int) ((microtime(true) - $startedAt) * 1000);

            $paths = [];

            foreach ($images as $index => $image) {
                $paths[] = $this->store($generation, $image, $index);
            }

            $generation->update(['status' => 'completed', 'paths' => $paths, 'latency_ms' => $latencyMs]);

            $usage->record(
                user: $generation->user,
                providerId: $generation->ai_provider_id,
                preset: $credentials->preset,
                modelSlug: $generation->model_slug,
                tokensIn: 0,
                tokensOut: 0,
                cost: (float) $generation->cost,
                latencyMs: $latencyMs,
                kind: 'image',
                error: null,
            );
        } catch (Throwable $exception) {
            $generation->update([
                'status' => 'failed',
                'error' => $exception->getMessage(),
            ]);
        }

        $this->announce($generation->refresh());
    }

    /**
     * Sebagian provider (mis. Gemini lewat OpenRouter) menolak n > 1, jadi
     * gambar dibuat satu per satu saat hal itu terjadi.
     *
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function renderImages(OpenAiCompatibleClient $client, string $prompt, array $options, ?string $source): array
    {
        try {
            return $source !== null
                ? $client->editImage($source, $prompt, $options)
                : $client->generateImage($prompt, $options);
        } catch (AiException $exception) {
            $count = (int) ($options['count'] ?? 1);

            if ($count <= 1 || ! $this->rejectsMultipleImages($exception)) {
                throw $exception;
            }

            $images = [];
            $options['count'] = 1;

            for ($index = 0; $index < $count; $index++) {
                $images = [...$images, ...($source !== null
                    ? $client->editImage($source, $prompt, $options)
                    : $client->generateImage($prompt, $options))];
            }

            return $images;
        }
    }

    private function rejectsMultipleImages(AiException $exception): bool
    {
        $message = strtolower($exception->getMessage());

        return str_contains($message, 'must be exactly 1')
            || str_contains($message, 'parameter(s): n ')
            || str_contains($message, 'only supports n=1');
    }

    /**
     * Gaya visual ikut dikirim ke provider karena Images API tidak punya
     * parameter style tersendiri.
     */
    private function promptFor(Generation $generation): string
    {
        $style = trim((string) $generation->style);

        return $style === '' ? $generation->prompt : $generation->prompt."\n\nGaya visual: {$style}.";
    }

    /**
     * Broadcast progress without letting an unreachable websocket server fail the job.
     */
    private function announce(Generation $generation): void
    {
        try {
            GenerationProgress::dispatch($generation);
        } catch (Throwable $exception) {
            Log::warning('Gagal menyiarkan progres generasi: '.$exception->getMessage(), [
                'generation' => $generation->uuid,
            ]);
        }
    }

    private function store(Generation $generation, string $image, int $index): string
    {
        $path = 'generations/'.$generation->uuid.'-'.$index.'.png';

        if (str_starts_with($image, 'http')) {
            $contents = Http::timeout(120)->get($image)->body();
        } else {
            $contents = base64_decode($image, true) ?: '';
        }

        Storage::disk('public')->put($path, $contents);

        return $path;
    }

    private function sizeFor(string $ratio): string
    {
        return match ($ratio) {
            '4:5', '9:16' => '1024x1536',
            '16:9' => '1536x1024',
            default => '1024x1024',
        };
    }
}
