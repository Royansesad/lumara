<?php

use App\Jobs\GenerateImage;
use App\Models\AiProvider;
use App\Models\AiRequest;
use App\Models\Generation;
use App\Models\User;
use App\Services\Ai\AiManager;
use App\Services\Ai\Dto\ProviderCredentials;
use App\Services\Ai\OpenAiCompatibleClient;
use App\Services\Ai\UsageRecorder;
use Illuminate\Queue\MaxAttemptsExceededException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Cache::flush();
    Storage::fake('public');
});

/**
 * @param  array<string, mixed>  $attributes
 */
function imageJobFixture(array $attributes = []): Generation
{
    $user = User::factory()->create(['email_verified_at' => now()]);

    AiProvider::create([
        'user_id' => $user->id,
        'name' => 'OpenAI uji',
        'preset' => 'openai',
        'base_url' => AiProvider::defaultBaseUrl('openai'),
        'api_key' => 'sk-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);

    return Generation::create(array_merge([
        'user_id' => $user->id,
        'prompt' => 'Potret arsitektur tropis',
        'style' => 'Sinematik',
        'aspect_ratio' => '1:1',
        'kind' => 'text-to-image',
        'count' => 1,
        'model_slug' => 'gpt-image-1',
        'status' => 'queued',
    ], $attributes));
}

it('renders sketches through the provider image edit endpoint', function () {
    Storage::disk('public')->put('sketches/sketsa.png', base64_decode(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    ));

    Http::fake([
        'api.openai.com/v1/images/edits' => Http::response(['data' => [['b64_json' => base64_encode('render-pertama')]]]),
    ]);

    $generation = imageJobFixture([
        'kind' => 'sketch-to-image',
        'source_path' => 'sketches/sketsa.png',
    ]);

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    Http::assertSent(fn ($request): bool => str_ends_with($request->url(), '/images/edits'));

    $generation->refresh();

    expect($generation->status)->toBe('completed')
        ->and($generation->latency_ms)->not->toBeNull()
        ->and($generation->paths)->toHaveCount(1);
});

it('renders images one by one when the provider rejects multiple results', function () {
    $calls = 0;

    Http::fake([
        'api.openai.com/v1/images/generations' => function () use (&$calls) {
            $calls++;

            return $calls === 1
                ? Http::response(['error' => ['message' => 'No provider for google/gemini-2.5-flash-image supports the requested parameter(s): n "4". Provider rejections: Google: n: must be exactly 1']], 400)
                : Http::response(['data' => [['b64_json' => base64_encode('satu-gambar')]]]);
        },
    ]);

    $generation = imageJobFixture(['count' => 4]);

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    $generation->refresh();

    expect($generation->status)->toBe('completed')
        ->and($generation->paths)->toHaveCount(4)
        ->and($calls)->toBe(5);
});

it('uses the configured portrait size for the 4:5 ratio', function () {
    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response(['data' => [['b64_json' => base64_encode('render-kedua')]]]),
    ]);

    $generation = imageJobFixture(['aspect_ratio' => '4:5']);

    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    Http::assertSent(fn ($request): bool => str_ends_with($request->url(), '/images/generations'));

    expect($generation->fresh()->status)->toBe('completed');
});

/**
 * Arahkan satu-satunya provider uji ke gateway lain.
 */
function pointProviderTo(string $preset, string $baseUrl): void
{
    AiProvider::query()->update(['preset' => $preset, 'base_url' => $baseUrl]);
}

function runImageJob(Generation $generation): Generation
{
    (new GenerateImage($generation->id))->handle(app(AiManager::class), app(UsageRecorder::class));

    return $generation->refresh();
}

/**
 * @return array<string, mixed>
 */
function geminiImageResponse(string $bytes = 'gambar-gemini'): array
{
    return ['candidates' => [['content' => ['parts' => [['inlineData' => ['mimeType' => 'image/png', 'data' => base64_encode($bytes)]]]]]]];
}

