<?php

use App\Models\Conversation;
use App\Models\Project;
use App\Models\User;

test('workspace pages render for an authenticated member', function (string $path) {
    $user = User::factory()->create();

    $conversation = Conversation::query()->create([
        'user_id' => $user->id,
        'title' => 'Percakapan uji',
        'mode' => 'menulis',
        'status' => 'selesai',
    ]);

    $user->projects()->save(Project::query()->make([
        'name' => 'Proyek uji',
        'status' => 'active',
    ]));

    $this->actingAs($user)
        ->get(str_replace('{conversation}', $conversation->uuid, $path))
        ->assertOk();
})->with([
    '/dashboard',
    '/chat',
    '/chat/{conversation}',
    '/proyek',
    '/proyek/1',
    '/galeri',
    '/favorit',
    '/riwayat',
    '/buat/teks-ke-gambar',
    '/buat/sketsa-ke-gambar',
    '/settings/profile',
    '/settings/preferensi',
    '/settings/notifikasi',
    '/settings/provider',
    '/settings/langganan',
    '/paket',
]);

test('admin pages render for an administrator', function (string $path) {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)->get($path)->assertOk();
})->with([
    '/admin',
    '/admin/model',
    '/admin/permintaan',
    '/admin/pengguna',
    '/admin/penagihan',
    '/admin/moderasi',
    '/admin/otomasi',
    '/admin/api-developer',
    '/admin/dokumentasi',
    '/admin/bantuan',
    '/admin/pengaturan',
]);
