<?php

namespace App\Http\Controllers\Ai;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use Inertia\Inertia;
use Inertia\Response;

class SharedChatController extends Controller
{
    public function __invoke(string $token): Response
    {
        $conversation = Conversation::query()->where('share_token', $token)->firstOrFail();

        return Inertia::render('chat/shared', [
            'conversation' => [
                'title' => $conversation->title,
                'mode' => $conversation->mode,
                'model_slug' => $conversation->model_slug,
                'created_at' => $conversation->created_at?->toIso8601String(),
                'messages' => $conversation->messages()
                    ->orderBy('id')
                    ->get(['role', 'content', 'model_slug', 'created_at'])
                    ->map(fn ($message): array => [
                        'id' => $message->id,
                        'role' => $message->role,
                        'content' => $message->content,
                        'model_slug' => $message->model_slug,
                        'created_at' => $message->created_at?->toIso8601String(),
                    ])
                    ->all(),
            ],
        ]);
    }
}
