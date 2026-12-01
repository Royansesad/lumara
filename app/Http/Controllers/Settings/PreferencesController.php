<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\UserPreference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PreferencesController extends Controller
{
    private const FIELDS = [
        'theme', 'accent', 'language', 'density', 'editor_font', 'reduce_motion', 'default_mode',
        'answer_style', 'temperature', 'show_usage', 'include_references', 'format_output',
        'high_contrast', 'quick_launcher',
    ];

    public function edit(Request $request): Response
    {
        $preferences = $request->user()->preference()->firstOrCreate([], []);

        return Inertia::render('settings/preferences', [
            'preferences' => $preferences->only(self::FIELDS),
        ]);
    }

    /**
     * Preferensi disimpan per perubahan (tanpa tombol Simpan), jadi validasi
     * memakai `sometimes` dan hanya kolom yang dikirim yang diperbarui.
     */
    public function update(Request $request): JsonResponse|RedirectResponse
    {
        $data = $request->validate([
            'theme' => ['sometimes', 'string', 'in:system,light,dark'],
            'accent' => ['sometimes', 'string', 'in:violet,emerald,amber,sky,rose'],
            'language' => ['sometimes', 'string', 'in:id,en'],
            'density' => ['sometimes', 'string', 'in:comfortable,compact'],
            'editor_font' => ['sometimes', 'string', 'in:geist,mono,serif'],
            'reduce_motion' => ['sometimes', 'boolean'],
            'default_mode' => ['sometimes', 'string', 'in:menulis,pemrograman,edukasi,gambar'],
            'answer_style' => ['sometimes', 'string', 'in:ringkas,eksploratif,kode'],
            'temperature' => ['sometimes', 'numeric', 'min:0', 'max:1'],
            'show_usage' => ['sometimes', 'boolean'],
            'include_references' => ['sometimes', 'boolean'],
            'format_output' => ['sometimes', 'boolean'],
            'high_contrast' => ['sometimes', 'boolean'],
            'quick_launcher' => ['sometimes', 'boolean'],
        ]);

        $preference = UserPreference::updateOrCreate(
            ['user_id' => $request->user()->id],
            $data,
        );

        $response = $request->wantsJson()
            ? response()->json(['ok' => true, 'preferences' => $preference->only(self::FIELDS)])
            : back()->with('success', 'Preferensi tersimpan.');

        if (isset($data['theme'])) {
            // Cookie dipakai root view agar tema server-rendered tetap sama dengan pilihan klien.
            $response->withCookie(cookie(
                name: 'appearance',
                value: $data['theme'],
                minutes: 60 * 24 * 365,
                httpOnly: false,
            ));
        }

        return $response;
    }
}
