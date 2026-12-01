<?php

use App\Models\AiModel;
use App\Models\User;
use App\Services\Ai\AiManager;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    Cache::flush();
});

function providerFor(User $user, string $preset = 'openai'): void
{
    $user->aiProviders()->create([
        'name' => 'Provider uji',
        'preset' => $preset,
        'base_url' => $preset === 'openrouter' ? 'https://openrouter.ai/api/v1' : 'https://api.openai.com/v1',
        'api_key' => 'sk-uji-123456',
        'enabled' => true,
    ]);
}

test('catalog lists the models exposed by the provider', function () {
    $user = User::factory()->create();
    providerFor($user);

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [
            ['id' => 'gpt-4o', 'name' => 'GPT-4o'],
            ['id' => 'gpt-image-1'],
            ['id' => 'text-embedding-3-small'],
        ]]),
    ]);

    $catalog = app(AiManager::class)->catalog($user);

    expect(array_column($catalog, 'id'))->toBe(['gpt-4o', 'gpt-image-1', 'text-embedding-3-small'])
        ->and($catalog[0]['label'])->toBe('GPT-4o')
        ->and($catalog[1]['kind'])->toBe('image')
        ->and($catalog[2]['kind'])->toBe('embedding');
});

test('catalog falls back to seeded models when the provider cannot be reached', function () {
    $user = User::factory()->create();
    providerFor($user);

    AiModel::query()->create([
        'provider_preset' => 'openai',
        'slug' => 'gpt-4o-mini',
        'label' => 'Model cadangan',
        'kind' => 'chat',
        'input_cost_per_1k' => 1.5,
        'output_cost_per_1k' => 6,
        'is_active' => true,
        'sort' => 1,
    ]);

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['error' => ['message' => 'Unauthorized']], 401),
    ]);

    $catalog = app(AiManager::class)->catalog($user);

    expect(array_column($catalog, 'id'))->toBe(['gpt-4o-mini']);
});

test('the default model comes from the detected provider models', function () {
    $user = User::factory()->create();
    providerFor($user);

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [
            ['id' => 'gpt-4o-mini'],
            ['id' => 'gpt-4o'],
            ['id' => 'gpt-image-1'],
        ]]),
    ]);

    expect(app(AiManager::class)->defaultModel($user))->toBe('gpt-4o-mini');
});

test('the image model is detected from the provider catalog', function () {
    $user = User::factory()->create();
    providerFor($user);

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [
            ['id' => 'gpt-4o-mini'],
            ['id' => 'gpt-image-1'],
        ]]),
    ]);

    expect(app(AiManager::class)->imageModel($user))->toBe('gpt-image-1');
});

test('openrouter models are listed with their provider names', function () {
    $user = User::factory()->create();
    providerFor($user, 'openrouter');

    Http::fake([
        'openrouter.ai/api/v1/models' => Http::response(['data' => [
            ['id' => 'openai/gpt-4o', 'name' => 'OpenAI: GPT-4o', 'context_length' => 128000],
            ['id' => 'anthropic/claude-sonnet-4', 'name' => 'Anthropic: Claude Sonnet 4'],
        ]]),
    ]);

    $catalog = app(AiManager::class)->catalog($user);

    expect($catalog)->toHaveCount(2)
        ->and($catalog[1]['id'])->toBe('openai/gpt-4o')
        ->and($catalog[1]['label'])->toBe('OpenAI: GPT-4o')
        ->and($catalog[1]['context'])->toBe(128000)
        ->and($catalog[0]['label'])->toBe('Anthropic: Claude Sonnet 4')
        ->and($catalog[0]['context'])->toBeNull();
});
