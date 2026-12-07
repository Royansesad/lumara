<?php

use App\Http\Controllers\Ai\AttachmentController;
use App\Http\Controllers\Ai\ChatController;
use App\Http\Controllers\Ai\ChatStreamController;
use App\Http\Controllers\Ai\ImageStudioController;
use App\Http\Controllers\Ai\SharedChatController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\LibraryController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PricingController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\SupportInboxController;
use Illuminate\Support\Facades\Route;

Route::get('/', LandingController::class)->name('home');
Route::get('/paket', PricingController::class)->name('pricing');
Route::get('bagikan/{token}', SharedChatController::class)->name('chat.shared')->middleware('throttle:60,1');

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::get('chat', [ChatController::class, 'index'])->name('chat.index');
    Route::post('chat', [ChatController::class, 'store'])->name('chat.store');
    Route::get('chat/{conversation}', [ChatController::class, 'show'])->name('chat.show');
    Route::patch('chat/{conversation}', [ChatController::class, 'update'])->name('chat.update');
    Route::delete('chat/{conversation}', [ChatController::class, 'destroy'])->name('chat.destroy');
    Route::post('chat/{conversation}/stream', ChatStreamController::class)->name('chat.stream');
    Route::post('chat/{conversation}/bagikan', [ChatController::class, 'share'])->name('chat.share');
    Route::delete('chat/{conversation}/bagikan', [ChatController::class, 'unshare'])->name('chat.unshare');

    Route::post('api/lampiran', AttachmentController::class)->name('attachments.store');

    Route::get('proyek', [ProjectController::class, 'index'])->name('projects.index');
    Route::post('proyek', [ProjectController::class, 'store'])->name('projects.store');
    Route::get('proyek/{project}', [ProjectController::class, 'show'])->name('projects.show');
    Route::patch('proyek/{project}', [ProjectController::class, 'update'])->name('projects.update');
    Route::delete('proyek/{project}', [ProjectController::class, 'destroy'])->name('projects.destroy');

    Route::get('galeri', [LibraryController::class, 'gallery'])->name('gallery');
    Route::get('favorit', [LibraryController::class, 'favorites'])->name('favorites');
    Route::get('riwayat', [LibraryController::class, 'history'])->name('history');
    Route::get('riwayat/ekspor', [LibraryController::class, 'exportHistory'])->name('history.export');
    Route::delete('riwayat', [LibraryController::class, 'destroyHistory'])->name('history.destroy');

    Route::get('buat/teks-ke-gambar', [ImageStudioController::class, 'text'])->name('studio.text');
    Route::get('buat/sketsa-ke-gambar', [ImageStudioController::class, 'sketch'])->name('studio.sketch');
    Route::post('buat/gambar', [ImageStudioController::class, 'store'])->name('studio.store')->middleware('throttle:12,1');
    Route::get('buat/gambar/{generation}', [ImageStudioController::class, 'status'])->name('studio.status');

    Route::get('api/notifikasi', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('api/notifikasi/read', [NotificationController::class, 'markAllRead'])->name('notifications.read');

    Route::get('bantuan', [SupportInboxController::class, 'index'])->name('support.index');
    Route::post('bantuan', [SupportInboxController::class, 'store'])->name('support.store');
    Route::post('bantuan/{ticket}/balasan', [SupportInboxController::class, 'reply'])->name('support.reply');
    Route::get('bantuan/lampiran/{attachment}', [SupportInboxController::class, 'attachment'])->name('support.attachment');
});

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';
