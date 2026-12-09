<?php

namespace App\Services\Ai;

use App\Services\Ai\Dto\ChatChunk;
use App\Services\Ai\Dto\ModelInfo;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\Dto\Usage;
use Generator;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Log;

/**
 * Handler Cloudflare Workers AI.
 *
 * Chat memakai endpoint OpenAI-compatible `/ai/v1/chat/completions`. Daftar
 * model tidak tersedia di `/ai/v1`, jadi dicari lewat `/ai/models/search`.
 * Model gambar `@cf/` dipanggil lewat endpoint native `/ai/run/{model}`.
 */
class CloudflareWorkersAiClient extends OpenAiCompatibleClient
{
    /**
     * Model teks yang umum tersedia, dipakai bila pencarian model gagal.
     *
     * @var array<int, string>
     */
    public const FALLBACK_MODELS = [
        '@cf/meta/llama-3.1-8b-instruct',
        '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
        '@cf/mistralai/mistral-small-3.1-24b-instruct',
        '@cf/qwen/qwen2.5-coder-32b-instruct',
    ];

    public const FALLBACK_IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell';

    public function __construct(ProviderCredentials $credentials)
    {
        parent::__construct(new ProviderCredentials(
            providerId: $credentials->providerId,
            name: $credentials->name,
            preset: $credentials->preset,
            baseUrl: self::normalizeBaseUrl($credentials->baseUrl),
            apiKey: $credentials->apiKey,
            isPlatform: $credentials->isPlatform,
        ));
    }

    /**
     * Base URL native (`.../ai`, `.../ai/run`), URL account saja, atau URL
     * endpoint lengkap yang terlanjur ditempel diarahkan ke akar `/ai/v1`.
     */
    public static function normalizeBaseUrl(string $baseUrl): string
    {
        $base = rtrim(trim($baseUrl), '/');

        foreach (['/chat/completions', '/responses', '/embeddings', '/models'] as $suffix) {
            if (str_ends_with($base, $suffix)) {
                $base = rtrim(substr($base, 0, -strlen($suffix)), '/');
            }
        }

        if (preg_match('#/ai/run$#', $base) === 1) {
            return substr($base, 0, -strlen('/ai/run')).'/ai/v1';
        }

        if (preg_match('#/ai$#', $base) === 1) {
            return $base.'/v1';
        }

        if (preg_match('#^https?://[^/]+/client/v\d+/accounts/[^/]+$#', $base) === 1) {
            return $base.'/ai/v1';
        }

        return $base;
    }

    /**
     * Alasan base URL tidak bisa dipakai, atau null bila sudah benar.
     */
    public static function baseUrlProblem(string $baseUrl): ?string
    {
        $base = self::normalizeBaseUrl($baseUrl);

        if (str_contains($base, 'YOUR_ACCOUNT_ID')) {
            return 'Ganti YOUR_ACCOUNT_ID pada base URL Cloudflare dengan Account ID Anda: https://api.cloudflare.com/client/v4/accounts/<ACCOUNT_ID>/ai/v1';
        }

        if (preg_match('#^https?://api\.cloudflare\.com/client/v\d+/accounts/[^/]+/ai/v1$#', $base) !== 1) {
            return 'Base URL Cloudflare harus berbentuk https://api.cloudflare.com/client/v4/accounts/<ACCOUNT_ID>/ai/v1. Ganti YOUR_ACCOUNT_ID dengan Account ID Anda.';
        }

        return null;
    }

    /**
     * @param  array<int, array{role: string, content: string}>  $messages
     * @param  array<string, mixed>  $options
     * @return array{content: string, usage: Usage}
     */
    public function chat(array $messages, string $model, array $options = []): array
    {
        $this->assertBaseUrlIsUsable();

        try {
            return parent::chat($messages, $model, $options);
        } catch (AiException $exception) {
            throw $this->explainRouteError($exception);
        }
    }

    /**
     * @param  array<int, array{role: string, content: string}>  $messages
     * @param  array<string, mixed>  $options
     * @return Generator<int, ChatChunk>
     */
    public function streamChat(array $messages, string $model, array $options = []): Generator
    {
        $this->assertBaseUrlIsUsable();

        try {
            yield from parent::streamChat($messages, $model, $options);
        } catch (AiException $exception) {
            throw $this->explainRouteError($exception);
        }
    }

