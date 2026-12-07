<?php

namespace App\Services\Ai;

use App\Models\AiRequest;
use App\Models\User;

class UsageRecorder
{
    public function record(
        User $user,
        ?int $providerId,
        string $preset,
        ?string $modelSlug,
        int $tokensIn,
        int $tokensOut,
        float $cost,
        ?int $latencyMs = null,
        string $kind = 'chat',
        string $status = 'success',
        ?string $error = null,
        ?string $promptExcerpt = null,
        ?string $guardrailSignal = null,
        ?int $apiTokenId = null,
    ): AiRequest {
        return AiRequest::create([
            'user_id' => $user->id,
            'ai_provider_id' => $providerId,
            'model_slug' => $modelSlug,
            'preset' => $preset,
            'kind' => $kind,
            'tokens_in' => $tokensIn,
            'tokens_out' => $tokensOut,
            'cost' => $cost,
            'latency_ms' => $latencyMs,
            'status' => $status,
            'error' => $error,
            'prompt_excerpt' => $promptExcerpt,
            'guardrail_signal' => $guardrailSignal,
            'api_token_id' => $apiTokenId,
        ]);
    }
}
