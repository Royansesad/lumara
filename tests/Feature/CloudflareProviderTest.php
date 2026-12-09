<?php

use App\Models\AiProvider;
use App\Models\User;
use App\Services\Ai\AiClientFactory;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use App\Services\Ai\CloudflareWorkersAiClient;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\OpenAiCompatibleClient;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    Cache::flush();
});

function cloudflareCredentials(string $baseUrl = 'https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1'): ProviderCredentials
{
    return new ProviderCredentials(
        providerId: null,
        name: 'Cloudflare uji',
        preset: 'cloudflare',
        baseUrl: $baseUrl,
        apiKey: 'cf-token-123456',
    );
}

it('uses the cloudflare handler for the cloudflare preset', function () {
    $factory = app(AiClientFactory::class);

    expect($factory->make(cloudflareCredentials()))->toBeInstanceOf(CloudflareWorkersAiClient::class)
        ->and($factory->make(new ProviderCredentials(
            providerId: null,
            name: 'Groq',
            preset: 'groq',
            baseUrl: 'https://api.groq.com/openai/v1',
            apiKey: 'gsk-uji',
        )))->toBeInstanceOf(OpenAiCompatibleClient::class)
        ->not->toBeInstanceOf(CloudflareWorkersAiClient::class);
});

it('lists cloudflare models from the model search endpoint', function () {
    Http::fake([
        'api.cloudflare.com/client/v4/accounts/acc-123/ai/models/search*' => Http::response([
            'result' => [
                [
                    'name' => '@cf/meta/llama-3.1-8b-instruct',
                    'task' => ['name' => 'Text Generation'],
                    'properties' => [['property_id' => 'context_window', 'value' => 128000]],
                ],
                [
                    'name' => '@cf/black-forest-labs/flux-1-schnell',
                    'task' => ['name' => 'Text-to-Image'],
                ],
            ],
            'success' => true,
        ]),
    ]);

    $models = (new CloudflareWorkersAiClient(cloudflareCredentials()))->listModels();
    $byId = collect($models)->keyBy->id;

    expect($byId)->toHaveCount(2)
        ->and($byId['@cf/meta/llama-3.1-8b-instruct']->kind)->toBe('chat')
        ->and($byId['@cf/meta/llama-3.1-8b-instruct']->contextWindow)->toBe(128000)
        ->and($byId['@cf/black-forest-labs/flux-1-schnell']->kind)->toBe('image');

    Http::assertSent(fn ($request): bool => str_contains($request->url(), '/accounts/acc-123/ai/models/search')
        && $request->hasHeader('Authorization', 'Bearer cf-token-123456'));
});

it('falls back to known workers ai models when model search fails', function () {
    Http::fake([
        'api.cloudflare.com/*' => Http::response(['success' => false, 'errors' => [['message' => 'gagal']]], 500),
    ]);

    $models = (new CloudflareWorkersAiClient(cloudflareCredentials()))->listModels();

    expect(array_map(fn ($model): string => $model->id, $models))->toBe(CloudflareWorkersAiClient::FALLBACK_MODELS);
});

it('sends chat to the workers ai openai compatible endpoint', function () {
    Http::fake([
        'api.cloudflare.com/client/v4/accounts/acc-123/ai/v1/chat/completions' => Http::response([
            'choices' => [['message' => ['content' => 'Halo dari Workers AI']]],
            'usage' => ['prompt_tokens' => 4, 'completion_tokens' => 6],
        ]),
    ]);

    $result = (new CloudflareWorkersAiClient(cloudflareCredentials()))->chat(
        [['role' => 'user', 'content' => 'Halo']],
        '@cf/meta/llama-3.1-8b-instruct',
    );

    expect($result['content'])->toBe('Halo dari Workers AI');

    Http::assertSent(fn ($request): bool => str_ends_with($request->url(), '/accounts/acc-123/ai/v1/chat/completions')
        && $request['model'] === '@cf/meta/llama-3.1-8b-instruct'
        && $request->hasHeader('Authorization', 'Bearer cf-token-123456'));
});

