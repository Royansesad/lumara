<?php

use App\Models\User;

it('updates a single preference without resetting the others', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);
    $user->preference()->create(['theme' => 'dark', 'accent' => 'violet']);

    $this->actingAs($user)
        ->patchJson(route('preferences.update'), ['accent' => 'emerald'])
        ->assertOk()
        ->assertJsonPath('preferences.accent', 'emerald')
        ->assertJsonPath('preferences.theme', 'dark');
});

it('rejects an unknown accent colour', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);

    $this->actingAs($user)
        ->patchJson(route('preferences.update'), ['accent' => 'magenta'])
        ->assertStatus(422);
});

it('stores the AI reasoning and accessibility preferences', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);

    $this->actingAs($user)
        ->patchJson(route('preferences.update'), [
            'answer_style' => 'kode',
            'temperature' => 0.3,
            'show_usage' => false,
            'include_references' => false,
            'format_output' => false,
            'high_contrast' => true,
            'quick_launcher' => false,
        ])
        ->assertOk()
        ->assertJsonPath('preferences.answer_style', 'kode')
        ->assertJsonPath('preferences.temperature', 0.3)
        ->assertJsonPath('preferences.show_usage', false)
        ->assertJsonPath('preferences.high_contrast', true)
        ->assertJsonPath('preferences.quick_launcher', false);

    $preference = $user->preference()->first();

    expect($preference->answer_style)->toBe('kode')
        ->and($preference->include_references)->toBeFalse()
        ->and($preference->format_output)->toBeFalse();
});

it('rejects a temperature outside the 0 to 1 scale', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);

    $this->actingAs($user)
        ->patchJson(route('preferences.update'), ['temperature' => 1.5])
        ->assertStatus(422);
});
