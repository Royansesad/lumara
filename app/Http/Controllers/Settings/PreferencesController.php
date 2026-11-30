<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\UserPreference;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PreferencesController extends Controller
{
    public function edit(Request $request): Response
    {
        $preferences = $request->user()->preference()->firstOrCreate([], []);

        return Inertia::render('settings/preferences', [
            'preferences' => $preferences->only([
                'theme', 'language', 'density', 'editor_font', 'reduce_motion', 'default_mode',
            ]),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'theme' => ['required', 'string', 'in:system,light,dark'],
            'language' => ['required', 'string', 'in:id,en'],
            'density' => ['required', 'string', 'in:comfortable,compact'],
            'editor_font' => ['required', 'string', 'in:geist,mono,serif'],
            'reduce_motion' => ['boolean'],
            'default_mode' => ['required', 'string', 'in:menulis,pemrograman,edukasi,gambar'],
        ]);

        UserPreference::updateOrCreate(['user_id' => $request->user()->id], $data);

        return back()->with('success', 'Preferensi tersimpan.');
    }
}