it('stores provider images delivered as data URLs', function () {
    $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');

    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response(['data' => [['b64_json' => 'data:image/png;base64,'.base64_encode($png)]]]),
    ]);

    $generation = runImageJob(imageJobFixture());

    expect($generation->status)->toBe('completed')
        ->and($generation->paths)->toHaveCount(1)
        ->and($generation->paths[0])->toEndWith('.png');

    Storage::disk('public')->assertExists($generation->paths[0]);
    expect(Storage::disk('public')->get($generation->paths[0]))->toBe($png);
});

it('fails with a clear message instead of saving an empty file for invalid image data', function () {
    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response(['data' => [['b64_json' => '%%% bukan base64 %%%']]]),
    ]);

    $generation = runImageJob(imageJobFixture());

    expect($generation->status)->toBe('failed')
        ->and($generation->error)->toContain('tidak valid')
        ->and($generation->paths)->toBeNull()
        ->and(Storage::disk('public')->allFiles('generations'))->toBe([]);
});

it('records failed renders so they show up in the admin request log', function () {
    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response(['error' => ['message' => 'Your request was rejected by the safety system']], 400),
    ]);

    $generation = runImageJob(imageJobFixture());

    expect($generation->status)->toBe('failed')
        ->and($generation->error)->toContain('safety system');

    $request = AiRequest::query()->where('kind', 'image')->sole();

    expect($request->status)->toBe('failed')
        ->and($request->error)->toContain('safety system');
});

it('keeps a finished generation completed even if usage logging breaks', function () {
    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response(['data' => [['b64_json' => base64_encode('render-aman')]]]),
    ]);

    $usage = Mockery::mock(UsageRecorder::class);
    $usage->shouldReceive('record')->andThrow(new RuntimeException('tabel ai_requests rusak'));

    $generation = imageJobFixture();

    (new GenerateImage($generation->id))->handle(app(AiManager::class), $usage);

    expect($generation->fresh()->status)->toBe('completed');
});

it('uses sizes DALL-E 3 accepts and renders one image per request', function () {
    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response(['data' => [['b64_json' => base64_encode('satu')]]]),
    ]);

    $generation = runImageJob(imageJobFixture(['model_slug' => 'dall-e-3', 'aspect_ratio' => '16:9', 'count' => 2]));

    Http::assertSentCount(2);
    Http::assertSent(fn ($request): bool => $request->data()['size'] === '1792x1024' && $request->data()['n'] === 1);

    expect($generation->status)->toBe('completed')
        ->and($generation->paths)->toHaveCount(2);
});

it('requests Gemini images one at a time and strips the models/ prefix', function () {
    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::response(geminiImageResponse()),
    ]);

    $generation = imageJobFixture(['count' => 2, 'model_slug' => 'models/gemini-2.5-flash-image', 'aspect_ratio' => '16:9']);
    pointProviderTo('custom', 'https://generativelanguage.googleapis.com/v1beta/openai');

    $generation = runImageJob($generation);

    Http::assertSentCount(2);
    Http::assertSent(fn ($request): bool => $request->url() === 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent'
        && ! isset($request->data()['generationConfig']['candidateCount'])
        && $request->data()['generationConfig']['imageConfig']['aspectRatio'] === '16:9');

    expect($generation->status)->toBe('completed')
        ->and($generation->paths)->toHaveCount(2);
});

it('explains why Gemini returned no image', function () {
    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::response(['candidates' => [[
            'finishReason' => 'IMAGE_SAFETY',
            'content' => ['parts' => [['text' => 'Maaf, saya tidak bisa membuat gambar itu.']]],
        ]]]),
    ]);

    $generation = imageJobFixture(['model_slug' => 'gemini-2.5-flash-image']);
    pointProviderTo('custom', 'https://generativelanguage.googleapis.com/v1beta/openai');

    $generation = runImageJob($generation);

    expect($generation->status)->toBe('failed')
        ->and($generation->error)->toContain('IMAGE_SAFETY')
        ->and($generation->error)->toContain('Maaf');
});

