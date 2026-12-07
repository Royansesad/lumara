<?php

namespace App\Http\Controllers;

use App\Models\SupportTicket;
use App\Models\SupportTicketAttachment;
use App\Models\SupportTicketReply;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SupportInboxController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('support', [
            'tickets' => SupportTicket::query()
                ->where('user_id', $request->user()?->id)
                ->with(['replies.user:id,name', 'replies.attachments'])
                ->latest()
                ->get()
                ->map(fn (SupportTicket $ticket): array => $this->payload($ticket))
                ->all(),
            'priorities' => SupportTicket::PRIORITIES,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category' => ['required', 'string', 'max:60'],
            'subject' => ['required', 'string', 'max:140'],
            'body' => ['required', 'string', 'min:10', 'max:2000'],
            'priority' => ['nullable', 'string', 'in:'.implode(',', SupportTicket::PRIORITIES)],
            'attachment' => ['nullable', 'file', 'max:10240'],
        ]);

        $ticket = SupportTicket::query()->create([
            'category' => $data['category'],
            'subject' => $data['subject'],
            'body' => $data['body'],
            'priority' => $data['priority'] ?? 'normal',
            'user_id' => $request->user()?->id,
            'status' => SupportTicket::STATUS_OPEN,
        ]);

        $reply = $ticket->replies()->create([
            'user_id' => $request->user()?->id,
            'body' => $data['body'],
        ]);

        $this->storeAttachment($request, $ticket, $reply);

        return response()->json([
            'ticket' => $this->payload($ticket->fresh(['replies.user:id,name', 'replies.attachments'])),
        ]);
    }

    public function reply(Request $request, SupportTicket $ticket): JsonResponse
    {
        abort_unless($ticket->user_id === $request->user()?->id, 403);

        $data = $request->validate([
            'body' => ['required', 'string', 'min:2', 'max:4000'],
            'attachment' => ['nullable', 'file', 'max:10240'],
        ]);

        $reply = $ticket->replies()->create([
            'user_id' => $request->user()?->id,
            'body' => $data['body'],
        ]);

        $this->storeAttachment($request, $ticket, $reply);

        if ($ticket->status === SupportTicket::STATUS_CLOSED) {
            $ticket->update(['status' => SupportTicket::STATUS_IN_PROGRESS, 'closed_at' => null]);
        }

        return response()->json([
            'ok' => true,
            'reply' => $this->replyPayload($reply->fresh(['user:id,name', 'attachments'])),
        ]);
    }

    public function attachment(Request $request, SupportTicketAttachment $attachment): StreamedResponse
    {
        abort_unless($attachment->ticket?->user_id === $request->user()?->id, 403);

        return Storage::disk('local')->download($attachment->path, $attachment->name);
    }

    private function storeAttachment(Request $request, SupportTicket $ticket, SupportTicketReply $reply): void
    {
        $file = $request->file('attachment');

        if (! $file instanceof UploadedFile) {
            return;
        }

        $path = $file->store('support/'.$ticket->id, 'local');

        SupportTicketAttachment::query()->create([
            'support_ticket_id' => $ticket->id,
            'support_ticket_reply_id' => $reply->id,
            'user_id' => $request->user()?->id,
            'name' => $file->getClientOriginalName(),
            'path' => (string) $path,
            'mime' => $file->getClientMimeType(),
            'size' => (int) $file->getSize(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(SupportTicket $ticket): array
    {
        return [
            'id' => $ticket->id,
            'reference' => '#TCK-'.str_pad((string) $ticket->id, 4, '0', STR_PAD_LEFT),
            'category' => $ticket->category,
            'subject' => $ticket->subject,
            'status' => $ticket->status,
            'priority' => $ticket->priority,
            'created_at' => $ticket->created_at?->diffForHumans(),
            'replies' => $ticket->replies->map(fn (SupportTicketReply $reply): array => $this->replyPayload($reply))->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function replyPayload(SupportTicketReply $reply): array
    {
        return [
            'id' => $reply->id,
            'body' => $reply->body,
            'user' => (string) data_get($reply, 'user.name', 'Sistem'),
            'created_at' => $reply->created_at?->format('d M Y H:i'),
            'attachments' => $reply->attachments->map(fn (SupportTicketAttachment $attachment): array => [
                'id' => $attachment->id,
                'name' => $attachment->name,
                'size' => $attachment->size,
                'url' => route('support.attachment', $attachment),
            ])->all(),
        ];
    }
}
