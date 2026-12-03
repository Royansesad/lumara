<?php

use App\Models\Generation;
use App\Models\User;
use Illuminate\Support\Facades\Storage;

function maintenanceGeneration(array $attributes = []): Generation
{
    return Generation::create(array_merge([
        'user_id' => User::factory()->create()->id,
        'prompt' => 'Kota tropis saat senja',
        'aspect_ratio' => '16:9',
        'kind' => 'text-to-image',
        'count' => 1,
        'model_slug' => 'gpt-image-1',
        'status' => 'queued',
    ], $attributes));
}

it('marks stale generations as failed when the scheduled command runs', function () {
    $generation = maintenanceGeneration();

    Generation::query()->whereKey($generation->id)->update(['updated_at' => now()->subMinutes(11)]);

    $this->artisan('generations:reap-stale')->assertExitCode(0);

    expect($generation->fresh()->status)->toBe('failed');
});

it('prunes old finished generations together with their files', function () {
    Storage::fake('public');
    Storage::disk('public')->put('generations/lama-0.png', 'isi');

    $generation = maintenanceGeneration([
        'status' => 'completed',
        'paths' => ['generations/lama-0.png'],
    ]);

    Generation::query()->whereKey($generation->id)->update(['created_at' => now()->subDays(40)]);

    $this->artisan('generations:prune', ['--days' => 30])->assertExitCode(0);

    expect(Generation::query()->find($generation->id))->toBeNull();
    Storage::disk('public')->assertMissing('generations/lama-0.png');
});

it('keeps recent and favorite generations when pruning', function () {
    Storage::fake('public');

    $favorite = maintenanceGeneration(['status' => 'completed', 'is_favorite' => true]);
    $recent = maintenanceGeneration(['status' => 'completed']);

    Generation::query()->whereKey($favorite->id)->update(['created_at' => now()->subDays(40)]);

    $this->artisan('generations:prune')->assertExitCode(0);

    expect(Generation::query()->find($favorite->id))->not->toBeNull()
        ->and(Generation::query()->find($recent->id))->not->toBeNull();
});