it('sends OpenRouter image requests to the unified images endpoint', function () {
    Http::fake([
        'openrouter.ai/api/v1/images' => Http::response(['data' => [['b64_json' => base64_encode('gambar-openrouter')]]]),
    ]);

    $generation = imageJobFixture(['model_slug' => 'google/gemini-2.5-flash-image', 'aspect_ratio' => '16:9']);
    pointProviderTo('openrouter', AiProvider::defaultBaseUrl('openrouter'));

    $generation = runImageJob($generation);

    Http::assertSent(fn ($request): bool => $request->url() === 'https://openrouter.ai/api/v1/images'
        && $request->data()['aspect_ratio'] === '16:9'
        && ! isset($request->data()['size']));

    expect($generation->status)->toBe('completed');
});

it('sends sketches to OpenRouter as input references', function () {
    Storage::disk('public')->put('sketches/sketsa.png', base64_decode(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    ));

    Http::fake([
        'openrouter.ai/api/v1/images' => Http::response(['data' => [['b64_json' => base64_encode('render-sketsa')]]]),
    ]);

    $generation = imageJobFixture(['kind' => 'sketch-to-image', 'source_path' => 'sketches/sketsa.png']);
    pointProviderTo('openrouter', AiProvider::defaultBaseUrl('openrouter'));

    $generation = runImageJob($generation);

    Http::assertSent(fn ($request): bool => str_starts_with((string) ($request->data()['input_references'][0] ?? ''), 'data:image/png;base64,'));

    expect($generation->status)->toBe('completed');
});

it('falls back to the OpenAI-compatible route when the gateway has no /images endpoint', function () {
    Http::fake([
        'openrouter.ai/api/v1/images' => Http::response(['error' => ['message' => 'Not Found']], 404),
        'openrouter.ai/api/v1/images/generations' => Http::response(['data' => [['b64_json' => base64_encode('rute-lama')]]]),
    ]);

    $generation = imageJobFixture(['model_slug' => 'google/gemini-2.5-flash-image']);
    pointProviderTo('openrouter', AiProvider::defaultBaseUrl('openrouter'));

    $generation = runImageJob($generation);

    expect($generation->status)->toBe('completed');
    Http::assertSent(fn ($request): bool => str_ends_with($request->url(), '/images/generations'));
});

it('surfaces the upstream reason OpenRouter hides in error.metadata.raw', function () {
    Http::fake([
        'openrouter.ai/api/v1/images' => Http::response(['error' => [
            'message' => 'Provider returned error',
            'metadata' => ['raw' => 'upstream: blocked by safety filter', 'provider_name' => 'Google'],
        ]], 400),
    ]);

    $generation = imageJobFixture(['model_slug' => 'google/gemini-2.5-flash-image']);
    pointProviderTo('openrouter', AiProvider::defaultBaseUrl('openrouter'));

    $generation = runImageJob($generation);

    expect($generation->status)->toBe('failed')
        ->and($generation->error)->toContain('blocked by safety filter');
});

it('does not crash on provider errors whose message is not a string', function () {
    Http::fake([
        'api.openai.com/v1/images/generations' => Http::response(['error' => ['message' => ['detail' => 'format tak terduga']]], 400),
    ]);

    $generation = runImageJob(imageJobFixture());

    expect($generation->status)->toBe('failed')
        ->and($generation->error)->toContain('format tak terduga')
        ->and($generation->error)->not->toContain('must be of type');
});

it('marks a stuck generation as failed when the worker gives up on the job', function () {
    $generation = imageJobFixture(['status' => 'processing']);

    (new GenerateImage($generation->id))->failed(new MaxAttemptsExceededException('GenerateImage has been attempted too many times.'));

    expect($generation->fresh()->status)->toBe('failed')
        ->and($generation->fresh()->error)->toContain('batas waktu');
});

