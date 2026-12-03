<?php

use App\Models\Generation;
use App\Models\User;
use App\Services\QueueHealth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

function adminDashboardUser(): User
{
    return User::factory()->create(['role' => 'admin']);
}

function queueWorkerItem(iterable $readiness): array
{
    return collect($readiness)->firstWhere('label', 'Queue worker');
}

function queueJob(int $availableAt): void
{
    DB::table('jobs')->insert([
        'queue' => 'default',
        'payload' => '{}',
        'attempts' => 0,
        'reserved_at' => null,
        'available_at' => $availableAt,
        'created_at' => $availableAt,
    ]);
}

beforeEach(function () {
    config(['queue.default' => 'database']);
});

it('flags the queue worker as down when jobs sit unprocessed', function () {
    queueJob(now()->subMinutes(QueueHealth::STALE_MINUTES + 1)->getTimestamp());

    $this->actingAs(adminDashboardUser())
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/dashboard')
            ->where('readiness', function (iterable $readiness): bool {
                $item = queueWorkerItem($readiness);

                return $item['ready'] === false
                    && str_contains($item['detail'], 'worker antrean tidak berjalan');
            }));
});

it('reports the queue worker as ready while jobs are still within the window', function () {
    queueJob(now()->getTimestamp());

    $this->actingAs(adminDashboardUser())
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('readiness', fn (iterable $readiness): bool => queueWorkerItem($readiness)['ready'] === true));
});

it('warns when generations wait too long', function () {
    $admin = adminDashboardUser();
    $generation = Generation::create([
        'user_id' => $admin->id,
        'prompt' => 'Kota tropis saat senja',
        'aspect_ratio' => '16:9',
        'kind' => 'text-to-image',
        'count' => 1,
        'model_slug' => 'gpt-image-1',
        'status' => 'queued',
    ]);

    Generation::query()->whereKey($generation->id)->update(['updated_at' => now()->subMinutes(6)]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('alerts', fn (iterable $alerts): bool => collect($alerts)->contains('title', 'Generasi menunggu terlalu lama')));
});

it('warns when failed jobs wait for review', function () {
    DB::table('failed_jobs')->insert([
        'uuid' => (string) Str::uuid(),
        'connection' => 'database',
        'queue' => 'default',
        'payload' => '{}',
        'exception' => 'boom',
        'failed_at' => now(),
    ]);

    $this->actingAs(adminDashboardUser())
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('alerts', fn (iterable $alerts): bool => collect($alerts)->contains('title', 'Ada job gagal di antrean')));
});

it('reports an empty queue as ready', function () {
    $this->actingAs(adminDashboardUser())
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('readiness', function (iterable $readiness): bool {
                $item = queueWorkerItem($readiness);

                return $item['ready'] === true
                    && str_contains($item['detail'], 'antrean kosong');
            }));
});
