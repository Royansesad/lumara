<?php

namespace App\Services\Ai;

use App\Models\AiProvider;
use App\Services\Ai\Dto\ChatChunk;
use App\Services\Ai\Dto\ModelInfo;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\Dto\Usage;
use Generator;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Minimal client for any OpenAI-compatible endpoint (OpenAI, OpenRouter, custom gateways).
 */
class OpenAiCompatibleClient
{
    public function __construct(protected readonly ProviderCredentials $credentials) {}

    protected function request(): PendingRequest
    {
        $headers = ['Accept' => 'application/json'];

        if ($this->credentials->preset === 'openrouter') {
            $headers['HTTP-Referer'] = config('app.url');
            $headers['X-Title'] = config('app.name');
        }

        return Http::withToken($this->credentials->apiKey)
            ->withHeaders($headers)
            ->acceptJson()
            ->connectTimeout(20)
            ->timeout(180)
            ->retry(3, 500, fn (Throwable $exception): bool => $exception instanceof ConnectionException, throw: false);
    }

    /**
     * Request native Gemini dengan batas koneksi dan retry singkat, karena
     * kegagalan koneksi ke Google sering hanya sesaat.
     */
    private function geminiRequest(): PendingRequest
    {
        return Http::withHeaders([
            'x-goog-api-key' => $this->credentials->apiKey,
            'Content-Type' => 'application/json',
        ])
            ->connectTimeout(20)
            ->timeout(180)
            ->retry(3, 500, fn (Throwable $exception): bool => $exception instanceof ConnectionException, throw: false);
    }

    /**
     * @return array<int, ModelInfo>
     */
    public function listModels(): array
    {
        try {
            $response = $this->request()->timeout(15)->get($this->credentials->modelsUrl());
        } catch (ConnectionException $exception) {
            throw $this->connectionFailure($exception);
        }

        if ($response->failed()) {
            throw $this->failure($response->status(), $this->errorDetail($response));
        }

        $models = [];

        foreach ((array) $response->json('data', []) as $model) {
            $id = is_array($model) ? (string) ($model['id'] ?? '') : (string) $model;

            if ($this->isGemini()) {
                $id = $this->normalizeGeminiModel($id);
            }

            if ($id === '') {
                continue;
            }

            $name = is_array($model) ? trim((string) ($model['name'] ?? '')) : '';

            $models[] = new ModelInfo(
                id: $id,
                label: $name !== '' ? $name : str($id)->replace(['-', '_'], ' ')->title()->toString(),
                kind: $this->guessKind($id, is_array($model) ? $model : []),
                contextWindow: is_array($model) ? ($model['context_length'] ?? null) : null,
            );
        }

        usort($models, fn (ModelInfo $a, ModelInfo $b): int => strcmp($a->id, $b->id));

        return $models;
    }

    /**
     * @param  array<int, array{role: string, content: string}>  $messages
     * @param  array<string, mixed>  $options
     * @return array{content: string, usage: Usage}
     */
    public function chat(array $messages, string $model, array $options = []): array
    {
        try {
            $response = $this->request()->post($this->url('chat/completions'), [
                'model' => $model,
                'messages' => $messages,
                'temperature' => $options['temperature'] ?? 0.7,
                'max_tokens' => $options['max_tokens'] ?? 8192,
            ]);
        } catch (ConnectionException $exception) {
            throw $this->connectionFailure($exception);
        }

        if ($response->failed()) {
            throw $this->failure($response->status(), $this->errorDetail($response));
        }

        return [
            'content' => (string) ($response->json('choices.0.message.content') ?? ''),
            'usage' => Usage::fromPayload((array) $response->json('usage', [])),
        ];
    }

