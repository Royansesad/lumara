<?php

use App\Services\Ai\AiException;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\OpenAiCompatibleClient;
use Illuminate\Support\Facades\Http;

function testClient(): OpenAiCompatibleClient
{
    return new OpenAiCompatibleClient(new ProviderCredentials(
        providerId: null,
        name: 'Uji',
        preset: 'openai',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: 'test-key',
    ));
}

function geminiTestClient(): OpenAiCompatibleClient
{
    return new OpenAiCompatibleClient(new ProviderCredentials(
        providerId: null,
        name: 'Gemini uji',
        preset: 'gemini',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        apiKey: 'test-key',
    ));
}

it('marks rate limit failures as retryable', function () {
    Http::fake(['*' => Http::response(['error' => ['message' => 'rate limited']], 429)]);

    try {
        testClient()->chat([['role' => 'user', 'content' => 'Halo']], 'gpt-4o-mini');
        $this->fail('AiException tidak dilempar.');
    } catch (AiException $exception) {
        expect($exception->status)->toBe(429)
            ->and($exception->retryable)->toBeTrue();
    }
});

it('does not retry rejected credentials', function () {
    Http::fake(['*' => Http::response(['error' => ['message' => 'invalid key']], 401)]);

    try {
        testClient()->chat([['role' => 'user', 'content' => 'Halo']], 'gpt-4o-mini');
        $this->fail('AiException tidak dilempar.');
    } catch (AiException $exception) {
        expect($exception->status)->toBe(401)
            ->and($exception->retryable)->toBeFalse();
    }
});

it('explains zero quota rate limits without retrying', function () {
    Http::fake([
        '*' => Http::response([
            'error' => [
                'code' => 429,
                'message' => 'You exceeded your current quota, please check your plan and billing details. '
                    .'Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, '
                    .'limit: 0, model: gemini-2.5-flash-preview-image. Please retry in 5h19m46.322352742s.',
                'status' => 'RESOURCE_EXHAUSTED',
            ],
        ], 429),
    ]);

    try {
        geminiTestClient()->chat([['role' => 'user', 'content' => 'Halo']], 'gemini-2.5-flash-image');
        $this->fail('AiException tidak dilempar.');
    } catch (AiException $exception) {
        expect($exception->status)->toBe(429)
            ->and($exception->retryable)->toBeFalse()
            ->and($exception->getMessage())->toContain('limit 0')
            ->and($exception->getMessage())->toContain('billing')
            ->and($exception->getMessage())->toContain('5 jam 19 menit');
    }
});

it('keeps per-minute rate limits retryable', function () {
    Http::fake([
        '*' => Http::response([
            'error' => ['message' => 'Rate limit reached for requests per minute. Please try again in 20s.'],
        ], 429),
    ]);

    try {
        testClient()->chat([['role' => 'user', 'content' => 'Halo']], 'gpt-4o-mini');
        $this->fail('AiException tidak dilempar.');
    } catch (AiException $exception) {
        expect($exception->status)->toBe(429)
            ->and($exception->retryable)->toBeTrue()
            ->and($exception->getMessage())->toContain('Terlalu banyak permintaan')
            ->and($exception->getMessage())->toContain('20 detik');
    }
});
