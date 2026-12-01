<?php

namespace App\Http\Controllers;

use App\Models\Conversation;
use App\Models\Generation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LibraryController extends Controller
{
    public function history(Request $request): Response
    {
        $term = $request->string('q')->toString();

        return Inertia::render('history/index', [
            'conversations' => $request->user()->conversations()
                ->when($term !== '', fn ($query) => $query->where(fn ($search) => $search
                    ->where('title', 'like', "%{$term}%")
                    ->orWhereHas('messages', fn ($messages) => $messages->where('content', 'like', "%{$term}%"))))
                ->orderByDesc('last_message_at')
                ->paginate(10)
                ->withQueryString()
                ->through(fn (Conversation $conversation): array => [
                    'uuid' => $conversation->uuid,
                    'title' => $conversation->title,
                    'mode' => $conversation->mode,
                    'status' => $conversation->status,
                    'model_slug' => $conversation->model_slug,
                    'tokens' => $conversation->tokens_in + $conversation->tokens_out,
                    'is_favorite' => $conversation->is_favorite,
                    'created_at' => $conversation->created_at?->toIso8601String(),
                    'updated_at' => $conversation->last_message_at?->toIso8601String(),
                ]),
            'filters' => ['q' => $term],
            'stats' => [
                'sessions' => $request->user()->conversations()->count(),
                'tokens' => (int) $request->user()->conversations()->sum(DB::raw('tokens_in + tokens_out')),
                'images' => $request->user()->generations()->where('status', 'completed')->count(),
            ],
        ]);
    }

    public function exportHistory(Request $request): StreamedResponse
    {
        $conversations = $request->user()->conversations()
            ->orderByDesc('last_message_at')
            ->get()
            ->map(fn (Conversation $conversation): array => [
                'uuid' => $conversation->uuid,
                'title' => $conversation->title,
                'mode' => $conversation->mode,
                'status' => $conversation->status,
                'model_slug' => $conversation->model_slug,
                'tokens' => $conversation->tokens_in + $conversation->tokens_out,
                'is_favorite' => $conversation->is_favorite,
                'created_at' => $conversation->created_at?->toIso8601String(),
                'updated_at' => $conversation->last_message_at?->toIso8601String(),
                'messages' => $conversation->messages()->orderBy('id')->get()->map(fn ($message): array => [
                    'role' => $message->role,
                    'content' => $message->content,
                    'tokens' => $message->tokens,
                    'model_slug' => $message->model_slug,
                    'created_at' => $message->created_at?->toIso8601String(),
                ])->all(),
            ])
            ->all();

        $filename = 'lumara-riwayat-'.now()->format('Ymd-His').'.json';

        return response()->streamDownload(function () use ($conversations): void {
            echo json_encode([
                'exported_at' => now()->toIso8601String(),
                'conversations' => $conversations,
            ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }, $filename, ['Content-Type' => 'application/json']);
    }

    public function destroyHistory(Request $request): JsonResponse
    {
        $data = $request->validate([
            'uuids' => ['sometimes', 'array', 'max:200'],
            'uuids.*' => ['string'],
            'before' => ['sometimes', 'date'],
        ]);

        $query = $request->user()->conversations();

        if (filled($data['uuids'] ?? null)) {
            $query->whereIn('uuid', $data['uuids']);
        } elseif (filled($data['before'] ?? null)) {
            $query->where('created_at', '<', Carbon::parse($data['before'])->startOfDay());
        } else {
            return response()->json(['message' => 'Pilih riwayat yang akan dihapus atau tentukan batas tanggalnya.'], 422);
        }

        return response()->json(['deleted' => $query->delete()]);
    }

    public function gallery(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('gallery/index', [
            'generations' => $user->generations()
                ->whereNotNull('paths')
                ->orderByDesc('id')
                ->limit(24)
                ->get()
                ->map(fn (Generation $generation): array => [
                    'uuid' => $generation->uuid,
                    'prompt' => $generation->prompt,
                    'style' => $generation->style,
                    'kind' => $generation->kind,
                    'aspect_ratio' => $generation->aspect_ratio,
                    'is_favorite' => $generation->is_favorite,
                    'images' => collect($generation->paths ?? [])->map(fn (string $path): string => str_starts_with($path, 'http') ? $path : Storage::disk('public')->url($path))->all(),
                    'created_at' => $generation->created_at?->diffForHumans(),
                ])->all(),
            'counts' => [
                'all' => $user->generations()->whereNotNull('paths')->count(),
                'text' => $user->generations()->where('kind', 'text-to-image')->whereNotNull('paths')->count(),
                'sketch' => $user->generations()->where('kind', 'sketch-to-image')->whereNotNull('paths')->count(),
            ],
        ]);
    }

    public function favorites(Request $request): Response
    {
        return Inertia::render('favorites/index', [
            'conversations' => $request->user()->conversations()
                ->where('is_favorite', true)
                ->orderByDesc('last_message_at')
                ->get()
                ->map(fn (Conversation $conversation): array => [
                    'uuid' => $conversation->uuid,
                    'title' => $conversation->title,
                    'mode' => $conversation->mode,
                    'updated_at' => $conversation->last_message_at?->diffForHumans(),
                ])->all(),
            'generations' => $request->user()->generations()
                ->where('is_favorite', true)
                ->whereNotNull('paths')
                ->orderByDesc('id')
                ->limit(12)
                ->get()
                ->map(fn (Generation $generation): array => [
                    'uuid' => $generation->uuid,
                    'prompt' => $generation->prompt,
                    'images' => collect($generation->paths ?? [])->map(fn (string $path): string => str_starts_with($path, 'http') ? $path : Storage::disk('public')->url($path))->all(),
                ])->all(),
        ]);
    }
}
