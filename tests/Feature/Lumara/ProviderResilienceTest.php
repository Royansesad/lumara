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
