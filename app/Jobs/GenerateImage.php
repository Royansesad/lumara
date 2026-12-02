<?php

namespace App\Jobs;

use App\Events\GenerationProgress;
use App\Models\Generation;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\ImagePayload;
use App\Services\Ai\OpenAiCompatibleClient;
use App\Services\Ai\UsageRecorder;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Queue\MaxAttemptsExceededException;
use Illuminate\Queue\TimeoutExceededException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

class GenerateImage implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    /**
     * Harus lebih kecil dari queue.connections.*.retry_after, kalau tidak job yang masih
     * berjalan dianggap macet lalu diambil worker lain dan digagalkan.
     */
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

        $credentials = null;
        $startedAt = microtime(true);

        try {
            $credentials = $ai->credentialsFor($generation->user);
            $client = $ai->clientFor($generation->user);

            $model = $generation->model_slug ?: 'gpt-image-1';
            $prompt = $this->promptFor($generation);
            $options = [
                'count' => $generation->count,
                'model' => $model,
                'size' => ImagePayload::sizeFor($model, $generation->aspect_ratio),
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
        } catch (Throwable $exception) {
            Log::error('Generasi gambar gagal: '.$exception->getMessage(), [
                'generation' => $generation->uuid,
                'model' => $generation->model_slug,
                'exception' => $exception,
            ]);

            $generation->update([
                'status' => 'failed',
                'error' => $exception->getMessage(),
            ]);

            $this->record($usage, $generation, $credentials, $startedAt, 'failed', $exception->getMessage());
            $this->announce($generation->refresh());

            return;
        }

        $this->record($usage, $generation, $credentials, $startedAt, 'success', null);
        $this->announce($generation->refresh());
    }

    /**
     * Dipanggil worker saat job dihentikan di luar handle() (timeout, percobaan habis, proses
     * dimatikan). Tanpa ini generasi tertahan selamanya di status "queued"/"processing".
     */
    public function failed(?Throwable $exception = null): void
    {
        $generation = Generation::query()->find($this->generationId);

        if (! $generation instanceof Generation || in_array($generation->status, ['completed', 'failed'], true)) {
            return;
        }

        $message = $exception instanceof MaxAttemptsExceededException || $exception instanceof TimeoutExceededException
            ? 'Render melebihi batas waktu. Coba kurangi jumlah hasil atau pilih model yang lebih cepat.'
            : ($exception?->getMessage() ?: 'Render dihentikan sebelum selesai.');

        $generation->update(['status' => 'failed', 'error' => $message]);

        $this->announce($generation->refresh());
    }

    /**
     * Sebagian provider (mis. Gemini lewat OpenRouter, DALL·E 3) menolak n > 1, jadi
     * gambar dibuat satu per satu saat hal itu terjadi.
     *
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function renderImages(OpenAiCompatibleClient $client, string $prompt, array $options, ?string $source): array
    {
        $count = (int) ($options['count'] ?? 1);

        if ($count > 1 && ImagePayload::supportsOnlyOneImage((string) ($options['model'] ?? ''))) {
            return $this->renderOneByOne($client, $prompt, $options, $source, $count);
        }

        try {
            return $this->renderOnce($client, $prompt, $options, $source);
        } catch (AiException $exception) {
            if ($count <= 1 || ! ImagePayload::rejectsMultipleImages($exception->getMessage())) {
                throw $exception;
            }

            return $this->renderOneByOne($client, $prompt, $options, $source, $count);
        }
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function renderOnce(OpenAiCompatibleClient $client, string $prompt, array $options, ?string $source): array
    {
        return $source !== null
            ? $client->editImage($source, $prompt, $options)
            : $client->generateImage($prompt, $options);
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function renderOneByOne(OpenAiCompatibleClient $client, string $prompt, array $options, ?string $source, int $count): array
    {
        $options['count'] = 1;
        $deadline = microtime(true) + $this->timeout - 60;
        $images = [];

        for ($index = 0; $index < $count; $index++) {
            if ($images !== [] && microtime(true) > $deadline) {
                break;
            }

            try {
                $images = [...$images, ...$this->renderOnce($client, $prompt, $options, $source)];
            } catch (AiException $exception) {
                // Satu gambar yang berhasil lebih baik daripada membuang seluruh batch.
                if ($images === []) {
                    throw $exception;
                }

                Log::warning('Sebagian gambar batch gagal dibuat: '.$exception->getMessage());

                break;
            }
        }

        return $images;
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
     * Pencatatan pemakaian tidak boleh membalik generasi yang sudah selesai menjadi gagal.
     */
    private function record(
        UsageRecorder $usage,
        Generation $generation,
        ?ProviderCredentials $credentials,
        float $startedAt,
        string $status,
        ?string $error,
    ): void {
        try {
            $usage->record(
                user: $generation->user,
                providerId: $generation->ai_provider_id,
                preset: $credentials?->preset ?? 'platform',
                modelSlug: $generation->model_slug,
                tokensIn: 0,
                tokensOut: 0,
                cost: $status === 'success' ? (float) $generation->cost : 0.0,
                latencyMs: $status === 'success' && $generation->latency_ms !== null
                    ? $generation->latency_ms
                    : (int) ((microtime(true) - $startedAt) * 1000),
                kind: 'image',
                status: $status,
                error: $error,
            );
        } catch (Throwable $exception) {
            Log::warning('Gagal mencatat pemakaian gambar: '.$exception->getMessage(), [
                'generation' => $generation->uuid,
            ]);
        }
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

    /**
     * Simpan gambar dari provider (base64, data URL, atau URL) ke disk publik.
     * Gagal dengan pesan jelas, bukan menyimpan berkas kosong yang tampak "selesai".
     */
    private function store(Generation $generation, string $image, int $index): string
    {
        if (preg_match('#^https?://#i', $image) === 1) {
            try {
                $response = Http::timeout(120)->get($image);
            } catch (ConnectionException $exception) {
                throw new AiException('Gagal mengunduh gambar hasil dari provider: '.$exception->getMessage(), null, true, $exception);
            }

            if ($response->failed()) {
                throw new AiException('Gagal mengunduh gambar hasil dari provider (HTTP '.$response->status().').', $response->status());
            }

            $contents = $response->body();
        } else {
            $contents = ImagePayload::decode($image);
        }

        if (! is_string($contents) || $contents === '') {
            throw new AiException('Provider mengembalikan data gambar yang kosong atau tidak valid.');
        }

        $path = 'generations/'.$generation->uuid.'-'.$index.'.'.ImagePayload::extension($contents);

        if (! Storage::disk('public')->put($path, $contents)) {
            throw new AiException('Gagal menyimpan gambar. Periksa izin tulis folder storage/app/public.');
        }

        return $path;
    }
}