it('streams workers ai chat with the stream flag and without stream options', function () {
    Http::fake([
        'api.cloudflare.com/client/v4/accounts/acc-123/ai/v1/chat/completions' => Http::response(
            "data: {\"choices\":[{\"delta\":{\"content\":\"Halo\"},\"finish_reason\":null}]}\n\n"
            ."data: {\"choices\":[{\"delta\":{\"content\":\" dunia\"},\"finish_reason\":\"stop\"}]}\n\n"
            ."data: [DONE]\n\n",
            200,
            ['Content-Type' => 'text/event-stream'],
        ),
    ]);

    $chunks = iterator_to_array((new CloudflareWorkersAiClient(cloudflareCredentials()))->streamChat(
        [['role' => 'user', 'content' => 'Halo']],
        '@cf/meta/llama-3.1-8b-instruct',
    ));

    expect(implode('', array_map(fn ($chunk): string => $chunk->delta, $chunks)))->toBe('Halo dunia')
        ->and($chunks[1]->finishReason)->toBe('stop');

    Http::assertSent(fn ($request): bool => str_ends_with($request->url(), '/accounts/acc-123/ai/v1/chat/completions')
        && $request['model'] === '@cf/meta/llama-3.1-8b-instruct'
        && $request['stream'] === true
        && ! array_key_exists('stream_options', $request->data())
        && $request->hasHeader('Accept', 'text/event-stream'));
});

it('shows the provider detail when workers ai returns 400', function () {
    Http::fake([
        'api.cloudflare.com/*' => Http::response([
            'success' => false,
            'errors' => [['code' => 7000, 'message' => 'No such model or task']],
            'result' => null,
        ], 400),
    ]);

    expect(fn () => (new CloudflareWorkersAiClient(cloudflareCredentials()))->chat(
        [['role' => 'user', 'content' => 'Halo']],
        'model-salah',
    ))->toThrow(AiException::class, 'No such model or task');
});

it('falls back to the raw body when the error is not json', function () {
    Http::fake([
        'api.cloudflare.com/*' => Http::response('upstream connect error', 400),
    ]);

    expect(fn () => (new CloudflareWorkersAiClient(cloudflareCredentials()))->chat(
        [['role' => 'user', 'content' => 'Halo']],
        '@cf/meta/llama-3.1-8b-instruct',
    ))->toThrow(AiException::class, 'upstream connect error');
});

it('reports an invalid cloudflare key instead of fallback models', function () {
    Http::fake([
        'api.cloudflare.com/*' => Http::response([
            'success' => false,
            'errors' => [['code' => 10000, 'message' => 'Authentication error']],
        ], 401),
    ]);

    expect(fn () => (new CloudflareWorkersAiClient(cloudflareCredentials()))->listModels())
        ->toThrow(AiException::class, 'Kunci API ditolak');
});

it('normalises a native cloudflare base url to the openai compatible path', function () {
    Http::fake([
        'api.cloudflare.com/*' => Http::response(['choices' => [['message' => ['content' => 'ok']]]]),
    ]);

    $client = new CloudflareWorkersAiClient(cloudflareCredentials('https://api.cloudflare.com/client/v4/accounts/acc-123/ai'));

    expect($client->chat([['role' => 'user', 'content' => 'Halo']], '@cf/meta/llama-3.1-8b-instruct')['content'])->toBe('ok');

    Http::assertSent(fn ($request): bool => str_ends_with($request->url(), '/accounts/acc-123/ai/v1/chat/completions'));
});

it('explains a cloudflare base url without an account id', function () {
    Http::preventStrayRequests();

    expect(fn () => (new CloudflareWorkersAiClient(cloudflareCredentials('https://api.cloudflare.com/client/v4/ai/v1')))->listModels())
        ->toThrow(AiException::class, 'YOUR_ACCOUNT_ID');
});

