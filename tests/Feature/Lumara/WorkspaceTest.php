<?php

use App\Models\Conversation;
use App\Models\User;

test('provider api keys are encrypted at rest and masked in output', function () {
    $user = User::factory()->create();

    $provider = $user->aiProviders()->create([
        'name' => 'OpenAI pribadi',
        'preset' => 'openai',
        'base_url' => 'https://api.openai.com/v1',
        'api_key' => 'sk-test-1234567890',
        'enabled' => true,
    ]);

    $raw = DB::table('ai_providers')->where('id', $provider->id)->value('api_key');

    expect($raw)->not->toBe('sk-test-1234567890')
        ->and($provider->fresh()->api_key)->toBe('sk-test-1234567890')
        ->and($provider->maskedKey())->toContain('7890')
        ->and($provider->maskedKey())->not->toContain('sk-test');
});

test('a conversation can only be opened by its owner', function () {
    $owner = User::factory()->create();
    $intruder = User::factory()->create();

    $conversation = Conversation::query()->create([
        'user_id' => $owner->id,
        'title' => 'Rencana konten',
        'mode' => 'menulis',
        'status' => 'selesai',
    ]);

    $this->actingAs($owner)->get("/chat/{$conversation->uuid}")->assertOk();
    $this->actingAs($intruder)->get("/chat/{$conversation->uuid}")->assertForbidden();
});

test('chat stream returns a clear error when no provider is configured', function () {
    config(['services.openai.key' => null]);

    $user = User::factory()->create();

    $conversation = Conversation::query()->create([
        'user_id' => $user->id,
        'title' => 'Tanpa provider',
        'mode' => 'menulis',
        'status' => 'selesai',
    ]);

    $response = $this->actingAs($user)->postJson("/chat/{$conversation->uuid}/stream", ['message' => 'Halo']);

    $response->assertStatus(422);
    expect($response->json('message'))->toBeString();
});

test('starting a conversation stores the first prompt', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->postJson('/chat', [
        'prompt' => 'Buat outline artikel tentang fokus.',
        'mode' => 'menulis',
    ]);

    $response->assertOk();

    $conversation = Conversation::query()->firstOrFail();

    expect($conversation->user_id)->toBe($user->id)
        ->and($conversation->messages()->count())->toBe(1)
        ->and($conversation->messages()->first()->role)->toBe('user');
});

test('only administrators can reach the admin area', function () {
    $member = User::factory()->create();
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($member)->get('/admin')->assertForbidden();
    $this->actingAs($admin)->get('/admin')->assertOk();
});
