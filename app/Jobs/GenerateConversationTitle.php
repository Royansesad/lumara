<?php

namespace App\Jobs;

use App\Models\Conversation;
use App\Services\Ai\AiException;
use App\Services\Ai\AiManager;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;

class GenerateConversationTitle implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public function __construct(public int $conversationId) {}

    public function handle(AiManager $ai): void
    {
        $conversation = Conversation::query()->with('user')->find($this->conversationId);

        if (! $conversation instanceof Conversation || filled($conversation->meta['title_generated'] ?? null)) {
            return;
        }

        $prompt = $conversation->messages()->where('role', 'user')->value('content');

        if (blank($prompt)) {
            return;
        }

        try {
            $client = $ai->clientFor($conversation->user);
            $model = $conversation->model_slug ?: $ai->defaultModel($conversation->user);

            $result = $client->chat([
                ['role' => 'system', 'content' => 'Ringkas percakapan pengguna menjadi judul 3-6 kata dalam Bahasa Indonesia. Balas hanya judulnya, tanpa tanda kutip.'],
                ['role' => 'user', 'content' => str($prompt)->limit(600)->toString()],
            ], $model, ['max_tokens' => 40, 'temperature' => 0.3]);

            $title = trim((string) $result['content']);

            if ($title !== '') {
                $conversation->update([
                    'title' => str($title)->limit(70)->toString(),
                    'meta' => array_merge($conversation->meta ?? [], ['title_generated' => true]),
                ]);
            }
        } catch (AiException $exception) {
            Log::info('Lumara: gagal membuat judul otomatis.', ['error' => $exception->getMessage()]);
        }
    }
}