it('lists cloudflare models in the merged model catalog', function () {
    $user = User::factory()->create();

    AiProvider::create([
        'user_id' => $user->id,
        'name' => 'Cloudflare',
        'preset' => 'cloudflare',
        'base_url' => 'https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1',
        'api_key' => 'cf-token-123456',
        'is_default' => true,
        'enabled' => true,
    ]);

    Http::fake([
        'api.cloudflare.com/client/v4/accounts/acc-123/ai/models/search*' => Http::response([
            'result' => [['name' => '@cf/meta/llama-3.1-8b-instruct', 'task' => ['name' => 'Text Generation']]],
            'success' => true,
        ]),
    ]);

    $catalog = app(AiManager::class)->catalog($user);

    expect(array_column($catalog, 'id'))->toBe(['@cf/meta/llama-3.1-8b-instruct'])
        ->and($catalog[0]['provider'])->toBe('Cloudflare');
});

it('sends flux 2 image prompts as multipart form data', function () {
    Http::fake([
        'api.cloudflare.com/client/v4/accounts/acc-123/ai/run/@cf/black-forest-labs/flux-2-dev' => Http::response([
            'result' => ['image' => base64_encode('flux2-image')],
            'success' => true,
        ]),
    ]);

    $images = (new CloudflareWorkersAiClient(cloudflareCredentials()))->generateImage('Kucing oranye', [
        'model' => '@cf/black-forest-labs/flux-2-dev',
    ]);

    expect($images)->toHaveCount(1)
        ->and(base64_decode($images[0]))->toBe('flux2-image');

    Http::assertSent(function ($request): bool {
        $contentType = $request->header('Content-Type')[0] ?? '';

        return str_contains($request->url(), '/ai/run/@cf/black-forest-labs/flux-2-dev')
            && str_starts_with($contentType, 'multipart/form-data');
    });
});

it('retries with multipart when a cloudflare image model asks for it', function () {
    $attempts = 0;

    Http::fake(function ($request) use (&$attempts) {
        $attempts++;

        if ($attempts === 1) {
            return Http::response([
                'success' => false,
                'errors' => [['message' => "AiError: Bad input: required properties at '/' are 'multipart'"]],
            ], 400);
        }

        return Http::response([
            'result' => ['image' => base64_encode('retry-image')],
            'success' => true,
        ]);
    });

    $images = (new CloudflareWorkersAiClient(cloudflareCredentials()))->generateImage('Kucing oranye', [
        'model' => '@cf/leonardo/phoenix-1.0',
    ]);

    expect($attempts)->toBe(2)
        ->and(base64_decode($images[0]))->toBe('retry-image');

    Http::assertSent(function ($request): bool {
        $contentType = $request->header('Content-Type')[0] ?? '';

        return str_contains($request->url(), '/ai/run/@cf/leonardo/phoenix-1.0')
            && str_starts_with($contentType, 'multipart/form-data');
    });
});

