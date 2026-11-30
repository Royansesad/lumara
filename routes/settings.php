<?php

use App\Http\Controllers\Ai\ProviderController;
use App\Http\Controllers\Settings\BillingController;
use App\Http\Controllers\Settings\NotificationSettingsController;
use App\Http\Controllers\Settings\PreferencesController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use Illuminate\Auth\Middleware\RequirePassword;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function (): void {
    Route::redirect('settings', '/settings/profile');

    Route::get('settings/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('settings/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::post('settings/profile/avatar', [ProfileController::class, 'updateAvatar'])->name('profile.avatar');
    Route::delete('settings/profile/avatar', [ProfileController::class, 'destroyAvatar'])->name('profile.avatar.destroy');

    Route::get('settings/preferensi', [PreferencesController::class, 'edit'])->name('preferences.edit');
    Route::patch('settings/preferensi', [PreferencesController::class, 'update'])->name('preferences.update');

    Route::get('settings/notifikasi', [NotificationSettingsController::class, 'edit'])->name('notifications.edit');
    Route::patch('settings/notifikasi', [NotificationSettingsController::class, 'update'])->name('notifications.update');

    Route::get('settings/provider', [ProviderController::class, 'index'])->name('providers.edit');
    Route::post('settings/provider', [ProviderController::class, 'store'])->name('providers.store');
    Route::patch('settings/provider/{provider}', [ProviderController::class, 'update'])->name('providers.update');
    Route::delete('settings/provider/{provider}', [ProviderController::class, 'destroy'])->name('providers.destroy');
    Route::post('settings/provider/{provider}/models', [ProviderController::class, 'models'])->name('providers.models');
    Route::post('settings/provider-test', [ProviderController::class, 'models'])->name('providers.test');
});

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::delete('settings/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('settings/keamanan', [SecurityController::class, 'edit'])
        ->middleware(RequirePassword::class)
        ->name('security.edit');

    Route::put('settings/password', [SecurityController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('user-password.update');

    Route::get('settings/tampilan', [PreferencesController::class, 'edit'])->name('appearance.edit');
    Route::get('settings/langganan', BillingController::class)->name('billing.edit');
});

Route::get('.well-known/passkey-endpoints', function () {
    return response()->json([
        'enroll' => route('security.edit'),
        'manage' => route('security.edit'),
    ]);
})->name('well-known.passkeys');
