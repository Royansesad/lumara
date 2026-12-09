<?php

namespace App\Services\Ai;

use App\Services\Ai\Dto\ProviderCredentials;

/**
 * Memilih handler yang tepat untuk sebuah provider. Preset yang hanya berbeda
 * di base URL (Groq, DeepSeek, Mistral, xAI, Together) memakai handler
 * OpenAI-compatible; provider dengan API sendiri punya handler tersendiri.
 */
class AiClientFactory
{
    public function make(ProviderCredentials $credentials): OpenAiCompatibleClient
    {
        return match ($credentials->effectivePreset()) {
            'cloudflare' => new CloudflareWorkersAiClient($credentials),
            default => new OpenAiCompatibleClient($credentials),
        };
    }
}