it('sends image generation from the manager through the cloudflare handler', function () {
    $user = User::factory()->create();

    $provider = AiProvider::create([
        'user_id' => $user->id,
        'name' => 'Cloudflare uji',
        'preset' => 'cloudflare',
        'base_url' => 'https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1',
        'api_key' => 'cf-token-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);

    Http::fake([
        'api.cloudflare.com/client/v4/accounts/acc-123/ai/run/*' => Http::response([
            'result' => ['image' => base64_encode('flux-image')],
            'success' => true,
        ]),
    ]);

    $client = app(AiManager::class)->clientForProvider($user, $provider->id);

    expect($client)->toBeInstanceOf(CloudflareWorkersAiClient::class);

    $images = $client->generateImage('Kucing oranye', [
        'model' => '@cf/black-forest-labs/flux-1-schnell',
    ]);

    expect($images)->toHaveCount(1)
        ->and(base64_decode($images[0]))->toBe('flux-image');

    Http::assertSent(fn ($request): bool => str_contains($request->url(), '/accounts/acc-123/ai/run/@cf/black-forest-labs/flux-1-schnell')
        && $request['prompt'] === 'Kucing oranye');

    Http::assertNotSent(fn ($request): bool => str_contains($request->url(), '/images/generations'));
});

it('renders cloudflare image models through the native run endpoint', function () {
    Http::fake([
        'api.cloudflare.com/client/v4/accounts/acc-123/ai/run/*' => Http::response([
            'result' => ['image' => base64_encode('flux-image')],
            'success' => true,
        ]),
    ]);

    $images = (new CloudflareWorkersAiClient(cloudflareCredentials()))->generateImage('Kucing oranye', [
        'model' => '@cf/black-forest-labs/flux-1-schnell',
    ]);

    expect($images)->toHaveCount(1)
        ->and(base64_decode($images[0]))->toBe('flux-image');

    Http::assertSent(fn ($request): bool => str_contains($request->url(), '/accounts/acc-123/ai/run/@cf/black-forest-labs/flux-1-schnell')
        && $request['prompt'] === 'Kucing oranye');
});

it('tests a cloudflare connection from the provider settings form', function () {
    Http::fake([
        'api.cloudflare.com/client/v4/accounts/acc-123/ai/models/search*' => Http::response([
            'result' => [['name' => '@cf/meta/llama-3.1-8b-instruct', 'task' => ['name' => 'Text Generation']]],
            'success' => true,
        ]),
    ]);

    $this->actingAs(User::factory()->create(['email_verified_at' => now()]))
        ->postJson('/settings/provider-test', [
            'preset' => 'cloudflare',
            'base_url' => 'https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1',
            'api_key' => 'cf-token-123456',
        ])
        ->assertOk()
        ->assertJsonPath('count', 1);
});

it('normalises pasted cloudflare endpoint urls to the ai v1 root', function () {
    expect(CloudflareWorkersAiClient::normalizeBaseUrl('https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1/chat/completions'))
        ->toBe('https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1')
        ->and(CloudflareWorkersAiClient::normalizeBaseUrl('https://api.cloudflare.com/client/v4/accounts/acc-123/ai/run'))
        ->toBe('https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1')
        ->and(CloudflareWorkersAiClient::normalizeBaseUrl('https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1/models'))
        ->toBe('https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1');
});

it('refuses to call cloudflare with the placeholder account id', function () {
    Http::preventStrayRequests();

    expect(fn () => (new CloudflareWorkersAiClient(cloudflareCredentials('https://api.cloudflare.com/client/v4/accounts/YOUR_ACCOUNT_ID/ai/v1')))->chat(
        [['role' => 'user', 'content' => 'Halo']],
        '@cf/meta/llama-3.1-8b-instruct',
    ))->toThrow(AiException::class, 'YOUR_ACCOUNT_ID');
});

it('adds a base url hint when cloudflare says the route is unknown', function () {
    Http::fake([
        'api.cloudflare.com/*' => Http::response([
            'success' => false,
            'errors' => [['code' => 7003, 'message' => 'No route for that URI']],
        ], 400),
    ]);

    expect(fn () => (new CloudflareWorkersAiClient(cloudflareCredentials()))->chat(
        [['role' => 'user', 'content' => 'Halo']],
        '@cf/meta/llama-3.1-8b-instruct',
    ))->toThrow(AiException::class, 'Periksa base URL Cloudflare');
});

it('stores a normalised cloudflare base url', function () {
    $this->actingAs(User::factory()->create(['email_verified_at' => now()]))
        ->postJson('/settings/provider', [
            'name' => 'Cloudflare',
            'preset' => 'cloudflare',
            'base_url' => 'https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1/chat/completions',
            'api_key' => 'cf-token-123456',
        ])
        ->assertOk();

    expect(AiProvider::query()->sole()->base_url)->toBe('https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1');
});

it('rejects the placeholder cloudflare account id on save', function () {
    $this->actingAs(User::factory()->create(['email_verified_at' => now()]))
        ->postJson('/settings/provider', [
            'name' => 'Cloudflare',
            'preset' => 'cloudflare',
            'base_url' => 'https://api.cloudflare.com/client/v4/accounts/YOUR_ACCOUNT_ID/ai/v1',
            'api_key' => 'cf-token-123456',
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors('base_url');
});

it('detects cloudflare from the base url on a custom provider', function () {
    expect(AiProvider::effectivePreset('custom', 'https://api.cloudflare.com/client/v4/accounts/acc-123/ai/v1'))->toBe('cloudflare')
        ->and(AiProvider::defaultBaseUrl('cloudflare'))->toContain('/accounts/YOUR_ACCOUNT_ID/ai/v1');
});
