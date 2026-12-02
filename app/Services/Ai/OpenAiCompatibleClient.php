<?php

namespace App\Services\Ai;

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

/**
 * Minimal client for any OpenAI-compatible endpoint (OpenAI, OpenRouter, custom gateways).
 */
class OpenAiCompatibleClient
{
    public function __construct(private readonly ProviderCredentials $credentials) {}

    private function request(): PendingRequest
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
            ->timeout(180);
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
                ->post($this->url('chat/completions'), [
                    'model' => $model,
                    'messages' => $messages,
                    'temperature' => $options['temperature'] ?? 0.7,
                    'max_tokens' => $options['max_tokens'] ?? 8192,
                    'stream' => true,
                    'stream_options' => ['include_usage' => true],
                ]);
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
        $model = (string) ($options['model'] ?? 'gpt-image-1');

        if ($this->isGeminiImageModel($model)) {
            return $this->generateGeminiImage($prompt, $options, null);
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
        $model = (string) ($options['model'] ?? 'gpt-image-1');

        if ($this->isGeminiImageModel($model)) {
            return $this->generateGeminiImage($prompt, $options, $imagePath);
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
                'model' => $this->normalizeModel((string) ($options['model'] ?? 'gpt-image-1')),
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
                    'model' => $this->normalizeModel((string) ($options['model'] ?? 'gpt-image-1')),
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

    private function failure(int $status, ?string $message): AiException
    {
        $retryable = in_array($status, [408, 409, 425, 429], true) || $status >= 500;

        return new AiException($this->errorMessage($status, $message), $status, $retryable);
    }

    private function connectionFailure(ConnectionException $exception): AiException
    {
        return new AiException(
            'Tidak dapat terhubung ke provider AI. Periksa koneksi internet, base URL, dan status provider.',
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
            $status === 404 => "Endpoint model tidak ditemukan (404). Periksa base URL dan nama model. {$detail}",
            $status === 429 => 'Terlalu banyak permintaan (429). Coba lagi beberapa saat.',
            $status >= 500 => "Provider sedang bermasalah ({$status}). Coba lagi nanti.",
            default => "Permintaan gagal ({$status}): {$detail}",
        };
    }

    private function isGeminiImageModel(string $model): bool
    {
        return str_contains($this->credentials->baseUrl, 'generativelanguage.googleapis.com')
            && str_contains(strtolower($model), 'gemini')
            && str_contains(strtolower($model), 'image');
    }

    private function geminiNativeBaseUrl(): string
    {
        $base = rtrim($this->credentials->baseUrl, '/');

        if (str_ends_with($base, '/openai')) {
            $base = substr($base, 0, -7);
        }

        return rtrim($base, '/');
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
        return $this->credentials->preset === 'openrouter'
            || str_contains($this->credentials->baseUrl, 'openrouter.ai');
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
    private function errorDetail(Response $response): ?string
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
     * @param  array<string, mixed>  $options
     * @return array<int, string>
     */
    private function generateGeminiImage(string $prompt, array $options, ?string $source): array
    {
        $model = $this->normalizeModel((string) ($options['model'] ?? 'gemini-2.5-flash-image'));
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

        $generationConfig = [
            'responseModalities' => ['IMAGE'],
        ];

        $aspectRatio = (string) ($options['aspect_ratio'] ?? '');

        if ($aspectRatio !== '') {
            $generationConfig['imageConfig'] = ['aspectRatio' => $aspectRatio];
        }

        // Model gambar Gemini menolak candidateCount > 1 ("Multiple candidates is not enabled for
        // this model"), jadi setiap gambar diminta lewat permintaan tersendiri.
        $count = $this->imageCount($options);
        $deadline = microtime(true) + 240;
        $images = [];

        for ($index = 0; $index < $count; $index++) {
            if ($images !== [] && microtime(true) > $deadline) {
                break;
            }

            try {
                $response = Http::withHeaders([
                    'x-goog-api-key' => $this->credentials->apiKey,
                    'Content-Type' => 'application/json',
                ])
                    ->timeout(180)
                    ->post($url, [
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
     * @param  array<string, mixed>  $model  entri mentah dari endpoint /models
     */
    private function guessKind(string $id, array $model = []): string
    {
        // Provider seperti OpenRouter melaporkan modalitas keluaran secara eksplisit.
        $outputs = data_get($model, 'architecture.output_modalities');

        if (is_array($outputs) && in_array('image', $outputs, true)) {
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
