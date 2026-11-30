<?php

use App\Models\Conversation;
use App\Models\User;

function makeConversation(User $user, string $title = 'Sesi uji'): Conversation
{
    return Conversation::query()->create([
        'user_id' => $user->id,
        'title' => $title,
        'mode' => 'menulis',
        'status' => 'selesai',
    ]);
}

test('history export streams the authenticated member conversations', function () {
    $user = User::factory()->create();
    $conversation = makeConversation($user, 'Ekspor saya');
    $conversation->messages()->create(['role' => 'user', 'content' => 'Halo Lumara']);

    makeConversation(User::factory()->create(), 'Milik orang lain');

    $response = $this->actingAs($user)->get('/riwayat/ekspor');

    $response->assertOk();
    $response->assertHeader('content-type', 'application/json');

    $payload = json_decode($response->streamedContent(), true);

    expect($payload['conversations'])->toHaveCount(1)
        ->and($payload['conversations'][0]['uuid'])->toBe($conversation->uuid)
        ->and($payload['conversations'][0]['messages'][0]['content'])->toBe('Halo Lumara');
});

test('selected history entries can be deleted in bulk', function () {
    $user = User::factory()->create();
    $first = makeConversation($user, 'Sesi pertama');
    $second = makeConversation($user, 'Sesi kedua');
    $other = makeConversation(User::factory()->create(), 'Sesi orang lain');

    $this->actingAs($user)
        ->deleteJson('/riwayat', ['uuids' => [$first->uuid]])
        ->assertOk()
        ->assertJson(['deleted' => 1]);

    expect(Conversation::query()->whereKey($first->id)->exists())->toBeFalse()
        ->and(Conversation::query()->whereKey($second->id)->exists())->toBeTrue()
        ->and(Conversation::query()->whereKey($other->id)->exists())->toBeTrue();
});

test('history older than a cutoff date can be deleted', function () {
    $user = User::factory()->create();

    $old = makeConversation($user, 'Sesi lama');
    $old->forceFill(['created_at' => now()->subDays(45)])->save();

    $recent = makeConversation($user, 'Sesi baru');

    $this->actingAs($user)
        ->deleteJson('/riwayat', ['before' => now()->subDays(30)->toIso8601String()])
        ->assertOk()
        ->assertJson(['deleted' => 1]);

    expect(Conversation::query()->whereKey($old->id)->exists())->toBeFalse()
        ->and(Conversation::query()->whereKey($recent->id)->exists())->toBeTrue();
});

test('history deletion requires a selection or cutoff date', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->deleteJson('/riwayat', [])
        ->assertStatus(422);
});
