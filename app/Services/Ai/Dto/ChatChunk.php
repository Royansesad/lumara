<?php

namespace App\Services\Ai\Dto;

class ChatChunk
{
    public function __construct(
        public string $delta,
        public bool $done = false,
        public ?string $finishReason = null,
    ) {}
}
