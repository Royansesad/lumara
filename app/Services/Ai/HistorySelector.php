<?php

namespace App\Services\Ai;

/**
 * Memilih riwayat percakapan yang dikirim ke model dalam batas token.
 *
 * Pesan terbaru selalu diikutkan. Bila satu pesan (misalnya jawaban panjang
 * berisi kode) melebihi anggaran, isinya dipotong bagian tengahnya dan sisa
 * anggaran tetap dipakai untuk pesan lama yang pendek, sehingga model tidak
 * kehilangan konteks percakapan hanya karena satu jawaban panjang.
 */
class HistorySelector
{
    /** Asumsi context window bila endpoint tidak melaporkan ukurannya. */
    public const FALLBACK_CONTEXT_WINDOW = 32000;

    public const MAX_OUTPUT_TOKENS = 16384;

    public const FALLBACK_OUTPUT_TOKENS = 8192;

    private const MIN_INPUT_BUDGET = 2048;

    public const FALLBACK_INPUT_BUDGET = 16665;

    private const MIN_MESSAGE_TOKENS = 64;

    private const RESERVE_TOKENS = 200;

    private const TRUNCATION_MARKER = "\n\n[… bagian tengah pesan dipotong agar muat konteks …]\n\n";

    /**
     * @param  array<int, array{role: string, content: string}>  $history
     * @return array{messages: array<int, array{role: string, content: string}>, dropped: int, truncated: int}
     */
    public function select(array $history, int $budget = self::FALLBACK_INPUT_BUDGET): array
    {
        $messages = array_values($history);
        $selected = [];
        $remaining = max(1, $budget);
        $dropped = 0;
        $truncated = 0;

        foreach (array_reverse($messages, true) as $index => $message) {
            $cost = $this->estimateTokens($message['content']);

            if ($cost <= $remaining) {
                $selected[] = $message;
                $remaining -= $cost;

                continue;
            }

            $allowance = $this->allowanceFor($remaining, hasOlder: $index > 0);

            if ($allowance < self::MIN_MESSAGE_TOKENS) {
                $dropped++;

                continue;
            }

            $selected[] = [
                'role' => $message['role'],
                'content' => $this->truncate($message['content'], $allowance),
            ];
            $remaining -= $allowance;
            $truncated++;
        }

        return [
            'messages' => array_reverse($selected),
            'dropped' => $dropped,
            'truncated' => $truncated,
        ];
    }

    /**
     * Anggaran token untuk riwayat, mengikuti ukuran context window model.
     */
    public function inputBudget(?int $contextWindow): int
    {
        $context = $contextWindow ?? self::FALLBACK_CONTEXT_WINDOW;
        $available = $context - $this->maxOutputTokens($contextWindow);

        // Perkiraan token di aplikasi ini memakai ~4 karakter/token, sedangkan
        // kode bisa ~3 karakter/token. Sisakan ruang agar konteks tetap aman.
        return max(self::MIN_INPUT_BUDGET, (int) floor($available * 0.7));
    }

    /**
     * Jatah token keluaran: seperempat context window, maksimal 16k.
     */
    public function maxOutputTokens(?int $contextWindow): int
    {
        if ($contextWindow === null) {
            return self::FALLBACK_OUTPUT_TOKENS;
        }

        return max(2048, min(self::MAX_OUTPUT_TOKENS, intdiv($contextWindow, 4)));
    }

    private function allowanceFor(int $remaining, bool $hasOlder): int
    {
        if (! $hasOlder) {
            return $remaining;
        }

        // Sisakan sedikit ruang agar pesan/instruksi lama yang pendek tetap muat.
        return max(0, $remaining - min(self::RESERVE_TOKENS, intdiv($remaining, 4)));
    }

    private function truncate(string $content, int $tokens): string
    {
        $chars = max(0, $tokens * 4 - mb_strlen(self::TRUNCATION_MARKER));

        if (mb_strlen($content) <= $chars) {
            return $content;
        }

        $head = (int) floor($chars * 0.45);
        $tail = max(0, $chars - $head);

        return mb_substr($content, 0, $head).self::TRUNCATION_MARKER.mb_substr($content, -$tail);
    }

    private function estimateTokens(string $content): int
    {
        return max(1, (int) ceil(mb_strlen($content) / 4));
    }
}
