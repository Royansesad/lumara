<?php

namespace App\Services\Ai\Dto;

use App\Models\AiProvider;

class ProviderCredentials
{
    public function __construct(
        public ?int $providerId,
        public string $name,
        public string $preset,
        public string $baseUrl,
        public string $apiKey,
        public bool $isPlatform = false,
    ) {}

    public function modelsUrl(): string
    {
        return rtrim($this->baseUrl, '/').'/models';
    }

    /**
     * Preset efektif setelah mempertimbangkan base URL, bukan hanya kolom preset.
     */
    public function effectivePreset(): string
    {
        return AiProvider::effectivePreset($this->preset, $this->baseUrl);
    }
}
