<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\UserPreference;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationSettingsController extends Controller
{
    public function edit(Request $request): Response
    {
        $preferences = $request->user()->preference()->firstOrCreate([], []);

        return Inertia::render('settings/notifications', [
            'settings' => $preferences->only(['email_digest', 'notify_product', 'notify_usage', 'notify_security']),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'email_digest' => ['boolean'],
            'notify_product' => ['boolean'],
            'notify_usage' => ['boolean'],
            'notify_security' => ['boolean'],
        ]);

        UserPreference::updateOrCreate(['user_id' => $request->user()->id], $data);

        return back()->with('success', 'Preferensi notifikasi tersimpan.');
    }
}
