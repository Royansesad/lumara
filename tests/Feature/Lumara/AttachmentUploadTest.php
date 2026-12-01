<?php

use App\Models\User;
use Illuminate\Http\UploadedFile;

it('extracts text from an uploaded document', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);

    $this->actingAs($user)
        ->postJson(route('attachments.store'), [
            'file' => UploadedFile::fake()->createWithContent('catatan.md', "# Judul\nIsi catatan"),
        ])
        ->assertOk()
        ->assertJsonPath('name', 'catatan.md')
        ->assertJsonPath('content', "# Judul\nIsi catatan")
        ->assertJsonPath('truncated', false);
});

it('rejects pdf attachments with an actionable message', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);

    $this->actingAs($user)
        ->postJson(route('attachments.store'), [
            'file' => UploadedFile::fake()->create('laporan.pdf', 20, 'application/pdf'),
        ])
        ->assertStatus(422)
        ->assertJsonPath('message', 'PDF belum didukung. Ekspor ke DOCX atau tempel teksnya langsung.');
});
