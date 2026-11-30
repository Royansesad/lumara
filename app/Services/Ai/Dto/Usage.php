<?php

namespace App\Services\Ai\Dto;

class Usage
{
    public function __construct(
        public int $promptTokens = 0,
        public int $completionTokens = 0,
    ) {}

    public function total(): int
    {
        return $this->promptTokens + $this->completionTokens;
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public static function fromPayload(array $payload): self
    {
        return new self(
            (int) ($payload['prompt_tokens'] ?? 0),
            (int) ($payload['completion_tokens'] ?? 0),
        );
    }
}