    /**
     * @return array<int, ModelInfo>
     */
    public function listModels(): array
    {
        $models = $this->searchModels();

        if ($models !== []) {
            return $models;
        }

        return array_map(
            fn (string $id): ModelInfo => new ModelInfo($id, $this->labelFor($id), 'chat'),
            self::FALLBACK_MODELS,
        );
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    public function generateImage(string $prompt, array $options = []): array
    {
        $model = trim((string) ($options['model'] ?? ''));

        if ($model === '') {
            $model = self::FALLBACK_IMAGE_MODEL;
        }

        if (! str_starts_with($model, '@cf/')) {
            return parent::generateImage($prompt, array_merge($options, ['model' => $model]));
        }

        return $this->runModelImage($model, $prompt);
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    public function editImage(string $imagePath, string $prompt, array $options = []): array
    {
        $model = trim((string) ($options['model'] ?? ''));

        if (str_starts_with($model, '@cf/')) {
            throw new AiException('Cloudflare Workers AI belum mendukung edit sketsa. Pilih model gambar dari provider lain, misalnya Gemini atau OpenAI.');
        }

        return parent::editImage($imagePath, $prompt, $options);
    }

    /**
     * Base URL account Cloudflare, mis. `https://api.cloudflare.com/client/v4/accounts/abc`.
     */
    public function accountBaseUrl(): ?string
    {
        if (preg_match('#^(https?://[^/]+/client/v\d+/accounts/[^/]+)#', $this->credentials->baseUrl, $matches) !== 1) {
            return null;
        }

        return str_contains($matches[1], 'YOUR_ACCOUNT_ID') ? null : $matches[1];
    }

    /**
     * Workers AI menolak field tambahan seperti `stream_options` dengan 400,
     * jadi payload streaming hanya memakai field standar.
     *
     * @param  array<int, array{role: string, content: string}>  $messages
     * @param  array<string, mixed>  $options
     * @return array<string, mixed>
     */
    protected function streamPayload(array $messages, string $model, array $options): array
    {
        return array_diff_key(
            parent::streamPayload($messages, $model, $options),
            ['stream_options' => true],
        );
    }

    /**
     * @return array<int, ModelInfo>
     */
    private function searchModels(): array
    {
        $this->assertBaseUrlIsUsable();

        $base = $this->accountBaseUrl();

        if ($base === null) {
            throw new AiException('Base URL Cloudflare tidak valid.');
        }

        try {
            $response = $this->request()->timeout(20)->get($base.'/ai/models/search', ['per_page' => 100]);
        } catch (ConnectionException $exception) {
            Log::warning('Cloudflare model search gagal terhubung: '.$exception->getMessage());

            return [];
        }

        if ($response->failed()) {
            $detail = $this->errorDetail($response);

            // Kunci salah tidak boleh tampil sebagai koneksi berhasil dengan
            // daftar model cadangan.
            if (in_array($response->status(), [401, 403], true)) {
                throw $this->failure($response->status(), $detail);
            }

            Log::warning('Cloudflare model search gagal ('.$response->status().'): '.$detail);

            return [];
        }

        $models = [];

        foreach ((array) $response->json('result', []) as $row) {
            if (! is_array($row)) {
                continue;
            }

            // `name` adalah id model yang bisa dipanggil; `id` hanya UUID internal.
            $id = trim((string) ($row['name'] ?? ''));

            if ($id === '') {
                continue;
            }

            $models[] = new ModelInfo(
                id: $id,
                label: $this->labelFor($id),
                kind: $this->taskKind($row, $id),
                contextWindow: $this->contextWindowFrom($row),
            );
        }

        usort($models, fn (ModelInfo $a, ModelInfo $b): int => strcmp($a->id, $b->id));

        return $models;
    }

    private function assertBaseUrlIsUsable(): void
    {
        $problem = self::baseUrlProblem((string) $this->credentials->baseUrl);

        if ($problem !== null) {
            throw new AiException($problem);
        }
    }

    /**
     * Cloudflare menjawab 400 "No route for that URI" bila path salah. Beri
     * petunjuk base URL supaya pengguna tahu apa yang harus diperbaiki.
     */
    private function explainRouteError(AiException $exception): AiException
    {
        $message = strtolower($exception->getMessage());

        if (! in_array($exception->status, [400, 404], true)
            || (! str_contains($message, 'route') && ! str_contains($message, 'not found'))) {
            return $exception;
        }

        return new AiException(
            $exception->getMessage().' Periksa base URL Cloudflare: harus berakhir di /ai/v1 dan memuat Account ID, contoh https://api.cloudflare.com/client/v4/accounts/<ACCOUNT_ID>/ai/v1.',
            $exception->status,
            false,
            $exception,
        );
    }

    private function labelFor(string $id): string
    {
        return str($id)
            ->after('@cf/')
            ->replace(['/', '-', '_'], ' ')
            ->title()
            ->toString();
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function taskKind(array $row, string $id): string
    {
        $task = strtolower((string) (data_get($row, 'task.name') ?? data_get($row, 'task.id') ?? ''));
        $id = strtolower($id);

        return match (true) {
            str_contains($task, 'text-to-image'), str_contains($task, 'image generation') => 'image',
            str_contains($task, 'embedding') => 'embedding',
            str_contains($task, 'speech'), str_contains($task, 'audio'), str_contains($task, 'transcription') => 'audio',
            str_contains($task, 'text generation'), str_contains($task, 'chat') => 'chat',
            str_contains($id, 'flux'), str_contains($id, 'stable-diffusion'), str_contains($id, 'image') => 'image',
            str_contains($id, 'embed') => 'embedding',
            str_contains($id, 'whisper'), str_contains($id, 'tts') => 'audio',
            default => 'chat',
        };
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function contextWindowFrom(array $row): ?int
    {
        foreach ((array) ($row['properties'] ?? []) as $property) {
            if (! is_array($property)) {
                continue;
            }

            if ((string) ($property['property_id'] ?? $property['id'] ?? '') !== 'context_window') {
                continue;
            }

            $value = $property['value'] ?? null;

            return is_numeric($value) ? (int) $value : null;
        }

        return null;
    }

    /**
     * Endpoint native Workers AI: POST /ai/run/{model} dengan hasil di result.image.
     *
     * @return array<int, string>
     */
    private function runModelImage(string $model, string $prompt): array
    {
        $this->assertBaseUrlIsUsable();

        $base = $this->accountBaseUrl();

        if ($base === null) {
            throw new AiException('Base URL Cloudflare tidak valid.');
        }

        $input = ['prompt' => $prompt];

        // `steps` hanya didokumentasikan untuk flux-1-schnell. Model lain bisa
        // menolak field yang tidak dikenal.
        if ($model === self::FALLBACK_IMAGE_MODEL) {
            $input['steps'] = 4;
        }

        $url = $base.'/ai/run/'.$model;
        $multipart = $this->requiresMultipartInput($model);
        $response = $this->postImage($url, $input, $multipart);

        if ($response->failed() && ! $multipart && $response->status() === 400) {
            $detail = (string) $this->errorDetail($response);

            // Sebagian model (mis. FLUX.2) hanya menerima multipart/form-data.
            if (str_contains(strtolower($detail), 'multipart')) {
                $response = $this->postImage($url, $input, true);
            }
        }

        if ($response->failed()) {
            throw new AiException(
                'Cloudflare menolak permintaan gambar ('.$response->status().'): '.($this->errorDetail($response) ?? 'tidak ada detail.'),
                $response->status(),
                $response->status() >= 500,
            );
        }

        $images = [];

        foreach ([(array) $response->json('result.images', []), [$response->json('result.image')]] as $group) {
            foreach ($group as $item) {
                if (is_string($item) && trim($item) !== '') {
                    $images[] = $item;
                }
            }
        }

        if ($images === []) {
            throw new AiException('Cloudflare tidak mengembalikan gambar. Coba prompt lain atau model gambar yang tersedia.');
        }

        return $images;
    }

    /**
     * Model FLUX.2 hanya menerima multipart/form-data, walau hanya ada prompt.
     */
    private function requiresMultipartInput(string $model): bool
    {
        return str_starts_with($model, '@cf/black-forest-labs/flux-2');
    }

    /**
     * @param  array<string, mixed>  $input
     */
    private function postImage(string $url, array $input, bool $multipart): Response
    {
        try {
            $request = $this->request()->timeout(180);

            if ($multipart) {
                return $request->asMultipart()->post($url, array_map(
                    fn (mixed $value): string => (string) $value,
                    $input,
                ));
            }

            return $request->post($url, $input);
        } catch (ConnectionException $exception) {
            throw new AiException(
                'Tidak dapat terhubung ke Cloudflare Workers AI. Periksa koneksi internet lalu coba lagi.',
                null,
                true,
                $exception,
            );
        }
    }
}
