<?php

namespace App\Services\Ai;

use App\Services\Ai\Dto\ChatChunk;
use App\Services\Ai\Dto\ModelInfo;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\Dto\Usage;
use Generator;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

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
            ->timeout(180);
    }

    /**
     * @return array<int, ModelInfo>
     */
    public function listModels(): array
    {
        $response = $this->request()->timeout(15)->get($this->credentials->modelsUrl());

        if ($response->failed()) {
            throw new AiException($this->errorMessage($response->status(), $response->json('error.message')));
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
                kind: $this->guessKind($id),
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
        $response = $this->request()->post($this->url('chat/completions'), [
            'model' => $model,
            'messages' => $messages,
            'temperature' => $options['temperature'] ?? 0.7,
            'max_tokens' => $options['max_tokens'] ?? 8192,
        ]);

        if ($response->failed()) {
            throw new AiException($this->errorMessage($response->status(), $response->json('error.message')));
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

        if ($response->failed()) {
            throw new AiException($this->errorMessage($response->status(), $response->json('error.message')));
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
        $response = $this->request()->post($this->url('images/generations'), [
            'model' => $options['model'] ?? 'gpt-image-1',
            'prompt' => $prompt,
            'n' => min(4, max(1, (int) ($options['count'] ?? 1))),
            'size' => $options['size'] ?? '1024x1024',
        ]);

        if ($response->failed()) {
            throw new AiException($this->errorMessage($response->status(), $response->json('error.message')));
        }

        $images = [];

        foreach ((array) $response->json('data', []) as $item) {
            if (is_array($item) && filled($item['b64_json'] ?? null)) {
                $images[] = (string) $item['b64_json'];
            } elseif (is_array($item) && filled($item['url'] ?? null)) {
                $images[] = (string) $item['url'];
            }
        }

        if ($images === []) {
            throw new AiException('Provider tidak mengembalikan gambar.');
        }

        return $images;
    }

    private function url(string $path): string
    {
        return rtrim($this->credentials->baseUrl, '/').'/'.ltrim($path, '/');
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

    private function guessKind(string $id): string
    {
        return match (true) {
            str_contains($id, 'image'),
            str_contains($id, 'dall-e'),
            str_contains($id, 'flux'),
            str_contains($id, 'stable-diffusion') => 'image',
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
