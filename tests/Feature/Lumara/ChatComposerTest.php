<?php

use App\Models\Conversation;
use App\Models\Project;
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

test('a conversation cannot be attached to another user project', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();

    $foreignProject = $other->projects()->create([
        'name' => 'Proyek orang lain',
        'status' => 'active',
    ]);

    $this->actingAs($user)
        ->postJson('/chat', ['prompt' => 'Halo', 'project_id' => $foreignProject->id])
        ->assertUnprocessable();

    expect($user->conversations()->count())->toBe(0);

    $conversation = Conversation::create([
        'user_id' => $user->id,
        'title' => 'Percakapan uji',
        'mode' => 'menulis',
        'status' => 'draft',
    ]);

    $this->actingAs($user)
        ->patchJson("/chat/{$conversation->uuid}", ['project_id' => $foreignProject->id])
        ->assertUnprocessable();

    expect($conversation->fresh()->project_id)->toBeNull();
});

it('keeps the conversation in the project it belongs to', function () {
    $user = User::factory()->create();

    $project = Project::query()->create([
        'user_id' => $user->id,
        'name' => 'Proyek sendiri',
        'status' => 'active',
    ]);

    $this->actingAs($user)
        ->postJson('/chat', ['prompt' => 'Halo', 'project_id' => $project->id])
        ->assertOk();

    expect($user->conversations()->latest('id')->first()?->project_id)->toBe($project->id);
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
