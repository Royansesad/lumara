<?php

use App\Events\ConversationUpdated;
use App\Models\AiProvider;
use App\Models\Conversation;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    Cache::flush();
    Queue::fake();
    Event::fake([ConversationUpdated::class]);
});

function chatStreamProvider(User $user): AiProvider
{
    return AiProvider::create([
        'user_id' => $user->id,
        'name' => 'Gemini uji',
        'preset' => 'gemini',
        'base_url' => AiProvider::defaultBaseUrl('gemini'),
        'api_key' => 'AIza-uji-123456',
        'is_default' => true,
        'enabled' => true,
    ]);
}

function chatStreamConversation(User $user, string $model): Conversation
{
    $conversation = Conversation::create([
        'user_id' => $user->id,
        'title' => 'Uji streaming',
        'mode' => 'menulis',
        'status' => 'draft',
        'model_slug' => $model,
    ]);

    $conversation->messages()->create([
        'role' => 'user',
        'content' => 'Halo',
    ]);

    return $conversation;
}

function chatStreamBody(array $deltas, string $finishReason = 'stop'): string
{
    $body = '';

    foreach ($deltas as $delta) {
        $body .= 'data: '.json_encode([
            'choices' => [['delta' => ['content' => $delta], 'finish_reason' => null]],
        ])."\n\n";
    }

    $body .= 'data: '.json_encode([
        'choices' => [['delta' => [], 'finish_reason' => $finishReason]],
        'usage' => ['prompt_tokens' => 10, 'completion_tokens' => 5],
    ])."\n\n";
    $body .= "data: [DONE]\n\n";

    return $body;
}

it('stops after the first model produces an answer', function () {
    $user = User::factory()->create();
    chatStreamProvider($user);
    $conversation = chatStreamConversation($user, 'gemini-2.5-flash');

    $chatRequests = [];

    Http::fake(function ($request) use (&$chatRequests) {
        if (str_contains($request->url(), '/models')) {
            return Http::response([
                'data' => [
                    ['id' => 'models/gemini-2.5-flash'],
                    ['id' => 'models/gemini-2.5-flash-lite'],
                    ['id' => 'models/gemini-2.5-pro'],
                ],
            ]);
        }

        $chatRequests[] = $request['model'];

        return Http::response(
            chatStreamBody(['Halo', ' dari Gemini']),
            200,
            ['Content-Type' => 'text/event-stream'],
        );
    });

    $response = $this->actingAs($user)->post(route('chat.stream', $conversation), [
        'message' => 'Halo lagi',
    ]);

    $response->assertOk();

    $content = $response->streamedContent();

    expect($content)->toContain('event: done');
    expect($content)->not->toContain('event: error');
    expect($chatRequests)->toBe(['gemini-2.5-flash']);
    expect($conversation->fresh()->status)->toBe('selesai');
    expect($conversation->messages()->where('role', 'assistant')->latest('id')->value('content'))
        ->toBe('Halo dari Gemini');
});

it('skips agent models when falling back', function () {
    $user = User::factory()->create();
    chatStreamProvider($user);
    $conversation = chatStreamConversation($user, 'antigravity-preview-05-2026');

    $chatRequests = [];

    Http::fake(function ($request) use (&$chatRequests) {
        if (str_contains($request->url(), '/models')) {
            return Http::response([
                'data' => [
                    ['id' => 'models/antigravity-preview-05-2026'],
                    ['id' => 'models/antigravity-preview-09-2026'],
                    ['id' => 'models/gemini-2.5-flash'],
                    ['id' => 'models/gemini-2.5-flash-lite'],
                ],
            ]);
        }

        $model = $request['model'];
        $chatRequests[] = $model;

        if ($model === 'antigravity-preview-05-2026') {
            return Http::response([
                'error' => ['message' => 'Multiturn chat is not enabled for models/antigravity-preview-05-2026'],
            ], 400);
        }

        return Http::response(
            chatStreamBody(['Jawaban dari model aman']),
            200,
            ['Content-Type' => 'text/event-stream'],
        );
    });

    $response = $this->actingAs($user)->post(route('chat.stream', $conversation), [
        'message' => 'Lanjutkan',
    ]);

    $response->assertOk();

    $content = $response->streamedContent();

    expect($content)->toContain('event: fallback');
    expect($content)->toContain('"model":"gemini-2.5-flash"');
    expect($content)->toContain('event: done');
    expect($chatRequests)->toBe(['antigravity-preview-05-2026', 'gemini-2.5-flash']);
    expect($conversation->fresh()->status)->toBe('selesai');
});

it('sends the selected model to the provider that owns it', function () {
    $user = User::factory()->create();
    chatStreamProvider($user);

    AiProvider::create([
        'user_id' => $user->id,
        'name' => 'OpenRouter uji',
        'preset' => 'openrouter',
        'base_url' => 'https://openrouter.ai/api/v1',
        'api_key' => 'sk-or-uji-123456',
        'is_default' => false,
        'enabled' => true,
    ]);

    $conversation = chatStreamConversation($user, 'anthropic/claude-sonnet-4');

    $chatUrls = [];

    Http::fake(function ($request) use (&$chatUrls) {
        if (str_contains($request->url(), 'generativelanguage.googleapis.com')) {
            return Http::response([
                'data' => [
                    ['id' => 'models/gemini-2.5-flash'],
                ],
            ]);
        }

        if (str_contains($request->url(), '/models')) {
            return Http::response([
                'data' => [
                    ['id' => 'anthropic/claude-sonnet-4', 'name' => 'Anthropic: Claude Sonnet 4'],
                ],
            ]);
        }

        $chatUrls[] = $request->url();

        return Http::response(
            chatStreamBody(['Jawaban dari OpenRouter']),
            200,
            ['Content-Type' => 'text/event-stream'],
        );
    });

    $response = $this->actingAs($user)->post(route('chat.stream', $conversation), [
        'message' => 'Halo',
    ]);

    $response->assertOk();

    expect($response->streamedContent())->toContain('event: done')
        ->and($chatUrls)->toHaveCount(1)
        ->and($chatUrls[0])->toContain('openrouter.ai/api/v1/chat/completions');
});

it('fails clearly when every model returns an empty answer', function () {
    $user = User::factory()->create();
    chatStreamProvider($user);
    $conversation = chatStreamConversation($user, 'gemini-2.5-flash');

    Http::fake(function ($request) {
        if (str_contains($request->url(), '/models')) {
            return Http::response([
                'data' => [
                    ['id' => 'models/gemini-2.5-flash'],
                    ['id' => 'models/gemini-2.5-flash-lite'],
                ],
            ]);
        }

        return Http::response(
            chatStreamBody([], 'stop'),
            200,
            ['Content-Type' => 'text/event-stream'],
        );
    });

    $response = $this->actingAs($user)->post(route('chat.stream', $conversation), [
        'message' => 'Halo',
    ]);

    $response->assertOk();

    $content = $response->streamedContent();

    expect($content)->toContain('event: error');
    expect($content)->toContain('Provider tidak mengirim jawaban');
    expect($conversation->fresh()->status)->toBe('error');
});
