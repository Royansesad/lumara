<?php

namespace App\Http\Controllers\Ai;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\PromptTemplate;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ChatController extends Controller
{
    public const MODES = [
        'menulis' => ['label' => 'Menulis', 'hint' => 'Artikel, salinan iklan, rangkuman'],
        'pemrograman' => ['label' => 'Pemrograman', 'hint' => 'Debug, arsitektur, kode bersih'],
        'edukasi' => ['label' => 'Edukasi', 'hint' => 'Konsep rumit jadi sederhana'],
        'gambar' => ['label' => 'Kreasi Gambar', 'hint' => 'Prompt visual dan sketsa'],
    ];

    public function index(Request $request, AiManager $ai): Response
    {
        $user = $request->user();

        return Inertia::render('chat/index', [
            'conversations' => $this->conversationList($request),
            'modes' => self::MODES,
            'catalog' => $ai->catalog($user),
            'defaultModel' => $this->defaultModel($ai, $request),
            'providerReady' => $ai->hasProvider($user),
            'prompts' => PromptTemplate::query()->where('is_public', true)->orderByDesc('uses')->limit(6)->get(['id', 'title', 'body', 'category', 'mode']),
        ]);
    }

    public function show(Request $request, Conversation $conversation, AiManager $ai): Response
    {
        abort_unless($conversation->user_id === $request->user()->id, 403);

        return Inertia::render('chat/show', [
            'conversation' => $this->conversationPayload($conversation),
            'conversations' => $this->conversationList($request),
            'modes' => self::MODES,
            'catalog' => $ai->catalog($request->user()),
            'defaultModel' => $conversation->model_slug ?: $this->defaultModel($ai, $request),
            'providerReady' => $ai->hasProvider($request->user()),
            'showUsage' => (bool) data_get($request->user()->preference()->first(), 'show_usage', true),
        ]);
    }

    public function store(Request $request): JsonResponse|RedirectResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'prompt' => ['nullable', 'string', 'max:500000'],
            'mode' => ['nullable', 'string', 'in:menulis,pemrograman,edukasi,gambar'],
            'project_id' => ['nullable', 'integer', Rule::exists('projects', 'id')->where('user_id', $user->id)],
            'model' => ['nullable', 'string', 'max:120'],
        ]);

        $prompt = trim((string) ($data['prompt'] ?? ''));

        $conversation = Conversation::create([
            'user_id' => $user->id,
            'project_id' => $data['project_id'] ?? null,
            'title' => $prompt === '' ? 'Percakapan baru' : str($prompt)->limit(58)->toString(),
            'mode' => $data['mode'] ?? 'menulis',
            'status' => 'draft',
            'model_slug' => $data['model'] ?? null,
        ]);

        if ($prompt !== '') {
            $conversation->messages()->create([
                'role' => 'user',
                'content' => $prompt,
            ]);
            $conversation->update(['last_message_at' => now()]);
        }

        if ($request->wantsJson()) {
            return response()->json(['uuid' => $conversation->uuid]);
        }

        return redirect()->route('chat.show', $conversation);
    }

    public function update(Request $request, Conversation $conversation): JsonResponse
    {
        abort_unless($conversation->user_id === $request->user()->id, 403);

        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:120'],
            'is_favorite' => ['sometimes', 'boolean'],
            'is_pinned' => ['sometimes', 'boolean'],
            'mode' => ['sometimes', 'string', 'in:menulis,pemrograman,edukasi,gambar'],
            'project_id' => ['sometimes', 'nullable', 'integer', Rule::exists('projects', 'id')->where('user_id', $request->user()->id)],
        ]);

        $conversation->update($data);

        return response()->json(['conversation' => $this->conversationPayload($conversation->refresh())]);
    }

    public function share(Request $request, Conversation $conversation): JsonResponse
    {
        abort_unless($conversation->user_id === $request->user()->id, 403);

        $token = $conversation->share_token ?? Str::random(40);
        $conversation->update(['share_token' => $token]);

        return response()->json([
            'token' => $token,
            'url' => route('chat.shared', $token),
        ]);
    }

    public function unshare(Request $request, Conversation $conversation): JsonResponse
    {
        abort_unless($conversation->user_id === $request->user()->id, 403);

        $conversation->update(['share_token' => null]);

        return response()->json(['shared' => false]);
    }

    public function destroy(Request $request, Conversation $conversation): JsonResponse
    {
        abort_unless($conversation->user_id === $request->user()->id, 403);

        $conversation->delete();

        return response()->json(['deleted' => true]);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function conversationList(Request $request): array
    {
        return $request->user()->conversations()
            ->orderByDesc('is_pinned')
            ->orderByDesc('last_message_at')
            ->limit(40)
            ->get()
            ->map(fn (Conversation $conversation): array => [
                'uuid' => $conversation->uuid,
                'title' => $conversation->title,
                'mode' => $conversation->mode,
                'status' => $conversation->status,
                'is_favorite' => $conversation->is_favorite,
                'tokens' => $conversation->tokens_in + $conversation->tokens_out,
                'updated_at' => $conversation->last_message_at?->toIso8601String(),
            ])
            ->all();
    }

    /**
     * @return array<string, mixed>
     */
    private function conversationPayload(Conversation $conversation): array
    {
        return [
            'uuid' => $conversation->uuid,
            'title' => $conversation->title,
            'mode' => $conversation->mode,
            'status' => $conversation->status,
            'share_token' => $conversation->share_token,
            'model_slug' => $conversation->model_slug,
            'tokens' => $conversation->tokens_in + $conversation->tokens_out,
            'is_favorite' => $conversation->is_favorite,
            'messages' => $conversation->messages()->orderBy('id')->get()->map(fn ($message): array => [
                'id' => $message->id,
                'role' => $message->role,
                'content' => $message->content,
                'tokens' => $message->tokens,
                'latency_ms' => $message->latency_ms,
                'model_slug' => $message->model_slug,
                'created_at' => $message->created_at?->toIso8601String(),
            ])->all(),
        ];
    }

    private function defaultModel(AiManager $ai, Request $request): string
    {
        try {
            return $ai->defaultModel($request->user());
        } catch (AiException) {
            return 'gpt-4o-mini';
        }
    }
}
