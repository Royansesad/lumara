<?php

namespace App\Jobs;

use App\Events\GenerationProgress;
use App\Models\Generation;
use App\Services\Ai\AiManager;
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
            $client = $ai->clientFor($generation->user);
            $startedAt = microtime(true);

            $images = $client->generateImage($generation->prompt, [
                'count' => $generation->count,
                'model' => $generation->model_slug ?: 'gpt-image-1',
                'size' => $this->sizeFor($generation->aspect_ratio),
            ]);

            $paths = [];

            foreach ($images as $index => $image) {
                $paths[] = $this->store($generation, $image, $index);
            }

            $generation->update(['status' => 'completed', 'paths' => $paths]);

            $usage->record(
                user: $generation->user,
                providerId: $generation->ai_provider_id,
                preset: $generation->meta['preset'] ?? 'openai',
                modelSlug: $generation->model_slug,
                tokensIn: 0,
                tokensOut: 0,
                cost: (float) $generation->cost,
                latencyMs: (int) ((microtime(true) - $startedAt) * 1000),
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
            '1:1' => '1024x1024',
            '9:16' => '1024x1536',
            '16:9' => '1536x1024',
            default => '1024x1024',
        };
    }
}
