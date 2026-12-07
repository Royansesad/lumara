<?php

namespace App\Services\Moderation;

class PromptRedactor
{
    /**
     * Mask personal data and credentials before a prompt excerpt is stored.
     */
    public function excerpt(?string $prompt, ?int $limit = null): ?string
    {
        if ($prompt === null || trim($prompt) === '') {
            return null;
        }

        $limit ??= (int) config('moderation.preflight.excerpt_limit', 600);

        $masked = preg_replace([
            '/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/i',
            '/\b(?:\d[ \-]?){10,19}\b/',
            '/\b\d{16}\b/',
            '/\b(?:sk|pk|rk|ak|Bearer)[\-_ ][A-Za-z0-9_\-]{12,}/i',
        ], ['[email]', '[nomor]', '[nomor]', '[kunci]'], $prompt);

        $masked = trim((string) preg_replace('/\s+/', ' ', (string) $masked));

        if (mb_strlen($masked) > $limit) {
            $masked = mb_substr($masked, 0, $limit).'…';
        }

        return $masked;
    }
}
