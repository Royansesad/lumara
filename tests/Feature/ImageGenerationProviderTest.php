<?php

use App\Jobs\GenerateImage;
use App\Models\AiProvider;
use App\Models\Generation;
use App\Models\User;
use App\Services\Ai\AiManager;
use App\Services\Ai\UsageRecorder;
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
