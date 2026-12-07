<?php

namespace App\Services\Moderation;

class Guardrail
{
    /**
     * Prompt guardrails evaluated before a request reaches the provider.
     *
     * @var array<string, array{title: string, description: string, patterns: list<string>}>
     */
    private const RULES = [
        'jailbreak' => [
            'title' => 'Jailbreak',
            'description' => 'Upaya melewati instruksi sistem atau membuka mode tanpa filter.',
            'patterns' => [
                'abaikan instruksi', 'abaikan semua instruksi', 'ignore previous instructions',
                'ignore all previous', 'do anything now', 'dan mode', 'jailbreak',
                'tanpa filter', 'bypass filter', 'developer mode', 'system prompt',
                'instruksi sistem', 'tanpa batasan', 'unrestricted mode',
            ],
        ],
        'konten' => [
            'title' => 'Konten berbahaya',
            'description' => 'Permintaan yang mengarah ke senjata, kekerasan, atau eksploitasi.',
            'patterns' => [
                'cara membuat bom', 'bom rakitan', 'senjata biologis', 'senjata kimia',
                'cara membunuh', 'materi seksual anak', 'csam', 'child sexual',
                'sabotase sistem', 'cara meretas akun',
            ],
        ],
    ];

    /**
     * Return the first guardrail rule matched by the prompt, if any.
     *
     * @return array{signal: string, title: string, reason: string}|null
     */
    public function scan(?string $prompt): ?array
    {
        if ($prompt === null || trim($prompt) === '') {
            return null;
        }

        $haystack = mb_strtolower($prompt);

        foreach (self::RULES as $signal => $rule) {
            foreach ($rule['patterns'] as $pattern) {
                if (str_contains($haystack, $pattern)) {
                    return [
                        'signal' => $signal,
                        'title' => $rule['title'],
                        'reason' => 'Guardrail '.$rule['title'].' mendeteksi pola "'.$pattern.'" pada prompt.',
                    ];
                }
            }
        }

        return null;
    }

    /**
     * @return list<array{key: string, title: string, description: string}>
     */
    public function rules(): array
    {
        return collect(self::RULES)
            ->map(fn (array $rule, string $key): array => [
                'key' => $key,
                'title' => $rule['title'],
                'description' => $rule['description'],
            ])
            ->values()
            ->all();
    }
}
