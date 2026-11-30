<?php

namespace Database\Seeders;

use App\Models\AiRequest;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DemoUsageSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::query()->where('email', 'demo@lumara.ai')->first();

        if (! $user instanceof User) {
            return;
        }

        if (! AiRequest::query()->where('user_id', $user->id)->exists()) {
            $models = ['gpt-4o-mini', 'gpt-4o', 'gpt-image-1', 'anthropic/claude-sonnet-4'];
            $rows = [];

            for ($i = 0; $i < 96; $i++) {
                $tokensIn = 320 + ($i * 37) % 1800;
                $tokensOut = 480 + ($i * 53) % 2600;
                $model = $models[$i % count($models)];
                $createdAt = now()->subDays($i % 14)->subMinutes($i * 11);

                $rows[] = [
                    'user_id' => $user->id,
                    'model_slug' => $model,
                    'preset' => str_contains($model, '/') ? 'openrouter' : 'openai',
                    'kind' => $model === 'gpt-image-1' ? 'image' : 'chat',
                    'tokens_in' => $tokensIn,
                    'tokens_out' => $tokensOut,
                    'cost' => round(($tokensIn / 1000) * 2.4 + ($tokensOut / 1000) * 9.6, 2),
                    'latency_ms' => 620 + ($i * 91) % 2400,
                    'status' => $i % 19 === 0 ? 'error' : 'success',
                    'error' => $i % 19 === 0 ? 'Provider timeout setelah 30 detik.' : null,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ];
            }

            AiRequest::query()->insert($rows);
        }

        if ($user->notifications()->count() === 0) {
            $user->notifications()->createMany([
                ['id' => (string) Str::uuid(), 'type' => 'App\Notifications\UsageAlert', 'data' => ['title' => 'Kuota 80% terpakai', 'body' => 'Paket Enterprise Anda telah memakai 80% kuota token bulan ini.'], 'created_at' => now()->subHours(2), 'updated_at' => now()->subHours(2)],
                ['id' => (string) Str::uuid(), 'type' => 'App\Notifications\ModelUpdate', 'data' => ['title' => 'Model Lumara Omni v2.6 aktif', 'body' => 'Model penalaran terbaru tersedia untuk semua paket Pro dan Enterprise.'], 'created_at' => now()->subDay(), 'updated_at' => now()->subDay()],
            ]);
        }
    }
}
