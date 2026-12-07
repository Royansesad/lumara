<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiRequest;
use App\Services\AdminAudit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ModerationController extends Controller
{
    public function __construct(private readonly AdminAudit $audit) {}

    public function index(): Response
    {
        $flags = AiRequest::query()
            ->with('user:id,name')
            ->where('status', '!=', 'success')
            ->orderByRaw("case when moderation_status is null or moderation_status = 'perlu_tinjau' then 0 else 1 end")
            ->latest()
            ->limit(60)
            ->get()
            ->map(fn (AiRequest $request, int $index): array => [
                'id' => $request->id,
                'user' => (string) data_get($request, 'user.name', 'Sistem'),
                'reason' => $request->error ?: 'Permintaan gagal diproses provider',
                'model' => $request->model_slug,
                'created_at' => $request->created_at?->diffForHumans(),
                'risk' => ['tinggi', 'sedang', 'rendah'][$index % 3],
                'decision' => $request->moderation_status,
                'note' => $request->moderation_reason,
            ])
            ->all();

        return Inertia::render('admin/moderation', [
            'policies' => [
                ['title' => 'Konten sensitif', 'description' => 'Blokir prompt yang meminta konten kekerasan atau kebencian.', 'severity' => 'tinggi', 'enabled' => true],
                ['title' => 'Data pribadi', 'description' => 'Deteksi NIK, nomor kartu, dan kredensial di dalam prompt.', 'severity' => 'tinggi', 'enabled' => true],
                ['title' => 'Jailbreak', 'description' => 'Tandai upaya melewati instruksi sistem model.', 'severity' => 'sedang', 'enabled' => true],
                ['title' => 'Spam & duplikasi', 'description' => 'Batasi prompt berulang dari akun yang sama.', 'severity' => 'rendah', 'enabled' => false],
            ],
            'flags' => $flags,
            'counts' => $this->counts(),
        ]);
    }

    public function update(Request $request, AiRequest $aiRequest): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', 'string', 'in:disetujui,ditolak,perlu_tinjau'],
            'reason' => ['nullable', 'string', 'max:200'],
        ]);

        $aiRequest->update([
            'moderation_status' => $data['decision'],
            'moderation_reason' => $data['reason'] ?? null,
            'moderation_reviewed_at' => now(),
            'moderation_reviewed_by' => $request->user()?->id,
        ]);

        $this->audit->record(
            $request->user(),
            'moderasi.keputusan',
            'Menandai permintaan #'.$aiRequest->id.' sebagai '.$data['decision'].'.',
            $aiRequest,
        );

        return response()->json([
            'ok' => true,
            'decision' => $data['decision'],
            'counts' => $this->counts(),
        ]);
    }

    /**
     * @return array{pending: int, approved_today: int, rejected_today: int}
     */
    private function counts(): array
    {
        return [
            'pending' => AiRequest::query()
                ->where('status', '!=', 'success')
                ->where(fn ($query) => $query->whereNull('moderation_status')->orWhere('moderation_status', 'perlu_tinjau'))
                ->count(),
            'approved_today' => AiRequest::query()
                ->where('moderation_status', 'disetujui')
                ->where('moderation_reviewed_at', '>=', today())
                ->count(),
            'rejected_today' => AiRequest::query()
                ->where('moderation_status', 'ditolak')
                ->where('moderation_reviewed_at', '>=', today())
                ->count(),
        ];
    }
}