    /**
     * @param  array<int, array{role: string, content: string}>  $messages
     * @param  array<string, mixed>  $options
     * @return Generator<int, ChatChunk>
     */
    public function streamChat(array $messages, string $model, array $options = []): Generator
    {
        try {
            $response = $this->request()
                ->withHeaders(['Accept' => 'text/event-stream'])
                ->withOptions(['stream' => true])
                ->post($this->url('chat/completions'), $this->streamPayload($messages, $model, $options));
        } catch (ConnectionException $exception) {
            throw $this->connectionFailure($exception);
        }

        if ($response->failed()) {
            throw $this->failure($response->status(), $this->errorDetail($response));
        }

        $body = $response->toPsrResponse()->getBody();
        $buffer = '';

        while (! $body->eof()) {
            $buffer .= $body->read(2048);

            while (($position = strpos($buffer, "\n")) !== false) {
                $line = trim(substr($buffer, 0, $position));
                $buffer = substr($buffer, $position + 1);

                $chunk = $this->parseLine($line);

                if ($chunk === null) {
                    continue;
                }

                if ($chunk->done) {
                    return;
                }

                yield $chunk;
            }
        }
    }

    /**
     * Payload streaming standar OpenAI. Handler provider dapat mengubahnya bila
     * endpoint menolak field tertentu.
     *
     * @param  array<int, array{role: string, content: string}>  $messages
     * @param  array<string, mixed>  $options
     * @return array<string, mixed>
     */
    protected function streamPayload(array $messages, string $model, array $options): array
    {
        return [
            'model' => $model,
            'messages' => $messages,
            'temperature' => $options['temperature'] ?? 0.7,
            'max_tokens' => $options['max_tokens'] ?? 8192,
            'stream' => true,
            'stream_options' => ['include_usage' => true],
        ];
    }

