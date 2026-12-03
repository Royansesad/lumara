<?php

use App\Models\AiProvider;
use App\Models\Generation;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Cache::flush();
    Queue::fake();
});

function imageStudioAccount(): User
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

    return $user;
}

function imageStudioUser(): User
{
    $user = imageStudioAccount();

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [
            ['id' => 'gpt-4o'],
            ['id' => 'gpt-image-1'],
        ]]),
    ]);

    return $user;
}

it('lists all image models on both studio pages, not LLM models', function () {
    $user = imageStudioUser();

    $this->actingAs($user)
        ->get(route('studio.text'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('studio/image-studio')
            ->where('defaultModel', 'gpt-image-1')
            ->has('models', 1)
            ->where('models.0.id', 'gpt-image-1')
            ->where('models.0.kind', 'image'));

    $this->actingAs($user)
        ->get(route('studio.sketch'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('models', 1)
            ->where('models.0.id', 'gpt-image-1'));
});

it('stores the selected image model', function () {
    $user = imageStudioUser();

    $this->actingAs($user)
        ->postJson(route('studio.store'), [
            'prompt' => 'Potret arsitektur tropis',
            'kind' => 'text-to-image',
            'style' => 'Sinematik',
            'aspect_ratio' => '1:1',
            'count' => 1,
            'model' => 'gpt-image-1',
        ])
        ->assertOk();

    expect(Generation::query()->first()->model_slug)->toBe('gpt-image-1');
});

it('shows per-preset fallback image models when the provider returns no models', function () {
    $user = imageStudioAccount();

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => []]),
    ]);
    Cache::flush();

    $this->actingAs($user)
        ->get(route('studio.text'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('models.0.id', 'gpt-image-1')
            ->where('models.0.kind', 'image')
            ->where('defaultModel', 'gpt-image-1'));
});

it('shows an empty model list for a custom provider with no image model', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);

    AiProvider::create([
        'user_id' => $user->id,
        'name' => 'Custom uji',
        'preset' => 'custom',
        'base_url' => 'https://gateway.example.com/v1',
        'api_key' => 'sk-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);

    Http::fake([
        'gateway.example.com/v1/models' => Http::response(['data' => [['id' => 'gpt-4o']]]),
    ]);
    Cache::flush();

    $this->actingAs($user)
        ->get(route('studio.text'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('models', [])
            ->where('defaultModel', ''));
});

it('requires a sketch for the sketch-to-image mode', function () {
    $user = imageStudioUser();

    $this->actingAs($user)
        ->postJson(route('studio.store'), [
            'prompt' => 'Render arsitektur tropis',
            'kind' => 'sketch-to-image',
            'model' => 'gpt-image-1',
        ])
        ->assertStatus(422)
        ->assertJsonPath('message', 'Unggah sketsa terlebih dahulu untuk mode Sketsa ke Gambar.');
});

it('lists saved connected providers without exposing keys', function () {
    $user = imageStudioAccount();

    $user->aiProviders()->create([
        'name' => 'OpenRouter simpan',
        'preset' => 'openrouter',
        'base_url' => AiProvider::defaultBaseUrl('openrouter'),
        'api_key' => 'sk-or-rahasia-123456',
        'enabled' => true,
    ]);

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [['id' => 'gpt-image-1']]]),
        'openrouter.ai/api/v1/models' => Http::response(['data' => []]),
    ]);

    $this->actingAs($user)
        ->get(route('studio.text'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->has('providers', 2)
            ->where('providers.1.name', 'OpenRouter simpan')
            ->where('providers.1.preset', 'openrouter')
            ->missing('providers.1.api_key')
            ->missing('providers.1.masked_key'));
});

it('stores a custom model id against a chosen saved provider', function () {
    $user = imageStudioAccount();

    $openRouter = $user->aiProviders()->create([
        'name' => 'OpenRouter simpan',
        'preset' => 'openrouter',
        'base_url' => AiProvider::defaultBaseUrl('openrouter'),
        'api_key' => 'sk-or-rahasia-123456',
        'enabled' => true,
    ]);

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [['id' => 'gpt-image-1']]]),
        'openrouter.ai/api/v1/models' => Http::response(['data' => []]),
    ]);

    $this->actingAs($user)
        ->postJson(route('studio.store'), [
            'prompt' => 'Potret arsitektur tropis',
            'kind' => 'text-to-image',
            'model' => 'acme/painter-custom',
            'provider_id' => $openRouter->id,
        ])
        ->assertOk();

    $generation = Generation::query()->first();

    expect($generation->model_slug)->toBe('acme/painter-custom')
        ->and($generation->ai_provider_id)->toBe($openRouter->id);
});

it('rejects a custom model provider that is not saved for the user', function () {
    $user = imageStudioAccount();
    $other = imageStudioAccount();

    $otherProvider = AiProvider::query()->where('user_id', $other->id)->first();

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [['id' => 'gpt-image-1']]]),
    ]);

    $this->actingAs($user)
        ->postJson(route('studio.store'), [
            'prompt' => 'Potret arsitektur tropis',
            'kind' => 'text-to-image',
            'model' => 'acme/painter-custom',
            'provider_id' => $otherProvider->id,
        ])
        ->assertStatus(422);

    expect(Generation::query()->count())->toBe(0);
});

it('stores a custom model id that is not in the provider list', function () {
    $user = imageStudioUser();

    $this->actingAs($user)
        ->postJson(route('studio.store'), [
            'prompt' => 'Potret arsitektur tropis',
            'kind' => 'text-to-image',
            'model' => 'model-tidak-ada',
        ])
        ->assertOk();

    expect(Generation::query()->first()->model_slug)->toBe('model-tidak-ada');
});