it('does not overwrite a completed generation when the failed hook fires late', function () {
    $generation = imageJobFixture(['status' => 'completed', 'paths' => ['generations/a.png']]);

    (new GenerateImage($generation->id))->failed(new MaxAttemptsExceededException('terlambat'));

    expect($generation->fresh()->status)->toBe('completed');
});

it('waits longer for a job to be retried than the longest image render can take', function () {
    expect(config('queue.connections.database.retry_after'))->toBeGreaterThan((new GenerateImage(1))->timeout);
});

it('serves generated images from a host-relative URL', function () {
    $generation = imageJobFixture(['status' => 'completed', 'paths' => ['generations/a.png', 'https://cdn.example.com/b.png']]);

    expect($generation->imageUrls())->toBe(['/storage/generations/a.png', 'https://cdn.example.com/b.png']);

    $this->actingAs($generation->user)
        ->getJson(route('studio.status', $generation))
        ->assertOk()
        ->assertJsonPath('images.0', '/storage/generations/a.png');
});

it('offers a non-Gemini provider image model fallback when the provider returns no models', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);

    AiProvider::create([
        'user_id' => $user->id,
        'name' => 'OpenRouter uji',
        'preset' => 'openrouter',
        'base_url' => AiProvider::defaultBaseUrl('openrouter'),
        'api_key' => 'sk-or-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);

    Http::fake([
        'openrouter.ai/api/v1/models' => Http::response(['data' => []]),
    ]);

    $models = $this->actingAs($user)
        ->get(route('studio.text'))
        ->assertOk()
        ->viewData('page')['props']['models'];

    expect(array_column($models, 'id'))->toContain('google/gemini-2.5-flash-image')
        ->and(array_column($models, 'id'))->toContain('openai/gpt-image-1')
        ->and($models[0]['kind'])->toBe('image');
});

it('prefers image models reported by a non-Gemini provider over fallbacks, not LLM models', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);

    AiProvider::create([
        'user_id' => $user->id,
        'name' => 'OpenRouter uji',
        'preset' => 'openrouter',
        'base_url' => AiProvider::defaultBaseUrl('openrouter'),
        'api_key' => 'sk-or-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);

    Http::fake([
        'openrouter.ai/api/v1/models' => Http::response(['data' => [
            ['id' => 'openai/gpt-4o', 'name' => 'OpenAI: GPT-4o'],
            ['id' => 'acme/painter-x', 'name' => 'Painter X', 'architecture' => ['output_modalities' => ['image']]],
        ]]),
    ]);

    $models = $this->actingAs($user)
        ->get(route('studio.text'))
        ->assertOk()
        ->viewData('page')['props']['models'];

    expect($models)->toHaveCount(1)
        ->and($models[0]['id'])->toBe('acme/painter-x')
        ->and($models[0]['kind'])->toBe('image')
        ->and(array_column($models, 'id'))->not->toContain('openai/gpt-4o');
});

it('classifies models as images from the provider output modalities', function () {
    Http::fake([
        'openrouter.ai/api/v1/models' => Http::response(['data' => [
            ['id' => 'acme/painter-x', 'name' => 'Painter X', 'architecture' => ['output_modalities' => ['image', 'text']]],
            ['id' => 'acme/talker', 'name' => 'Talker', 'architecture' => ['output_modalities' => ['text']]],
        ]]),
    ]);

    $client = new OpenAiCompatibleClient(new ProviderCredentials(null, 'OpenRouter uji', 'openrouter', 'https://openrouter.ai/api/v1', 'sk-or-uji'));

    $kinds = collect($client->listModels())->mapWithKeys(fn ($model): array => [$model->id => $model->kind]);

    expect($kinds['acme/painter-x'])->toBe('image')
        ->and($kinds['acme/talker'])->toBe('chat');
});
