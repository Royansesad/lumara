<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('renders every admin page for administrators', function (string $uri, string $component): void {
    $this->actingAs(User::factory()->create(['role' => 'admin']))
        ->get($uri)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component($component));
})->with([
    ['/admin', 'admin/dashboard'],
    ['/admin/model', 'admin/models'],
    ['/admin/permintaan', 'admin/requests'],
    ['/admin/pengguna', 'admin/users'],
    ['/admin/penagihan', 'admin/billing'],
    ['/admin/moderasi', 'admin/moderation'],
    ['/admin/otomasi', 'admin/automation'],
    ['/admin/api-developer', 'admin/api'],
    ['/admin/dokumentasi', 'admin/docs'],
    ['/admin/bantuan', 'admin/help'],
    ['/admin/pengaturan', 'admin/settings'],
]);

it('blocks non administrators from the admin area', function (): void {
    $this->actingAs(User::factory()->create(['role' => 'user']))
        ->get('/admin')
        ->assertForbidden();
});
