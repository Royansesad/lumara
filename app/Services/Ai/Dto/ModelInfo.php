<?php

namespace App\Services\Ai\Dto;

class ModelInfo
{
    public function __construct(
        public string $id,
        public string $label,
        public string $kind = 'chat',
        public ?int $contextWindow = null,
    ) {}

    /**
     * @return array{id: string, label: string, kind: string, contextWindow: int|null}
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'label' => $this->label,
            'kind' => $this->kind,
            'contextWindow' => $this->contextWindow,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public static function fromArray(array $data): self
    {
        return new self(
            id: (string) ($data['id'] ?? ''),
            label: (string) ($data['label'] ?? ''),
            kind: (string) ($data['kind'] ?? 'chat'),
            contextWindow: isset($data['contextWindow']) ? (int) $data['contextWindow'] : null,
        );
    }
}
