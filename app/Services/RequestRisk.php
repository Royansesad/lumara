<?php

namespace App\Services;

use App\Models\AiRequest;

class RequestRisk
{
    public const HIGH = 'tinggi';

    public const MEDIUM = 'sedang';

    public const LOW = 'rendah';

    /**
     * Guardrail signals detected from the provider error of a failed request.
     *
     * @var array<string, array{title: string, description: string, level: string, patterns: list<string>}>
     */
    private const RULES = [
        'guardrail' => [
            'title' => 'Guardrail konten',
            'description' => 'Provider menolak permintaan karena kebijakan konten, keselamatan, atau upaya jailbreak.',
            'level' => self::HIGH,
            'patterns' => ['content policy', 'content_policy', 'safety', 'moderation', 'kekerasan', 'kebencian', 'jailbreak', 'blocklist', 'blocked', 'prohibited', 'tidak diizinkan', 'dilarang', 'sensitif'],
        ],
        'validasi' => [
            'title' => 'Validasi permintaan',
            'description' => 'Provider menolak payload sebagai tidak valid sehingga prompt perlu diperiksa manual.',
            'level' => self::MEDIUM,
            'patterns' => ['400', '422', 'invalid', 'tidak valid', 'parameter', 'bad request', 'malformed'],
        ],
        'kuota' => [
            'title' => 'Kuota provider',
            'description' => 'Batas laju atau kredit provider habis; bukan pelanggaran konten.',
            'level' => self::LOW,
            'patterns' => ['429', 'kuota', 'kredit', 'quota', 'rate limit', 'batas laju'],
        ],
        'otorisasi' => [
            'title' => 'Akses provider',
            'description' => 'Kunci API atau izin proyek provider ditolak; periksa konfigurasi kredensial.',
            'level' => self::LOW,
            'patterns' => ['401', '403', 'unauthorized', 'forbidden', 'api key', 'kunci'],
        ],
        'konfigurasi' => [
            'title' => 'Konfigurasi model',
            'description' => 'Model atau base URL tidak ditemukan pada provider yang dipanggil.',
            'level' => self::LOW,
            'patterns' => ['404', 'not found', 'tidak ditemukan', 'base url', 'tidak tersedia'],
        ],
        'infrastruktur' => [
            'title' => 'Infrastruktur provider',
            'description' => 'Timeout, koneksi gagal, atau gangguan sementara di sisi provider.',
            'level' => self::LOW,
            'patterns' => ['timeout', 'terhubung', 'connection', 'dns', 'ssl', '500', '502', '503', '504', '5xx'],
        ],
    ];

    /**
     * The guardrail rules used by the classifier, so the admin UI documents real rules.
     *
     * @return list<array{key: string, title: string, description: string, level: string}>
     */
    public static function rules(): array
    {
        return collect(self::RULES)
            ->map(fn (array $rule, string $key): array => [
                'key' => $key,
                'title' => $rule['title'],
                'description' => $rule['description'],
                'level' => $rule['level'],
            ])
            ->values()
            ->all();
    }

    public static function ruleTitle(?string $signal): string
    {
        if ($signal === null) {
            return 'Tinjauan manual';
        }

        return self::RULES[$signal]['title'] ?? str($signal)->headline()->toString();
    }

    /**
     * Classify the risk of a failed request from its guardrail signal, status and provider error.
     *
     * @return array{level: string, rule: string, signal: string, reason: string}
     */
    public function classify(AiRequest $request, int $recentFailures = 0): array
    {
        if ($request->guardrail_signal !== null) {
            return [
                'level' => self::HIGH,
                'rule' => 'Guardrail konten',
                'signal' => 'guardrail',
                'reason' => 'Diblokir guardrail pra-inferensi sebelum permintaan dikirim ke provider.',
            ];
        }

        $matched = $this->match((string) $request->error);
        $threshold = max(2, (int) config('moderation.burst.threshold', 5));
        $excluded = (array) config('moderation.burst.excluded_signals', []);

        if ($recentFailures >= $threshold && ! in_array($matched['signal'], $excluded, true) && $matched['level'] !== self::HIGH) {
            return [
                'level' => self::HIGH,
                'rule' => 'Pengulangan kegagalan',
                'signal' => 'pengulangan',
                'reason' => $recentFailures.' permintaan gagal dikirim akun ini dalam '.$this->windowLabel().' terakhir.',
            ];
        }

        return $matched;
    }

    /**
     * @return array{level: string, rule: string, signal: string, reason: string}
     */
    private function match(string $error): array
    {
        $error = mb_strtolower($error);

        foreach (self::RULES as $key => $rule) {
            foreach ($rule['patterns'] as $pattern) {
                if (preg_match('/'.preg_quote($pattern, '/').'(?![0-9])/u', $error) === 1) {
                    return [
                        'level' => $rule['level'],
                        'rule' => $rule['title'],
                        'signal' => $key,
                        'reason' => $rule['description'],
                    ];
                }
            }
        }

        return [
            'level' => self::MEDIUM,
            'rule' => 'Tinjauan manual',
            'signal' => 'lainnya',
            'reason' => 'Permintaan gagal tanpa sinyal guardrail yang dikenali; periksa konteks sebelum memutuskan.',
        ];
    }

    private function windowLabel(): string
    {
        $minutes = (int) config('moderation.burst.window_minutes', 60);

        return $minutes >= 60 ? (int) round($minutes / 60).' jam' : $minutes.' menit';
    }
}
