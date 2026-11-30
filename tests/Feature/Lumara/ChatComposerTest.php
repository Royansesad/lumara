<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('dashboard and chat index expose the model catalog for the composer', function (string $path, string $component) {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get($path)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component($component)
            ->has('catalog')
            ->where('defaultModel', 'gpt-4o-mini')
        );
})->with([
    ['/dashboard', 'dashboard'],
    ['/chat', 'chat/index'],
]);

test('a new conversation keeps the model picked in the composer', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson('/chat', ['prompt' => 'Tulis ringkasan rapat', 'mode' => 'pemrograman', 'model' => 'gpt-4o'])
        ->assertOk();

    expect($user->conversations()->latest('id')->first()?->model_slug)->toBe('gpt-4o');
});

test('a prompt carrying attached file content is accepted', function () {
    $user = User::factory()->create();

    $prompt = "Ringkas berkas berikut:\n\nLampiran: catatan.txt\n```\n".str_repeat('baris catatan. ', 900)."\n```";

    expect(mb_strlen($prompt))->toBeGreaterThan(8000);

    $this->actingAs($user)
        ->postJson('/chat', ['prompt' => $prompt, 'mode' => 'menulis'])
        ->assertOk();

    expect($user->conversations()->latest('id')->first()?->title)->not->toBe('Percakapan baru');
});
