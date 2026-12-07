<?php

use App\Models\AiRequest;
use App\Models\ApiToken;
use App\Models\Plan;
use App\Models\RolePermission;
use App\Models\SupportTicket;
use App\Models\User;
use App\Models\WorkspaceSetting;

beforeEach(function (): void {
    $this->admin = User::factory()->create(['role' => 'admin']);
    $this->plan = Plan::query()->create([
        'slug' => 'pro',
        'name' => 'Pro',
        'price_monthly' => 199000,
        'token_limit' => 400000,
        'sort' => 1,
    ]);
});

it('creates users, applies bulk changes and blocks deactivated accounts', function (): void {
    $this->actingAs($this->admin)
        ->postJson('/admin/pengguna', [
            'name' => 'Nadia Putri',
            'email' => 'nadia@example.com',
            'role' => 'user',
            'plan_id' => $this->plan->id,
        ])
        ->assertOk()
        ->assertJsonPath('user.email', 'nadia@example.com');

    $user = User::query()->where('email', 'nadia@example.com')->sole();

    expect($user->is_active)->toBeTrue()
        ->and($user->subscription?->plan_id)->toBe($this->plan->id);

    $this->actingAs($this->admin)
        ->patchJson('/admin/pengguna/bulk', [
            'ids' => [$user->id],
            'action' => 'tag',
            'tag' => 'Tim Kreatif',
        ])
        ->assertOk()
        ->assertJsonPath('updated', 1);

    expect($user->fresh()->workspace_tag)->toBe('Tim Kreatif');

    $this->actingAs($this->admin)
        ->patchJson("/admin/pengguna/{$user->id}", ['is_active' => false])
        ->assertOk();

    expect($user->fresh()->is_active)->toBeFalse();

    $this->actingAs($user->fresh())->get('/admin')->assertRedirect('/login');
});

it('persists moderation decisions', function (): void {
    $request = AiRequest::query()->create([
        'user_id' => $this->admin->id,
        'model_slug' => 'assistant-v2.6',
        'kind' => 'chat',
        'status' => 'error',
        'error' => 'Konten sensitif terdeteksi',
    ]);

    $this->actingAs($this->admin)
        ->postJson("/admin/moderasi/{$request->id}", [
            'decision' => 'ditolak',
            'reason' => 'Konten sensitif terlarang',
        ])
        ->assertOk()
        ->assertJsonPath('decision', 'ditolak');

    $request->refresh();

    expect($request->moderation_status)->toBe('ditolak')
        ->and($request->moderation_reason)->toBe('Konten sensitif terlarang')
        ->and($request->moderation_reviewed_by)->toBe($this->admin->id);
});

it('issues and revokes working api tokens', function (): void {
    $plain = $this->actingAs($this->admin)
        ->postJson('/admin/api-developer', ['name' => 'Produksi'])
        ->assertOk()
        ->json('plain');

    expect($plain)->toBeString();

    $this->getJson('/api/v1/models', ['Authorization' => "Bearer {$plain}"])
        ->assertOk()
        ->assertJsonStructure(['data']);

    $this->getJson('/api/v1/me', ['Authorization' => "Bearer {$plain}"])
        ->assertOk()
        ->assertJsonPath('data.email', $this->admin->email);

    $token = ApiToken::query()->where('user_id', $this->admin->id)->sole();

    $this->actingAs($this->admin)
        ->deleteJson("/admin/api-developer/{$token->id}")
        ->assertOk();

    $this->getJson('/api/v1/models', ['Authorization' => "Bearer {$plain}"])
        ->assertUnauthorized();
});

it('creates and closes support tickets', function (): void {
    $id = $this->actingAs($this->admin)
        ->postJson('/admin/bantuan', [
            'category' => 'Infrastruktur',
            'subject' => 'Gateway lambat di Jakarta',
            'body' => 'Latensi meningkat sejak pagi ini pada endpoint chat.',
        ])
        ->assertOk()
        ->json('ticket.id');

    $this->actingAs($this->admin)
        ->patchJson("/admin/bantuan/{$id}", ['status' => 'selesai'])
        ->assertOk();

    expect(SupportTicket::query()->find($id)?->status)->toBe('selesai');
});

it('updates workspace permissions, security, invitations and ownership', function (): void {
    RolePermission::ensureDefaults();

    $this->actingAs($this->admin)
        ->patchJson('/admin/pengaturan/peran/moderator', [
            'can_view' => true,
            'can_edit' => false,
            'can_delete' => false,
        ])
        ->assertOk();

    expect(RolePermission::query()->where('role', 'moderator')->sole()->can_edit)->toBeFalse();

    $this->actingAs($this->admin)
        ->patchJson('/admin/pengaturan/keamanan', ['two_factor_required' => true])
        ->assertOk();

    expect(WorkspaceSetting::flag('two_factor_required'))->toBeTrue();

    $this->actingAs($this->admin)
        ->postJson('/admin/pengaturan/undang', ['email' => 'baru@example.com', 'role' => 'user'])
        ->assertOk()
        ->assertJsonStructure(['temporary_password']);

    $invited = User::query()->where('email', 'baru@example.com')->sole();

    $this->actingAs($this->admin)
        ->postJson('/admin/pengaturan/kepemilikan', ['user_id' => $invited->id])
        ->assertOk();

    expect(WorkspaceSetting::value('workspace_owner_id'))->toBe((string) $invited->id)
        ->and($invited->fresh()->role)->toBe('admin');
});

it('stores documentation feedback', function (): void {
    $this->actingAs($this->admin)
        ->postJson('/admin/dokumentasi/masukan', ['slug' => 'memulai-gateway', 'value' => 'helpful'])
        ->assertOk()
        ->assertJsonPath('feedback.helpful', 1);
});
