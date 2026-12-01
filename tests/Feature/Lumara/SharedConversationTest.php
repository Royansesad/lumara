<?php

use App\Models\Conversation;
use App\Models\User;

function sharedConversation(User $user): Conversation
{
    $conversation = Conversation::create([
        'user_id' => $user->id,
        'title' => 'Rencana Q3',
        'mode' => 'menulis',
        'status' => 'selesai',
    ]);

    $conversation->messages()->create(['role' => 'user', 'content' => 'Halo']);
    $conversation->messages()->create(['role' => 'assistant', 'content' => 'Hai!']);

    return $conversation;
}

it('shares a conversation as a read-only link and revokes it', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);
    $conversation = sharedConversation($user);

    $token = $this->actingAs($user)
        ->postJson(route('chat.share', $conversation))
        ->assertOk()
        ->json('token');

    $this->get(route('chat.shared', $token))
        ->assertOk()
        ->assertSee('Rencana Q3')
        ->assertSee('Hai!');

    $this->actingAs($user)
        ->deleteJson(route('chat.unshare', $conversation))
        ->assertOk();

    $this->get(route('chat.shared', $token))->assertNotFound();
});

it('returns not found for an unknown share token', function () {
    $this->get(route('chat.shared', 'token-tidak-ada'))->assertNotFound();
});
