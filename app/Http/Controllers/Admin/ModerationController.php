<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiRequest;
use App\Notifications\ModerationDecision;
use App\Services\AdminAudit;
use App\Services\Moderation\Guardrail;
use App\Services\RequestRisk;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;

class ModerationController extends Controller
{
    public function __construct(private readonly AdminAudit $audit) {}

    public function index(RequestRisk $risk, Guardrail $guardrail): Response
    {
        $recentFailures = AiRequest::query()
            ->where('status', '!=', 'success')
            ->whereNotNull('user_id')
            ->where('created_at', '>=', now()->subMinutes((int) config('moderation.burst.window_minutes', 60)))
            ->selectRaw('user_id, count(*) as failures')
            ->groupBy('user_id')
            ->pluck('failures', 'user_id');

        $slaHours = (int) config('moderation.sla_hours', 24);

        $flags = AiRequest::query()
            ->with(['user:id,name', 'assignedModerator:id,name', 'reviewedBy:id,name'])
            ->where('status', '!=', 'success')
            ->orderByRaw("case when moderation_status is null or moderation_status = 'perlu_tinjau' then 0 else 1 end")
            ->latest()
            ->limit(60)
            ->get()
            ->map(function (AiRequest $row) use ($risk, $recentFailures, $slaHours): array {
                $current = $risk->classify($row, (int) ($recentFailures[$row->user_id] ?? 0));
                $snapshot = $row->risk_level !== null;
                $signal = $snapshot ? $row->risk_signal : $current['signal'];

                return [
                    'id' => $row->id,
                    'user' => (string) data_get($row, 'user.name', 'Sistem'),
                    'reason' => $row->error ?: 'Permintaan gagal diproses provider',
                    'model' => $row->model_slug,
                    'created_at' => $row->created_at?->diffForHumans(),
                    'age_hours' => (int) ($row->created_at?->diffInHours(now()) ?? 0),
                    'overdue' => $row->moderation_status === null
                        && $row->created_at !== null
                        && $row->created_at->lt(now()->subHours($slaHours)),
                    'prompt_excerpt' => $row->prompt_excerpt,
                    'risk' => $snapshot ? $row->risk_level : $current['level'],
                    'risk_rule' => RequestRisk::ruleTitle($signal),
                    'risk_reason' => $snapshot
                        ? 'Label risiko ini disimpan saat keputusan moderasi dibuat.'
                        : $current['reason'],
                    'decision' => $row->moderation_status,
                    'note' => $row->moderation_reason,
                    'assigned_to' => data_get($row, 'assignedModerator.name'),
                    'assigned_to_id' => $row->moderation_assigned_to,
                    'reviewed_at' => $row->moderation_reviewed_at?->format('d M Y H:i'),
                    'reviewed_by' => data_get($row, 'reviewedBy.name'),
                ];
            })
            ->all();

        return Inertia::render('admin/moderation', [
            'policies' => RequestRisk::rules(),
            'guardrails' => $guardrail->rules(),
            'flags' => $flags,
            'counts' => $this->counts(),
            'sla_hours' => $slaHours,
            'burst' => [
                'threshold' => (int) config('moderation.burst.threshold', 5),
                'window_minutes' => (int) config('moderation.burst.window_minutes', 60),
                'excluded_signals' => array_values((array) config('moderation.burst.excluded_signals', [])),
            ],
            'can_edit' => (bool) auth()->user()?->hasPermission('edit'),
        ]);
    }

    public function update(Request $request, AiRequest $aiRequest, RequestRisk $risk): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', 'string', 'in:disetujui,ditolak,perlu_tinjau'],
            'reason' => ['nullable', 'string', 'max:200'],
        ]);

        $classification = $risk->classify($aiRequest);

        $aiRequest->update([
            'moderation_status' => $data['decision'],
            'moderation_reason' => $data['reason'] ?? null,
            'moderation_reviewed_at' => now(),
            'moderation_reviewed_by' => $request->user()?->id,
            'risk_level' => $classification['level'],
            'risk_signal' => $classification['signal'],
        ]);

        $this->audit->record(
            $request->user(),
            'moderasi.keputusan',
            'Menandai permintaan #'.$aiRequest->id.' sebagai '.$data['decision'].'.',
            $aiRequest,
        );

        $this->notifyOwner($aiRequest->fresh(['user']), $data['decision'], $data['reason'] ?? null);

        return response()->json([
            'ok' => true,
            'decision' => $data['decision'],
            'risk' => $classification['level'],
            'counts' => $this->counts(),
        ]);
    }

    public function bulk(Request $request, RequestRisk $risk): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:ai_requests,id'],
            'decision' => ['required', 'string', 'in:disetujui,ditolak,perlu_tinjau'],
            'reason' => ['nullable', 'string', 'max:200'],
        ]);

        $updated = 0;

        AiRequest::query()
            ->with('user')
            ->whereIn('id', $data['ids'])
            ->get()
            ->each(function (AiRequest $row) use ($data, $request, $risk, &$updated): void {
                $classification = $risk->classify($row);

                $row->update([
                    'moderation_status' => $data['decision'],
                    'moderation_reason' => $data['reason'] ?? null,
                    'moderation_reviewed_at' => now(),
                    'moderation_reviewed_by' => $request->user()?->id,
                    'risk_level' => $classification['level'],
                    'risk_signal' => $classification['signal'],
                ]);

                $this->notifyOwner($row, $data['decision'], $data['reason'] ?? null);
                $updated++;
            });

        $this->audit->record(
            $request->user(),
            'moderasi.bulk',
            'Menandai '.$updated.' permintaan sebagai '.$data['decision'].'.',
        );

        return response()->json(['ok' => true, 'updated' => $updated, 'counts' => $this->counts()]);
    }

    public function assign(Request $request, AiRequest $aiRequest): JsonResponse
    {
        $data = $request->validate([
            'assign' => ['required', 'boolean'],
        ]);

        $user = $request->user();
        abort_if($user === null, 401);

        $aiRequest->update([
            'moderation_assigned_to' => $data['assign'] ? $user->id : null,
        ]);

        $this->audit->record(
            $user,
            'moderasi.tugas',
            ($data['assign'] ? 'Mengambil' : 'Melepas').' tugas tinjauan permintaan #'.$aiRequest->id.'.',
            $aiRequest,
        );

        return response()->json([
            'ok' => true,
            'assigned_to' => $data['assign'] ? $user->name : null,
            'assigned_to_id' => $data['assign'] ? $user->id : null,
        ]);
    }

    private function notifyOwner(AiRequest $aiRequest, string $decision, ?string $reason): void
    {
        if ($decision !== 'ditolak' || $aiRequest->user === null) {
            return;
        }

        Notification::send(
            $aiRequest->user,
            new ModerationDecision($aiRequest->id, $decision, $reason),
        );
    }

    /**
     * @return array{pending: int, approved_today: int, rejected_today: int, assigned: int}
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
            'assigned' => AiRequest::query()
                ->where('status', '!=', 'success')
                ->whereNotNull('moderation_assigned_to')
                ->count(),
        ];
    }
}
