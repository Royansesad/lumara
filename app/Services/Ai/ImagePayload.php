<?php

namespace App\Services\Ai;

/**
 * Helper murni (tanpa dependensi framework) untuk memproses data gambar dari provider
 * dan memilih parameter yang sesuai dengan model.
 */
final class ImagePayload
{
    /**
     * Ubah base64 mentah atau data URL (data:image/png;base64,...) menjadi byte gambar.
     *
     * @return string|null null bila bukan base64 yang valid atau hasilnya kosong
     */
    public static function decode(string $payload): ?string
    {
        $payload = trim($payload);

        if (str_starts_with($payload, 'data:')) {
            $comma = strpos($payload, ',');

            if ($comma === false) {
                return null;
            }

            $payload = substr($payload, $comma + 1);
        }

        // Sebagian provider membungkus base64 per baris atau memakai varian URL-safe.
        $payload = strtr((string) preg_replace('/\s+/', '', $payload), '-_', '+/');

        if ($payload === '') {
            return null;
        }

        $binary = base64_decode($payload, true);

        return $binary === false || $binary === '' ? null : $binary;
    }

    /**
     * Ekstensi file berdasarkan magic bytes; png dipakai bila formatnya tidak dikenali.
     */
    public static function extension(string $binary): string
    {
        return match (true) {
            str_starts_with($binary, "\x89PNG") => 'png',
            str_starts_with($binary, "\xFF\xD8\xFF") => 'jpg',
            str_starts_with($binary, 'GIF8') => 'gif',
            str_starts_with($binary, 'RIFF') && substr($binary, 8, 4) === 'WEBP' => 'webp',
            str_contains(substr($binary, 0, 256), '<svg') => 'svg',
            default => 'png',
        };
    }

    /**
     * SVG bisa memuat skrip. Berkas disimpan di disk publik, jadi SVG harus
     * ditolak agar tidak menjadi stored XSS saat dibuka dari domain aplikasi.
     */
    public static function isSvg(string $binary): bool
    {
        return str_contains(strtolower(substr($binary, 0, 512)), '<svg');
    }

    /**
     * Ukuran piksel yang diterima model. gpt-image-1 menerima 1024x1024, 1536x1024 dan 1024x1536,
     * sedangkan DALL·E 3 hanya 1024x1024, 1792x1024 dan 1024x1792 (DALL·E 2 hanya persegi).
     */
    public static function sizeFor(string $model, string $ratio): string
    {
        $model = strtolower($model);

        $orientation = match ($ratio) {
            '4:5', '9:16' => 'portrait',
            '16:9' => 'landscape',
            default => 'square',
        };

        if (str_contains($model, 'dall-e-3')) {
            return match ($orientation) {
                'portrait' => '1024x1792',
                'landscape' => '1792x1024',
                default => '1024x1024',
            };
        }

        if (str_contains($model, 'dall-e-2')) {
            return '1024x1024';
        }

        return match ($orientation) {
            'portrait' => '1024x1536',
            'landscape' => '1536x1024',
            default => '1024x1024',
        };
    }

    /**
     * Model yang hanya mampu membuat satu gambar per permintaan.
     */
    public static function supportsOnlyOneImage(string $model): bool
    {
        return str_contains(strtolower($model), 'dall-e-3');
    }

    /**
     * Apakah pesan error provider berarti "jumlah gambar (n) harus 1"?
     */
    public static function rejectsMultipleImages(string $message): bool
    {
        return (bool) preg_match(
            '/must be (exactly )?1\b|only supports n ?= ?1|parameter\(s\): n |expected a value <= 1|multiple candidates/i',
            $message,
        );
    }
}
