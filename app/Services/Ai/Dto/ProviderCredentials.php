<?php

namespace App\Services\Ai\Dto;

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
}
