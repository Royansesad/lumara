<?php

use App\Models\AiProvider;
use App\Models\User;

test('a member can store a provider without sending a base url', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson('/settings/provider', [
            'name' => 'OpenAI',
            'preset' => 'openai',
            'api_key' => 'sk-test',
            'is_default' => true,
        ])
        ->assertOk()
        ->assertJsonPath('provider.name', 'OpenAI');

    $provider = $user->aiProviders()->sole();

    expect($provider->base_url)->toBe(AiProvider::defaultBaseUrl('openai'))
        ->and($provider->is_default)->toBeTrue()
        ->and($provider->api_key)->toBe('sk-test');
});

test('storing a new default provider clears the previous default', function () {
    $user = User::factory()->create();

    $existing = $user->aiProviders()->create([
        'name' => 'Lama',
        'preset' => 'openai',
        'base_url' => AiProvider::defaultBaseUrl('openai'),
        'api_key' => 'sk-lama',
        'is_default' => true,
        'enabled' => true,
    ]);

    $this->actingAs($user)
        ->postJson('/settings/provider', [
            'name' => 'Baru',
            'preset' => 'openrouter',
            'base_url' => 'https://openrouter.ai/api/v1',
            'api_key' => 'sk-baru',
            'is_default' => true,
        ])
        ->assertOk();

    expect($existing->fresh()->is_default)->toBeFalse()
        ->and($user->aiProviders()->where('is_default', true)->count())->toBe(1);
});

test('a member cannot modify another member provider', function () {
    $owner = User::factory()->create();
    $other = User::factory()->create();

    $provider = $owner->aiProviders()->create([
        'name' => 'Milik orang lain',
        'preset' => 'openai',
        'base_url' => AiProvider::defaultBaseUrl('openai'),
        'api_key' => 'sk-owner',
        'is_default' => true,
        'enabled' => true,
    ]);

    $this->actingAs($other)
        ->patchJson("/settings/provider/{$provider->id}", ['is_default' => true])
        ->assertForbidden();

    $this->actingAs($other)
        ->deleteJson("/settings/provider/{$provider->id}")
        ->assertForbidden();

    expect($provider->fresh())->not->toBeNull();
});
