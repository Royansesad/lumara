<?php

use App\Jobs\GenerateImage;
use App\Models\AiProvider;
use App\Models\Generation;
use App\Models\User;
use App\Services\Ai\AiManager;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\OpenAiCompatibleClient;
use App\Services\Ai\UsageRecorder;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Cache::flush();
    Storage::fake('public');
});

function geminiGeneration(AiProvider $provider, array $attributes = []): Generation
{
    return Generation::create(array_merge([
        'user_id' => $provider->user_id,
        'prompt' => 'Kota tropis saat senja',
        'style' => 'Sinematik',
        'aspect_ratio' => '16:9',
        'kind' => 'text-to-image',
        'count' => 1,
        'model_slug' => 'gemini-2.5-flash-image',
        'status' => 'queued',
    ], $attributes));
}

function geminiProviderFor(User $user): AiProvider
{
    return AiProvider::create([
        'user_id' => $user->id,
        'name' => 'Gemini uji',
        'preset' => 'gemini',
        'base_url' => AiProvider::defaultBaseUrl('gemini'),
        'api_key' => 'AIza-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);
}

it('defaults the gemini preset to the openai compatible base url', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson('/settings/provider', [
            'name' => 'Google Gemini',
            'preset' => 'gemini',
            'api_key' => 'AIza-uji-123456',
        ])
        ->assertOk();

    expect($user->aiProviders()->sole()->base_url)
        ->toBe('https://generativelanguage.googleapis.com/v1beta/openai');
});

it('generates gemini images on the native v1beta generateContent endpoint', function () {
    Http::fake([
        'generativelanguage.googleapis.com/v1beta/models/*' => Http::response([
            'candidates' => [[
                'content' => ['parts' => [['inlineData' => ['data' => base64_encode('render-gemini')]]]],
            ]],
        ]),
    ]);

    $provider = geminiProviderFor(User::factory()->create(['email_verified_at' => now()]));
    $generation = geminiGeneration($provider);

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    Http::assertSent(fn ($request): bool => str_contains($request->url(), '/v1beta/models/gemini-2.5-flash-image:generateContent')
        && $request->hasHeader('x-goog-api-key', 'AIza-uji-123456')
        && $request['generationConfig']['imageConfig']['aspectRatio'] === '16:9'
        && ! isset($request['extra_body']));

    $generation->refresh();

    expect($generation->status)->toBe('completed')
        ->and($generation->paths)->toHaveCount(1);
});

it('edits gemini sketches on the native v1beta generateContent endpoint', function () {
    Storage::disk('public')->put('sketches/gemini.png', base64_decode(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    ));

    Http::fake([
        'generativelanguage.googleapis.com/v1beta/models/*' => Http::response([
            'candidates' => [[
                'content' => ['parts' => [['inlineData' => ['data' => base64_encode('render-sketsa-gemini')]]]],
            ]],
        ]),
    ]);

    $provider = geminiProviderFor(User::factory()->create(['email_verified_at' => now()]));
    $generation = geminiGeneration($provider, [
        'kind' => 'sketch-to-image',
        'source_path' => 'sketches/gemini.png',
    ]);

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    Http::assertSent(fn ($request): bool => str_contains($request->url(), '/v1beta/models/gemini-2.5-flash-image:generateContent')
        && $request->hasHeader('x-goog-api-key', 'AIza-uji-123456')
        && $request['generationConfig']['imageConfig']['aspectRatio'] === '16:9');

    $generation->refresh();

    expect($generation->status)->toBe('completed')
        ->and($generation->paths)->toHaveCount(1);
});

it('routes nano banana image models to the native endpoint without a models prefix', function () {
    Http::fake([
        'generativelanguage.googleapis.com/v1beta/models/*' => Http::response([
            'candidates' => [[
                'content' => ['parts' => [['inlineData' => ['data' => base64_encode('render-nano-banana')]]]],
            ]],
        ]),
    ]);

    $provider = geminiProviderFor(User::factory()->create(['email_verified_at' => now()]));
    $generation = geminiGeneration($provider, ['model_slug' => 'models/nano-banana-pro-preview']);

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    Http::assertSent(fn ($request): bool => str_contains($request->url(), '/v1beta/models/nano-banana-pro-preview:generateContent')
        && ! str_contains($request->url(), 'models/models'));

    expect($generation->fresh()->status)->toBe('completed');
});

it('renders imagen models on the native predict endpoint with supported parameters', function () {
    Http::fake([
        'generativelanguage.googleapis.com/v1beta/models/*' => Http::response([
            'predictions' => [['bytesBase64Encoded' => base64_encode('render-imagen')]],
        ]),
    ]);

    $provider = geminiProviderFor(User::factory()->create(['email_verified_at' => now()]));
    $generation = geminiGeneration($provider, [
        'model_slug' => 'imagen-4.0-generate-001',
        'aspect_ratio' => '4:5',
    ]);

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    Http::assertSent(fn ($request): bool => str_contains($request->url(), '/v1beta/models/imagen-4.0-generate-001:predict')
        && ! str_contains($request->url(), 'generateContent')
        && str_contains($request['instances'][0]['prompt'], 'Kota tropis saat senja')
        && $request['parameters']['aspectRatio'] === '3:4'
        && $request['parameters']['sampleCount'] === 1);

    expect($generation->fresh()->status)->toBe('completed');
});

it('rejects sketch edits with imagen models with a clear message', function () {
    Storage::disk('public')->put('sketches/imagen.png', base64_decode(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    ));

    Http::preventStrayRequests();

    $provider = geminiProviderFor(User::factory()->create(['email_verified_at' => now()]));
    $generation = geminiGeneration($provider, [
        'model_slug' => 'imagen-4.0-generate-001',
        'kind' => 'sketch-to-image',
        'source_path' => 'sketches/imagen.png',
    ]);

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    $generation->refresh();

    expect($generation->status)->toBe('failed')
        ->and($generation->error)->toContain('Imagen');
});

it('retries a transient connection failure before failing with a clear reason', function () {
    $attempts = 0;

    Http::fake(function () use (&$attempts): never {
        $attempts++;

        throw new ConnectionException('cURL error 28: Operation timed out after 20001 milliseconds');
    });

    $provider = geminiProviderFor(User::factory()->create(['email_verified_at' => now()]));
    $generation = geminiGeneration($provider);

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    $generation->refresh();

    expect($attempts)->toBe(3)
        ->and($generation->status)->toBe('failed')
        ->and($generation->error)->toContain('waktu koneksi habis')
        ->and($generation->error)->toContain('generativelanguage.googleapis.com');
});

it('explains zero image quota and does not retry', function () {
    $attempts = 0;

    Http::fake(function () use (&$attempts) {
        $attempts++;

        return Http::response([
            'error' => [
                'code' => 429,
                'message' => 'You exceeded your current quota, please check your plan and billing details. '
                    .'Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, '
                    .'limit: 0, model: gemini-2.5-flash-preview-image. Please retry in 5h19m46.322352742s.',
                'status' => 'RESOURCE_EXHAUSTED',
            ],
        ], 429);
    });

    $provider = geminiProviderFor(User::factory()->create(['email_verified_at' => now()]));
    $generation = geminiGeneration($provider);

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    $generation->refresh();

    expect($attempts)->toBe(1)
        ->and($generation->status)->toBe('failed')
        ->and($generation->error)->toContain('limit 0')
        ->and($generation->error)->toContain('billing')
        ->and($generation->error)->toContain('5 jam 19 menit');
});

it('keeps the gemini image model selector populated when no image models are reported', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);
    geminiProviderFor($user);

    Http::fake([
        'generativelanguage.googleapis.com/v1beta/openai/models' => Http::response([
            'data' => [['id' => 'gemini-2.5-flash']],
        ]),
    ]);

    $this->actingAs($user)
        ->get(route('studio.text'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('studio/image-studio')
            ->has('models', 3)
            ->where('defaultModel', 'gemini-2.5-flash-image')
            ->where('models.0.id', 'gemini-2.5-flash-image'));
});

it('normalises gemini model ids returned with a models prefix', function () {
    Http::fake([
        'generativelanguage.googleapis.com/v1beta/openai/models' => Http::response([
            'data' => [
                ['id' => 'models/gemini-2.5-flash-image'],
                ['id' => 'models/gemini-2.5-flash'],
            ],
        ]),
    ]);

    $models = (new OpenAiCompatibleClient(new ProviderCredentials(
        providerId: null,
        name: 'Gemini uji',
        preset: 'gemini',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        apiKey: 'AIza-uji-123456',
    )))->listModels();

    expect(array_map(fn ($model): string => $model->id, $models))
        ->toBe(['gemini-2.5-flash', 'gemini-2.5-flash-image'])
        ->and($models[1]->kind)->toBe('image')
        ->and($models[0]->kind)->toBe('chat');
});
