<?php

use App\Models\AutomationRule;
use App\Models\User;

function adminUser(): User
{
    return User::factory()->create(['role' => 'admin']);
}

test('administrators can deploy a new automation rule', function () {
    $this->actingAs(adminUser())
        ->postJson('/admin/otomasi', [
            'name' => 'Bersihkan cache malam',
            'action' => 'cache-clear',
            'schedule' => 'Setiap hari 23:00',
        ])
        ->assertOk()
        ->assertJsonPath('rule.name', 'Bersihkan cache malam');

    $rule = AutomationRule::query()->sole();

    expect($rule->status)->toBe(AutomationRule::STATUS_ACTIVE)
        ->and($rule->runs)->toBe(0);
});

test('automation rules reject actions outside the whitelist', function () {
    $this->actingAs(adminUser())
        ->postJson('/admin/otomasi', [
            'name' => 'Hapus database',
            'action' => 'rm -rf',
            'schedule' => 'Mingguan',
        ])
        ->assertStatus(422);
});

test('automation rules can be paused and resumed', function () {
    $rule = AutomationRule::query()->create([
        'name' => 'Restart worker',
        'action' => 'queue-restart',
        'schedule' => 'Setiap hari 03:00',
        'status' => AutomationRule::STATUS_ACTIVE,
    ]);

    $this->actingAs(adminUser())
        ->patchJson("/admin/otomasi/{$rule->id}", ['status' => 'dijeda'])
        ->assertOk();

    expect($rule->fresh()->status)->toBe('dijeda');
});

test('running a rule executes the maintenance command and records the run', function () {
    $rule = AutomationRule::query()->create([
        'name' => 'Bersihkan cache',
        'action' => 'cache-clear',
        'schedule' => 'Setiap 6 jam',
        'status' => AutomationRule::STATUS_ACTIVE,
    ]);

    $this->actingAs(adminUser())
        ->postJson("/admin/otomasi/{$rule->id}/jalankan")
        ->assertOk()
        ->assertJsonPath('runs', 1);

    $rule->refresh();

    expect($rule->runs)->toBe(1)
        ->and($rule->last_run_at)->not->toBeNull();
});

test('simulating a rule does not change its counters', function () {
    $rule = AutomationRule::query()->create([
        'name' => 'Prune batch',
        'action' => 'prune-batches',
        'schedule' => 'Tanggal 1',
        'status' => AutomationRule::STATUS_ACTIVE,
    ]);

    $this->actingAs(adminUser())
        ->postJson('/admin/otomasi/uji', ['action' => 'prune-batches'])
        ->assertOk()
        ->assertJsonPath('ok', true);

    expect($rule->fresh()->runs)->toBe(0);
});

test('non administrators cannot manage automation rules', function () {
    $rule = AutomationRule::query()->create([
        'name' => 'Bersihkan cache',
        'action' => 'cache-clear',
        'schedule' => 'Setiap 6 jam',
        'status' => AutomationRule::STATUS_ACTIVE,
    ]);

    $member = User::factory()->create();

    $this->actingAs($member)->get('/admin/otomasi')->assertForbidden();
    $this->actingAs($member)->postJson("/admin/otomasi/{$rule->id}/jalankan")->assertForbidden();
});