    private function parseLine(string $line): ?ChatChunk
    {
        if ($line === '' || ! str_starts_with($line, 'data:')) {
            return null;
        }

        $payload = trim(substr($line, 5));

        if ($payload === '[DONE]') {
            return new ChatChunk('', true);
        }

        $json = json_decode($payload, true);

        if (! is_array($json)) {
            return null;
        }

        if (isset($json['error']['message'])) {
            throw new AiException((string) $json['error']['message']);
        }

        $finishReason = $json['choices'][0]['finish_reason'] ?? null;
        $delta = $json['choices'][0]['delta']['content'] ?? '';

        if (! is_string($delta) || $delta === '') {
            return is_string($finishReason) ? new ChatChunk('', false, $finishReason) : null;
        }

        return new ChatChunk($delta, false, is_string($finishReason) ? $finishReason : null);
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<int, string> base64 payloads or remote URLs
     */
    public function generateImage(string $prompt, array $options = []): array
    {
        $model = trim((string) ($options['model'] ?? ''));

        if ($model === '') {
            $model = $this->providerFallbackImageModel();
        }

        if ($this->isGemini()) {
            $model = $this->normalizeGeminiModel($model);
        }

        if ($model === '') {
            throw new AiException('Model gambar belum ditentukan. Pilih model gambar dari provider atau ketik id model custom.');
        }

        // Teruskan model yang sudah diresolusi agar route & payload konsisten.
        $options['model'] = $model;

        if ($this->isGeminiImagenModel($model)) {
            return $this->generateImagenImage($prompt, $options);
        }

        if ($this->isGeminiImageModel($model)) {
            return $this->generateGeminiImage($prompt, $options);
        }

        if ($this->isOpenRouter()) {
            return $this->generateOpenRouterImage($prompt, $options, null);
        }

        return $this->generateOpenAiImage($prompt, $options);
    }

    /**
     * Membuat gambar dari gambar sumber (sketsa).
     *
     * @param  array<string, mixed>  $options
     * @return array<int, string> base64 payloads or remote URLs
     */
    public function editImage(string $imagePath, string $prompt, array $options = []): array
    {
        $model = trim((string) ($options['model'] ?? ''));

        if ($model === '') {
            $model = $this->providerFallbackImageModel();
        }

        if ($this->isGemini()) {
            $model = $this->normalizeGeminiModel($model);
        }

        if ($model === '') {
            throw new AiException('Model gambar belum ditentukan. Pilih model gambar dari provider atau ketik id model custom.');
        }

        // Teruskan model yang sudah diresolusi agar route & payload konsisten.
        $options['model'] = $model;

        if ($this->isGeminiImagenModel($model)) {
            throw new AiException('Model Imagen hanya membuat gambar dari teks. Pilih model Gemini image (mis. gemini-2.5-flash-image) untuk mengedit sketsa.');
        }

        if ($this->isGeminiImageModel($model)) {
            return $this->editGeminiImage($prompt, $options, $imagePath);
        }

        if ($this->isOpenRouter()) {
            return $this->generateOpenRouterImage($prompt, $options, $imagePath);
        }

        return $this->editOpenAiImage($imagePath, $prompt, $options);
    }

    /**
     * OpenAI Images API: POST /images/generations.
     *
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function generateOpenAiImage(string $prompt, array $options): array
    {
        try {
            $response = $this->request()->timeout(180)->post($this->url('images/generations'), [
                'model' => $this->normalizeModel((string) ($options['model'] ?? $this->providerFallbackImageModel())),
                'prompt' => $prompt,
                'n' => $this->imageCount($options),
                'size' => $options['size'] ?? '1024x1024',
            ]);
        } catch (ConnectionException $exception) {
            throw $this->connectionFailure($exception);
        }

        if ($response->failed()) {
            throw $this->failure($response->status(), $this->errorDetail($response));
        }

        return $this->extractImages($response, 'Provider tidak mengembalikan gambar.');
    }

    /**
     * OpenAI Images API: POST /images/edits (multipart).
     *
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function editOpenAiImage(string $imagePath, string $prompt, array $options): array
    {
        try {
            $response = $this->request()
                ->attach('image', (string) file_get_contents($imagePath), basename($imagePath), [
                    'Content-Type' => (string) (mime_content_type($imagePath) ?: 'image/png'),
                ])
                ->timeout(180)
                ->post($this->url('images/edits'), [
                    'model' => $this->normalizeModel((string) ($options['model'] ?? $this->providerFallbackImageModel())),
                    'prompt' => $prompt,
                    'n' => $this->imageCount($options),
                    'size' => $options['size'] ?? '1024x1024',
                ]);
        } catch (ConnectionException $exception) {
            throw $this->connectionFailure($exception);
        }

        if ($response->failed()) {
            throw $this->failure($response->status(), $this->errorDetail($response));
        }

        return $this->extractImages($response, 'Provider tidak mengembalikan gambar dari sketsa.');
    }

    /**
     * OpenRouter Unified Image API: POST /images. Rasio dikirim sebagai aspect_ratio (bukan piksel,
     * karena sebagian provider menolak size eksplisit) dan sketsa lewat input_references.
     * Gateway yang belum punya rute ini (404) dialihkan ke rute OpenAI-compatible.
     *
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function generateOpenRouterImage(string $prompt, array $options, ?string $source): array
    {
        $payload = [
            'model' => (string) ($options['model'] ?? ''),
            'prompt' => $prompt,
            'n' => $this->imageCount($options),
        ];

        $aspectRatio = (string) ($options['aspect_ratio'] ?? '');

        if ($aspectRatio !== '') {
            $payload['aspect_ratio'] = $aspectRatio;
        }

        if ($source !== null && is_file($source)) {
            $payload['input_references'] = [$this->dataUrl($source)];
        }

        try {
            $response = $this->request()->timeout(180)->post($this->url('images'), $payload);
        } catch (ConnectionException $exception) {
            throw $this->connectionFailure($exception);
        }

        if ($response->status() === 404) {
            return $source !== null
                ? $this->editOpenAiImage($source, $prompt, $options)
                : $this->generateOpenAiImage($prompt, $options);
        }

        if ($response->failed()) {
            throw $this->failure($response->status(), $this->errorDetail($response));
        }

        return $this->extractImages(
            $response,
            $source !== null ? 'Provider tidak mengembalikan gambar dari sketsa.' : 'Provider tidak mengembalikan gambar.',
        );
    }

    private function url(string $path): string
    {
        return rtrim($this->credentials->baseUrl, '/').'/'.ltrim($path, '/');
    }

    protected function failure(int $status, ?string $message): AiException
    {
        $retryable = in_array($status, [408, 409, 425], true) || $status >= 500;

        // Kuota habis tidak akan pulih dalam hitungan detik: jangan buang
        // beberapa percobaan dan waktu tunggu untuk galat yang sama.
        if ($status === 429) {
            $retryable = ! $this->isQuotaExhausted($message);
        }

        return new AiException($this->errorMessage($status, $message), $status, $retryable);
    }

    private function isQuotaExhausted(?string $message): bool
    {
        $message = strtolower((string) $message);

        if ($message === '') {
            return false;
        }

        // Google menandai kuota yang benar-benar nol dengan "limit: 0".
        // Retry tidak akan menolong; perlu billing atau kuota baru.
        if (str_contains($message, 'limit: 0') || str_contains($message, 'billing') || str_contains($message, 'credit')) {
            return true;
        }

        // Kuota harian baru pulih setelah reset, bukan dalam hitungan detik.
        if (str_contains($message, 'per day') || str_contains($message, 'daily')) {
            return true;
        }

        // Batas per menit masih layak dicoba ulang setelah jeda.
        if (str_contains($message, 'per minute') || str_contains($message, 'rate limit')) {
            return false;
        }

        return str_contains($message, 'quota') || str_contains($message, 'exhaust');
    }

    private function isZeroQuota(?string $message): bool
    {
        return preg_match('/limit:\s*0\b/i', (string) $message) === 1;
    }

    private function rateLimitMessage(?string $message): string
    {
        $retry = $this->retryDelay($message);
        $suffix = $retry === null ? '' : " Coba lagi dalam {$retry}.";

        if ($this->isZeroQuota($message)) {
            return 'Model ini tidak memiliki kuota pada paket/free tier Anda (limit 0). '
                .'Aktifkan billing di dashboard provider atau pilih model/provider lain.'.$suffix;
        }

        if ($this->isQuotaExhausted($message)) {
            return 'Kuota atau kredit provider habis (429). Periksa kuota/billing di dashboard provider.'.$suffix;
        }

        return 'Terlalu banyak permintaan (429).'.($suffix !== '' ? $suffix : ' Coba lagi beberapa saat.');
    }

    /**
     * Ambil jeda retry dari pesan provider ("Please retry in 5h19m46s").
     */
    private function retryDelay(?string $message): ?string
    {
        $unit = '(?:hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)';
        $duration = '[0-9]+(?:\.[0-9]+)?\s*'.$unit.'(?:\s*[0-9]+(?:\.[0-9]+)?\s*'.$unit.')*';

        if (preg_match('/(?:retry|try(?:\s+again)?)\s+(?:in|after)\s+('.$duration.')/i', (string) $message, $matches) !== 1) {
            return null;
        }

        preg_match_all('/([0-9]+(?:\.[0-9]+)?)\s*('.$unit.')/i', $matches[1], $parts, PREG_SET_ORDER);

        $seconds = 0.0;

        foreach ($parts as $part) {
            $value = (float) $part[1];
            $seconds += match (strtolower($part[2][0])) {
                'h' => $value * 3600,
                'm' => $value * 60,
                default => $value,
            };
        }

        if ($seconds <= 0) {
            return null;
        }

        if ($seconds >= 3600) {
            return sprintf('%d jam %d menit', intdiv((int) $seconds, 3600), intdiv((int) $seconds % 3600, 60));
        }

        if ($seconds >= 60) {
            return sprintf('%d menit', intdiv((int) $seconds, 60));
        }

        return sprintf('%d detik', max(1, (int) ceil($seconds)));
    }

    private function connectionFailure(ConnectionException $exception): AiException
    {
        $host = parse_url($this->credentials->baseUrl, PHP_URL_HOST) ?: 'provider AI';
        $reason = match (true) {
            str_contains($exception->getMessage(), 'cURL error 28') => 'waktu koneksi habis',
            str_contains($exception->getMessage(), 'Could not resolve host') => 'nama host tidak dapat di-resolve',
            default => 'koneksi gagal',
        };

        return new AiException(
            "Tidak dapat terhubung ke {$host} ({$reason}). Periksa koneksi internet lalu coba lagi.",
            null,
            true,
            $exception,
        );
    }

    private function errorMessage(int $status, ?string $message): string
    {
        $detail = $message ?: 'Tidak ada detail dari provider.';

        return match (true) {
            $status === 401 => 'Kunci API ditolak (401). Periksa kembali kunci dan provider yang dipilih.',
            $status === 402 => 'Kredit provider habis (402). Top up di dashboard provider Anda.',
            $status === 404 => 'Endpoint model tidak ditemukan (404). Periksa base URL dan nama model.'.$this->gemini404Hint()." {$detail}",
            $status === 429 => $this->rateLimitMessage($message),
            $status >= 500 => "Provider sedang bermasalah ({$status}). Coba lagi nanti.",
            default => "Permintaan gagal ({$status}): {$detail}",
        };
    }

    private function isGemini(): bool
    {
        return $this->credentials->preset === 'gemini'
            || str_contains($this->credentials->baseUrl, 'generativelanguage.googleapis.com');
    }

    private function normalizeGeminiModel(string $model): string
    {
        return preg_replace('#^(?:models/)+#', '', trim($model)) ?? $model;
    }

    private function isGeminiImagenModel(string $model): bool
    {
        $model = strtolower($this->normalizeGeminiModel($model));

        return $this->isGemini() && str_contains($model, 'imagen');
    }

    private function isGeminiImageModel(string $model): bool
    {
        $model = strtolower($this->normalizeGeminiModel($model));

        return $this->isGemini()
            && (str_contains($model, 'image') || str_contains($model, 'nano-banana'));
    }

    /**
     * Base URL native Gemini (v1beta), dinormalisasi dari base URL OpenAI-compatible
     * maupun base URL native tanpa versi.
     */
    private function geminiNativeBaseUrl(): string
    {
        $base = rtrim($this->credentials->baseUrl, '/');
        $base = rtrim((string) preg_replace('#/openai$#', '', $base), '/');

        if (str_contains($base, 'generativelanguage.googleapis.com')) {
            $base = (string) preg_replace('#/v\d+(beta\d*)?$#', '', $base);

            return rtrim($base, '/').'/v1beta';
        }

        if (preg_match('#/v1$#', $base) === 1) {
            return substr($base, 0, -3).'/v1beta';
        }

        if (preg_match('#/v\d+(beta\d*)?$#', $base) !== 1) {
            return rtrim($base, '/').'/v1beta';
        }

        return $base;
    }

    /**
     * Imagen memakai endpoint native :predict (bukan :generateContent) dengan
     * payload instances/parameters dan hasil di predictions[].
     *
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function generateImagenImage(string $prompt, array $options): array
    {
        $model = $this->normalizeGeminiModel((string) ($options['model'] ?? ''));
        $url = $this->geminiNativeBaseUrl().'/models/'.rawurlencode($model).':predict';

        $parameters = [
            'sampleCount' => $this->imageCount($options),
        ];

        $aspectRatio = $this->imagenAspectRatio((string) ($options['aspect_ratio'] ?? ''));

        if ($aspectRatio !== null) {
            $parameters['aspectRatio'] = $aspectRatio;
        }

        try {
            $response = $this->geminiRequest()->post($url, [
                'instances' => [['prompt' => $prompt]],
                'parameters' => $parameters,
            ]);
        } catch (ConnectionException $exception) {
            throw $this->connectionFailure($exception);
        }

        if ($response->failed()) {
            throw $this->failure($response->status(), $this->errorDetail($response));
        }

        $images = $this->extractImagenImages((array) $response->json('predictions', []));

        if ($images === []) {
            throw new AiException('Provider tidak mengembalikan gambar.');
        }

        return $images;
    }

    /**
     * Imagen hanya mendukung 1:1, 3:4, 4:3, 9:16 dan 16:9.
     */
    private function imagenAspectRatio(string $ratio): ?string
    {
        return match ($ratio) {
            '1:1', '3:4', '4:3', '9:16', '16:9' => $ratio,
            '4:5' => '3:4',
            default => null,
        };
    }

    /**
     * @param  array<int, mixed>  $predictions
     * @return array<int, string>
     */
    private function extractImagenImages(array $predictions): array
    {
        $images = [];

        foreach ($predictions as $prediction) {
            if (! is_array($prediction)) {
                continue;
            }

            if (filled($prediction['bytesBase64Encoded'] ?? null)) {
                $images[] = (string) $prediction['bytesBase64Encoded'];
            } elseif (filled($prediction['gcsUri'] ?? null)) {
                $images[] = (string) $prediction['gcsUri'];
            }
        }

        return $images;
    }

    /**
     * Gemini memakai endpoint native :generateContent karena lapisan
     * OpenAI-compatible menolak payload tambahan (mis. extra_body) dan tidak
     * mendukung /images/edits untuk sketsa.
     *
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function generateGeminiImage(string $prompt, array $options): array
    {
        return $this->postGeminiImage($prompt, $options, null, 'Provider tidak mengembalikan gambar.');
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function editGeminiImage(string $prompt, array $options, string $source): array
    {
        return $this->postGeminiImage($prompt, $options, $source, 'Provider tidak mengembalikan gambar dari sketsa.');
    }

    /**
     * Model gambar Gemini menolak candidateCount > 1 ("Multiple candidates is not enabled for
     * this model"), jadi setiap gambar diminta lewat permintaan tersendiri. Bila sebagian batch
     * sudah berhasil, kegagalan sisanya tidak membuang hasil yang ada.
     *
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function postGeminiImage(string $prompt, array $options, ?string $source, string $emptyMessage): array
    {
        $model = $this->normalizeGeminiModel((string) ($options['model'] ?? 'gemini-2.5-flash-image'));
        $url = $this->geminiNativeBaseUrl().'/models/'.rawurlencode($model).':generateContent';

        $parts = [];

        if ($source !== null && is_file($source)) {
            $mime = (string) (mime_content_type($source) ?: 'image/png');
            $parts[] = [
                'inline_data' => [
                    'mime_type' => $mime,
                    'data' => base64_encode((string) file_get_contents($source)),
                ],
            ];
        }

        $parts[] = ['text' => $prompt];

        $generationConfig = ['responseModalities' => ['TEXT', 'IMAGE']];
        $aspectRatio = (string) ($options['aspect_ratio'] ?? '');

        if ($aspectRatio !== '') {
            $generationConfig['imageConfig'] = ['aspectRatio' => $aspectRatio];
        }

        $count = $this->imageCount($options);
        $deadline = microtime(true) + 240;
        $images = [];

        for ($index = 0; $index < $count; $index++) {
            if ($images !== [] && microtime(true) > $deadline) {
                break;
            }

            try {
                $response = $this->geminiRequest()->post($url, [
                    'contents' => [
                        ['parts' => $parts],
                    ],
                    'generationConfig' => $generationConfig,
                ]);
            } catch (ConnectionException $exception) {
                if ($images !== []) {
                    Log::warning('Gemini terputus di tengah batch gambar: '.$exception->getMessage());

                    break;
                }

                throw $this->connectionFailure($exception);
            }

            if ($response->failed()) {
                if ($images !== []) {
                    Log::warning('Gemini menolak sebagian batch gambar ('.$response->status().'): '.$this->errorDetail($response));

                    break;
                }

                throw $this->failure($response->status(), $this->errorDetail($response));
            }

            $found = $this->geminiImages($response);

            if ($found === []) {
                if ($images !== []) {
                    break;
                }

                throw new AiException($this->geminiEmptyReason($response));
            }

            array_push($images, ...$found);
        }

        if ($images === []) {
            throw new AiException($emptyMessage);
        }

        return array_slice($images, 0, $count);
    }

    /**
     * @return array<int, string> base64 payloads
     */
    private function geminiImages(Response $response): array
    {
        $images = [];

        foreach ((array) $response->json('candidates', []) as $candidate) {
            if (! is_array($candidate)) {
                continue;
            }

            foreach ((array) ($candidate['content']['parts'] ?? []) as $part) {
                // Gambar "thought" adalah draf internal model, bukan hasil akhir.
                if (! is_array($part) || ($part['thought'] ?? false) === true) {
                    continue;
                }

                $data = $part['inlineData']['data'] ?? $part['inline_data']['data'] ?? null;

                if (filled($data)) {
                    $images[] = (string) $data;
                }
            }
        }

        return $images;
    }

    /**
     * Jelaskan kenapa Gemini tidak memberi gambar (diblokir, ditolak, atau hanya membalas teks).
     */
    private function geminiEmptyReason(Response $response): string
    {
        $reason = collect([
            $response->json('promptFeedback.blockReason'),
            $response->json('candidates.0.finishReason'),
        ])->filter(fn ($value): bool => is_string($value) && $value !== '')->implode(', ');

        $text = collect((array) $response->json('candidates.0.content.parts', []))
            ->map(fn ($part): mixed => is_array($part) ? ($part['text'] ?? null) : null)
            ->filter(fn ($value): bool => is_string($value) && trim($value) !== '')
            ->implode(' ');

        $message = 'Gemini tidak mengembalikan gambar';

        if ($reason !== '') {
            $message .= " (alasan: {$reason})";
        }

        if ($text !== '') {
            $message .= ': '.str($text)->limit(240)->toString();
        }

        return $message.'.';
    }

    /**
     * @param  array<string, mixed>  $options
     */
    private function imageCount(array $options): int
    {
        return min(4, max(1, (int) ($options['count'] ?? 1)));
    }

    private function isOpenRouter(): bool
    {
        return $this->credentials->effectivePreset() === 'openrouter';
    }

    /**
     * Model gambar fallback sesuai preset efektif provider (bukan hardcoded
     * ke satu provider). Kosong bila provider tidak punya model gambar yang
     * diketahui; pemanggil harus memilih model.
     */
    private function providerFallbackImageModel(): string
    {
        return AiProvider::imageModelFallbacks($this->credentials->effectivePreset())[0] ?? '';
    }

    /**
     * Endpoint /models milik Google mengembalikan id berawalan "models/" yang tidak valid
     * bila dikirim kembali sebagai nama model.
     */
    private function normalizeModel(string $model): string
    {
        if (str_contains($this->credentials->baseUrl, 'generativelanguage.googleapis.com') && str_starts_with($model, 'models/')) {
            return substr($model, 7);
        }

        return $model;
    }

    private function dataUrl(string $path): string
    {
        return 'data:'.(mime_content_type($path) ?: 'image/png').';base64,'.base64_encode((string) file_get_contents($path));
    }

    /**
     * @return array<int, string> base64 payloads or remote URLs
     */
    private function extractImages(Response $response, string $emptyMessage): array
    {
        $images = [];

        foreach ((array) $response->json('data', []) as $item) {
            if (is_array($item) && filled($item['b64_json'] ?? null)) {
                $images[] = (string) $item['b64_json'];
            } elseif (is_array($item) && filled($item['url'] ?? null)) {
                $images[] = (string) $item['url'];
            }
        }

        if ($images === []) {
            throw new AiException($emptyMessage);
        }

        return $images;
    }

    /**
     * Pesan error provider sebagai teks. Tidak mengasumsikan error.message selalu string, dan
     * menyertakan error.metadata.raw milik OpenRouter yang memuat penyebab sebenarnya.
     */
    protected function errorDetail(Response $response): ?string
    {
        $error = $response->json('error');

        $message = match (true) {
            is_string($error) => $error,
            is_array($error) => $error['message'] ?? null,
            default => $response->json('message'),
        };

        if (is_array($message)) {
            $message = json_encode($message, JSON_UNESCAPED_UNICODE);
        }

        $message = is_scalar($message) ? trim((string) $message) : '';

        if ($message === '') {
            $message = $this->cloudflareErrorDetail($response);
        }

        // Body non-JSON (mis. halaman HTML gateway) tetap memberi petunjuk.
        if ($message === '') {
            $message = str(strip_tags($response->body()))->squish()->limit(300)->toString();
        }

        $raw = is_array($error) ? data_get($error, 'metadata.raw') : null;

        if (is_array($raw)) {
            $raw = json_encode($raw, JSON_UNESCAPED_UNICODE);
        }

        if (is_string($raw) && trim($raw) !== '' && ! str_contains($message, $raw)) {
            $message = trim($message.' ('.str($raw)->limit(300)->toString().')');
        }

        return $message === '' ? null : $message;
    }

    /**
     * Cloudflare mengirim galat di `errors[]`, bukan `error.message`.
     */
    protected function cloudflareErrorDetail(Response $response): string
    {
        return collect((array) $response->json('errors', []))
            ->map(fn ($item): mixed => is_array($item) ? ($item['message'] ?? null) : (is_scalar($item) ? $item : null))
            ->filter(fn ($value): bool => is_string($value) && trim($value) !== '')
            ->map(fn (string $value): string => trim($value))
            ->implode('; ');
    }

    private function gemini404Hint(): string
    {
        if (! $this->isGemini()) {
            return '';
        }

        if (str_contains($this->credentials->baseUrl, 'generativelanguage.googleapis.com')) {
            return 'Pastikan nama model tersedia untuk kunci/proyek API ini (beberapa model, seperti Imagen, perlu akses terpisah).';
        }

        return 'Untuk Gemini gunakan base URL https://generativelanguage.googleapis.com/v1beta/openai dan model gambar seperti gemini-2.5-flash-image atau gemini-3-pro-image-preview.';
    }

    /**
     * @param  array<string, mixed>  $model  entri mentah dari endpoint /models
     */
    private function guessKind(string $id, array $model = []): string
    {
        // Provider melaporkan jenis model secara eksplisit (OpenRouter: architecture.output_modalities).
        $outputs = data_get($model, 'architecture.output_modalities', data_get($model, 'output_modalities'));

        if (is_array($outputs) && in_array('image', $outputs, true)) {
            return 'image';
        }

        // Beberapa provider mengirim kind/type eksplisit.
        $reported = strtolower((string) (data_get($model, 'kind') ?? data_get($model, 'type') ?? ''));

        if ($reported === 'image' || $reported === 'image-generation') {
            return 'image';
        }

        $capabilities = data_get($model, 'capabilities');

        if (is_array($capabilities) && in_array('image', array_map(fn ($capability): string => strtolower((string) $capability), $capabilities), true)) {
            return 'image';
        }

        $id = strtolower($id);

        return match (true) {
            str_contains($id, 'image'),
            str_contains($id, 'imagen'),
            str_contains($id, 'dall-e'),
            str_contains($id, 'flux'),
            str_contains($id, 'stable-diffusion'),
            str_contains($id, 'sdxl'),
            str_contains($id, 'sd3'),
            str_contains($id, 'ideogram'),
            str_contains($id, 'recraft'),
            str_contains($id, 'nano-banana'),
            str_contains($id, 'midjourney') => 'image',
            str_contains($id, 'embed') => 'embedding',
            str_contains($id, 'audio'),
            str_contains($id, 'tts'),
            str_contains($id, 'whisper'),
            str_contains($id, 'transcribe'),
            str_contains($id, 'speech') => 'audio',
            str_contains($id, 'sora') => 'video',
            str_contains($id, 'moderation') => 'moderation',
            default => 'chat',
        };
    }
}
