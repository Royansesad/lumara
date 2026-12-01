<?php

use App\Models\User;
use App\Models\UserPreference;

it('falls back to the saved account theme when no appearance cookie exists', function () {
    $user = User::factory()->create();
    UserPreference::create(['user_id' => $user->id, 'theme' => 'dark']);

    $this->actingAs($user)
        ->get(route('appearance.edit'))
        ->assertOk()
        ->assertSee('class="dark"', false)
        ->assertSee('<meta name="appearance" content="dark">', false);
});

it('prefers the appearance cookie over the saved account theme', function () {
    $user = User::factory()->create();
    UserPreference::create(['user_id' => $user->id, 'theme' => 'dark']);

    $this->actingAs($user)
        ->withUnencryptedCookie('appearance', 'light')
        ->get(route('appearance.edit'))
        ->assertOk()
        ->assertDontSee('class="dark"', false)
        ->assertSee('<meta name="appearance" content="light">', false);
});
