<?php

use App\Models\Generation;
use App\Models\User;
use App\Services\Ai\GenerationWatchdog;

function staleGeneration(User $user, array $attributes = []): Generation
{
    return Generation::create(array_merge([
        'user_id' => $user->id,
        'prompt' => 'Kota tropis saat senja',
        'aspect_ratio' => '16:9',
        'kind' => 'text-to-image',
        'count' => 1,
        'model_slug' => 'gpt-image-1',
        'status' => 'queued',
    ], $attributes));
}

it('fails a generation that waits too long in the queue', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);
    $generation = staleGeneration($user);

    $this->travel(GenerationWatchdog::TIMEOUT_MINUTES + 1)->minutes();

    $this->actingAs($user)
        ->getJson(route('studio.status', $generation))
        ->assertOk()
        ->assertJsonPath('status', 'failed')
        ->assertJsonPath('error', GenerationWatchdog::TIMEOUT_MESSAGE);

    expect($generation->refresh()->status)->toBe('failed');
});

it('fails a generation stuck in processing', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);
    $generation = staleGeneration($user, ['status' => 'processing']);

    $this->travel(GenerationWatchdog::TIMEOUT_MINUTES + 1)->minutes();

    $this->actingAs($user)
        ->getJson(route('studio.status', $generation))
        ->assertOk()
        ->assertJsonPath('status', 'failed');
});

it('keeps a generation that is still within the queue window', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);
    $generation = staleGeneration($user);

    $this->travel(GenerationWatchdog::TIMEOUT_MINUTES - 1)->minutes();

    $this->actingAs($user)
        ->getJson(route('studio.status', $generation))
        ->assertOk()
        ->assertJsonPath('status', 'queued');

    expect($generation->refresh()->status)->toBe('queued');
});

it('marks stale generations as failed when the studio page is opened', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);
    $generation = staleGeneration($user);

    $this->travel(GenerationWatchdog::TIMEOUT_MINUTES + 1)->minutes();

    $this->actingAs($user)
        ->get(route('studio.text'))
        ->assertOk();

    expect($generation->refresh()->status)->toBe('failed')
        ->and($generation->error)->toBe(GenerationWatchdog::TIMEOUT_MESSAGE);
});
