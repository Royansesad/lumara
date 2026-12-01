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

it('lists the image models on both studio pages', function () {
    $user = imageStudioUser();

    $this->actingAs($user)
        ->get(route('studio.text'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('studio/image-studio')
            ->where('defaultModel', 'gpt-image-1')
            ->has('models', 1)
            ->where('models.0.id', 'gpt-image-1'));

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

it('shows an empty model list when the provider exposes no image models', function () {
    $user = imageStudioAccount();

    Http::fake([
        'api.openai.com/v1/models' => Http::response(['data' => [['id' => 'gpt-4o']]]),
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
