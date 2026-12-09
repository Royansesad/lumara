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

test('the image model is detected from a non-Gemini provider', function () {
    $user = User::factory()->create();
    providerFor($user, 'openrouter');

    Http::fake([
        'openrouter.ai/api/v1/models' => Http::response(['data' => [
            ['id' => 'openai/gpt-4o', 'name' => 'OpenAI: GPT-4o'],
            ['id' => 'acme/painter-x', 'name' => 'Painter X', 'architecture' => ['output_modalities' => ['image', 'text']]],
        ]]),
    ]);

    expect(app(AiManager::class)->imageModel($user))->toBe('acme/painter-x');
});

test('a non-Gemini provider falls back to its own image models when /models has none', function () {
    $user = User::factory()->create();
    providerFor($user, 'openrouter');

    Http::fake([
        'openrouter.ai/api/v1/models' => Http::response(['data' => [
            ['id' => 'openai/gpt-4o', 'name' => 'OpenAI: GPT-4o'],
        ]]),
    ]);

    expect(app(AiManager::class)->imageModel($user))->toBe('google/gemini-2.5-flash-image');
});

test('a custom provider is not forced onto gpt-image-1 when no image model is reported', function () {
    $user = User::factory()->create();
    $user->aiProviders()->create([
        'name' => 'Provider custom',
        'preset' => 'custom',
        'base_url' => 'https://gateway.example.com/v1',
        'api_key' => 'sk-uji-123456',
        'enabled' => true,
    ]);

    Http::fake([
        'gateway.example.com/v1/models' => Http::response(['data' => []]),
    ]);

    expect(app(AiManager::class)->imageModel($user))->toBe('');
});

test('a custom provider with a reported image model uses it', function () {
    $user = User::factory()->create();
    $user->aiProviders()->create([
        'name' => 'Provider custom',
        'preset' => 'custom',
        'base_url' => 'https://gateway.example.com/v1',
        'api_key' => 'sk-uji-123456',
        'enabled' => true,
    ]);

    Http::fake([
        'gateway.example.com/v1/models' => Http::response(['data' => [
            ['id' => 'acme/text-to-image-v2', 'name' => 'Acme Text to Image'],
        ]]),
    ]);

    expect(app(AiManager::class)->imageModel($user))->toBe('acme/text-to-image-v2');
});

test('catalog merges models from every connected provider', function () {
    $user = User::factory()->create();

    $user->aiProviders()->create([
        'name' => 'Gemini utama',
        'preset' => 'gemini',
        'base_url' => 'https://generativelanguage.googleapis.com/v1beta/openai',
        'api_key' => 'AIza-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);

    $openRouter = $user->aiProviders()->create([
        'name' => 'OpenRouter',
        'preset' => 'openrouter',
        'base_url' => 'https://openrouter.ai/api/v1',
        'api_key' => 'sk-or-uji-123456',
        'enabled' => true,
    ]);

    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::response(['data' => [
            ['id' => 'models/gemini-2.5-flash'],
        ]]),
        'openrouter.ai/api/v1/models' => Http::response(['data' => [
            ['id' => 'anthropic/claude-sonnet-4', 'name' => 'Anthropic: Claude Sonnet 4'],
        ]]),
    ]);

    $catalog = app(AiManager::class)->catalog($user);

    expect(array_column($catalog, 'id'))->toBe(['gemini-2.5-flash', 'anthropic/claude-sonnet-4'])
        ->and($catalog[1]['provider'])->toBe('OpenRouter')
        ->and($catalog[1]['provider_id'])->toBe($openRouter->id);
});

test('credentials follow the provider that owns the selected model', function () {
    $user = User::factory()->create();

    $user->aiProviders()->create([
        'name' => 'Gemini utama',
        'preset' => 'gemini',
        'base_url' => 'https://generativelanguage.googleapis.com/v1beta/openai',
        'api_key' => 'AIza-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);

    $openRouter = $user->aiProviders()->create([
        'name' => 'OpenRouter',
        'preset' => 'openrouter',
        'base_url' => 'https://openrouter.ai/api/v1',
        'api_key' => 'sk-or-uji-123456',
        'enabled' => true,
    ]);

    Http::fake([
        'generativelanguage.googleapis.com/*' => Http::response(['data' => [
            ['id' => 'models/gemini-2.5-flash'],
        ]]),
        'openrouter.ai/api/v1/models' => Http::response(['data' => [
            ['id' => 'anthropic/claude-sonnet-4', 'name' => 'Anthropic: Claude Sonnet 4'],
        ]]),
    ]);

    $ai = app(AiManager::class);

    expect($ai->credentialsForModel($user, 'anthropic/claude-sonnet-4')->providerId)->toBe($openRouter->id)
        ->and($ai->credentialsForModel($user, 'gemini-2.5-flash')->effectivePreset())->toBe('gemini');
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
