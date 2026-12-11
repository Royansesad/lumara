<?php

use App\Models\User;
use Illuminate\Support\Str;

function fakeNotification(User $user, string $title): void
{
    $user->notifications()->create([
        'id' => (string) Str::uuid(),
        'type' => 'App\\Notifications\\ModerationDecision',
        'data' => ['title' => $title, 'body' => 'Isi notifikasi'],
    ]);
}

it('marks every unread notification as read', function () {
    $user = User::factory()->create();

    fakeNotification($user, 'Pertama');
    fakeNotification($user, 'Kedua');

    expect($user->unreadNotifications()->count())->toBe(2);

    $this->actingAs($user)
        ->postJson(route('notifications.read'))
        ->assertOk()
        ->assertJsonPath('read', 2);

    expect($user->fresh()->unreadNotifications()->count())->toBe(0);
});

it('does not mark notifications of another user as read', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();

    fakeNotification($other, 'Milik orang lain');

    $this->actingAs($user)
        ->postJson(route('notifications.read'))
        ->assertOk()
        ->assertJsonPath('read', 0);

    expect($other->fresh()->unreadNotifications()->count())->toBe(1);
});
