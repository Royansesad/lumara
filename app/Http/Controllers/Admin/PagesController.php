<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiRequest;
use App\Models\User;
use App\Models\WorkspaceSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PagesController extends Controller
{
    public function moderation(): Response
    {
        return Inertia::render('admin/moderation', [
            'policies' => [
                ['title' => 'Konten sensitif', 'description' => 'Blokir prompt yang meminta konten kekerasan atau kebencian.', 'severity' => 'tinggi', 'enabled' => true],
                ['title' => 'Data pribadi', 'description' => 'Deteksi NIK, nomor kartu, dan kredensial di dalam prompt.', 'severity' => 'tinggi', 'enabled' => true],
                ['title' => 'Jailbreak', 'description' => 'Tandai upaya melewati instruksi sistem model.', 'severity' => 'sedang', 'enabled' => true],
                ['title' => 'Spam & duplikasi', 'description' => 'Batasi prompt berulang dari akun yang sama.', 'severity' => 'rendah', 'enabled' => false],
            ],
            'flags' => AiRequest::query()
                ->with('user:id,name')
                ->where('status', '!=', 'success')
                ->latest()
                ->limit(8)
                ->get()
                ->map(fn (AiRequest $request): array => [
                    'id' => $request->id,
                    'user' => (string) data_get($request, 'user.name', 'Sistem'),
                    'reason' => $request->error ?: 'Permintaan gagal diproses provider',
                    'model' => $request->model_slug,
                    'created_at' => $request->created_at?->diffForHumans(),
                ])->all(),
        ]);
    }

    public function api(): Response
    {
        return Inertia::render('admin/api', [
            'baseUrl' => url('/api/v1'),
            'tokens' => [
                ['label' => 'Produksi', 'prefix' => 'lum_prod_8f2c', 'created_at' => '02 Jan 2026', 'last_used_at' => '2 menit lalu', 'status' => 'aktif'],
                ['label' => 'Staging', 'prefix' => 'lum_stg_4a91', 'created_at' => '11 Des 2025', 'last_used_at' => '3 hari lalu', 'status' => 'aktif'],
                ['label' => 'Sandbox', 'prefix' => 'lum_dev_91bd', 'created_at' => '20 Nov 2025', 'last_used_at' => 'Belum pernah', 'status' => 'dicabut'],
            ],
        ]);
    }

    public function docs(): Response
    {
        return Inertia::render('admin/docs', [
            'sections' => [
                ['title' => 'Mulai cepat', 'body' => 'Hubungkan provider AI di Pengaturan → Provider AI, lalu buka Beranda untuk memulai percakapan pertama.'],
                ['title' => 'Streaming chat', 'body' => 'Endpoint POST /chat/{uuid}/stream mengirim event SSE berisi delta token, lalu event done saat jawaban selesai.'],
                ['title' => 'Provider custom', 'body' => 'Setiap endpoint yang kompatibel dengan OpenAI Chat Completions dapat dipakai melalui preset Custom.'],
            ],
            'feedback' => $this->docsFeedback(),
        ]);
    }

    public function docsFeedbackStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'max:80'],
            'value' => ['required', 'string', 'in:helpful,not_helpful'],
        ]);

        $key = 'docs.feedback.'.$data['value'];
        WorkspaceSetting::put($key, (string) ((int) WorkspaceSetting::value($key, '0') + 1));

        return response()->json(['ok' => true, 'feedback' => $this->docsFeedback()]);
    }

    /**
     * @return array{helpful: int, not_helpful: int}
     */
    private function docsFeedback(): array
    {
        return [
            'helpful' => (int) WorkspaceSetting::value('docs.feedback.helpful', '0'),
            'not_helpful' => (int) WorkspaceSetting::value('docs.feedback.not_helpful', '0'),
        ];
    }

    public function help(): Response
    {
        return Inertia::render('admin/help', [
            'channels' => [
                ['title' => 'Dokumentasi internal', 'description' => 'Panduan operasional, arsitektur, dan runbook insiden.', 'action' => 'Buka dokumentasi'],
                ['title' => 'Status layanan', 'description' => 'Pantau kesehatan Reverb, queue, dan provider AI.', 'action' => 'Lihat status'],
                ['title' => 'Hubungi tim platform', 'description' => 'Email ke platform@lumara.ai untuk isu kritis.', 'action' => 'Kirim email'],
            ],
        ]);
    }

    public function settings(): Response
    {
        return Inertia::render('admin/settings', [
            'roles' => [
                ['name' => 'admin', 'label' => 'Administrator', 'users' => User::query()->where('role', 'admin')->count(), 'permissions' => ['Semua modul', 'Kelola provider', 'Kelola pengguna', 'Penagihan']],
                ['name' => 'user', 'label' => 'Kreator', 'users' => User::query()->where('role', 'user')->count(), 'permissions' => ['Chat & studio gambar', 'Proyek pribadi', 'Provider pribadi']],
            ],
            'users' => User::query()->latest()->limit(6)->get(['id', 'name', 'email', 'role']),
        ]);
    }
}
