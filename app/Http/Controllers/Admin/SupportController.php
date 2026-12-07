<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Services\AdminAudit;
use App\Services\QueueHealth;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SupportController extends Controller
{
    public function __construct(private readonly AdminAudit $audit) {}

    public function index(QueueHealth $queue): Response
    {
        $readiness = $queue->readiness();
        $failedJobs = $queue->failedJobs();

        return Inertia::render('admin/help', [
            'tickets' => SupportTicket::query()
                ->with('user:id,name')
                ->latest()
                ->limit(30)
                ->get()
                ->map(fn (SupportTicket $ticket): array => [
                    'id' => $ticket->id,
                    'reference' => '#TCK-'.str_pad((string) $ticket->id, 4, '0', STR_PAD_LEFT),
                    'category' => $ticket->category,
                    'subject' => $ticket->subject,
                    'body' => $ticket->body,
                    'status' => $ticket->status,
                    'user' => (string) data_get($ticket, 'user.name', 'Sistem'),
                    'created_at' => $ticket->created_at?->diffForHumans(),
                ])
                ->all(),
            'status' => [
                'ready' => $readiness['ready'] && $failedJobs === 0,
                'label' => $readiness['ready'] && $failedJobs === 0 ? 'Semua sistem berjalan normal' : 'Perlu perhatian operator',
                'detail' => $failedJobs > 0 ? $failedJobs.' job gagal di antrean' : $readiness['detail'],
            ],
            'open_count' => SupportTicket::query()->whereIn('status', [SupportTicket::STATUS_OPEN, SupportTicket::STATUS_IN_PROGRESS])->count(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category' => ['required', 'string', 'max:60'],
            'subject' => ['required', 'string', 'max:140'],
            'body' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $ticket = SupportTicket::query()->create([
            ...$data,
            'user_id' => $request->user()?->id,
            'status' => SupportTicket::STATUS_OPEN,
        ]);

        $this->audit->record($request->user(), 'bantuan.tiket', "Membuka tiket bantuan: {$ticket->subject}.", $ticket);

        return response()->json([
            'ticket' => [
                'id' => $ticket->id,
                'reference' => '#TCK-'.str_pad((string) $ticket->id, 4, '0', STR_PAD_LEFT),
                'category' => $ticket->category,
                'subject' => $ticket->subject,
                'body' => $ticket->body,
                'status' => $ticket->status,
                'user' => (string) $request->user()?->name,
                'created_at' => 'baru saja',
            ],
        ]);
    }

    public function update(Request $request, SupportTicket $ticket): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'in:terbuka,diproses,selesai'],
        ]);

        $ticket->update([
            'status' => $data['status'],
            'closed_at' => $data['status'] === SupportTicket::STATUS_CLOSED ? now() : null,
        ]);

        $this->audit->record($request->user(), 'bantuan.status', "Memperbarui tiket {$ticket->subject} menjadi {$data['status']}.", $ticket);

        return response()->json(['ok' => true, 'status' => $ticket->status]);
    }
}
