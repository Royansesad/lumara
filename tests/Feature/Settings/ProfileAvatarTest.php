<?php

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('a member can upload a profile photo', function () {
    Storage::fake('public');

    $user = User::factory()->create();

    $this->actingAs($user)
        ->post('/settings/profile/avatar', [
            'avatar' => UploadedFile::fake()->image('avatar.jpg', 200, 200),
        ])
        ->assertRedirect();

    $path = $user->fresh()->avatar_path;

    expect($path)->not->toBeNull();
    Storage::disk('public')->assertExists($path);
});

test('uploading a new photo replaces the previous file', function () {
    Storage::fake('public');

    $user = User::factory()->create();

    $this->actingAs($user)->post('/settings/profile/avatar', [
        'avatar' => UploadedFile::fake()->image('first.jpg'),
    ]);

    $first = $user->fresh()->avatar_path;

    $this->actingAs($user)->post('/settings/profile/avatar', [
        'avatar' => UploadedFile::fake()->image('second.jpg'),
    ]);

    $second = $user->fresh()->avatar_path;

    expect($second)->not->toBe($first);
    Storage::disk('public')->assertMissing($first);
});

test('a member can remove their profile photo', function () {
    Storage::fake('public');

    $user = User::factory()->create();

    $this->actingAs($user)->post('/settings/profile/avatar', [
        'avatar' => UploadedFile::fake()->image('avatar.png'),
    ]);

    $path = $user->fresh()->avatar_path;

    $this->actingAs($user)
        ->delete('/settings/profile/avatar')
        ->assertRedirect();

    expect($user->fresh()->avatar_path)->toBeNull();
    Storage::disk('public')->assertMissing($path);
});

test('profile photo uploads must be a valid image', function () {
    Storage::fake('public');

    $user = User::factory()->create();

    $this->actingAs($user)
        ->post('/settings/profile/avatar', [
            'avatar' => UploadedFile::fake()->create('document.pdf', 100, 'application/pdf'),
        ])
        ->assertSessionHasErrors('avatar');

    expect($user->fresh()->avatar_path)->toBeNull();
});
