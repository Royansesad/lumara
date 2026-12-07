<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Guardrail pra-inferensi
    |--------------------------------------------------------------------------
    |
    | Permintaan chat dipindai sebelum dikirim ke provider. Prompt yang cocok
    | dengan aturan aktif ditolak dan dicatat ke antrean moderasi.
    |
    */
    'preflight' => [
        'enabled' => filter_var(env('MODERATION_PREFLIGHT', true), FILTER_VALIDATE_BOOLEAN),
        'excerpt_limit' => 600,
        'retention_days' => (int) env('MODERATION_RETENTION_DAYS', 90),
    ],

    /*
    |--------------------------------------------------------------------------
    | Pengulangan kegagalan
    |--------------------------------------------------------------------------
    |
    | Ambang eskalasi dibuat konfigurabel agar klien yang melakukan retry
    | normal tidak langsung diberi label risiko tinggi. Sinyal operasional
    | (kuota, infrastruktur) tidak pernah ikut dieskalasi.
    |
    */
    'burst' => [
        'threshold' => (int) env('MODERATION_BURST_THRESHOLD', 5),
        'window_minutes' => (int) env('MODERATION_BURST_WINDOW', 60),
        'excluded_signals' => ['kuota', 'infrastruktur', 'otorisasi', 'konfigurasi'],
    ],

    /*
    |--------------------------------------------------------------------------
    | SLA tinjauan
    |--------------------------------------------------------------------------
    */
    'sla_hours' => (int) env('MODERATION_SLA_HOURS', 24),
];
