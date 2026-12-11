<?php

namespace App\Services\Ai;

use App\Models\UserPreference;

/**
 * Menyusun system prompt dari mode percakapan dan preferensi AI pengguna
 * (gaya jawaban, referensi, dan format output).
 */
class SystemPrompt
{
    public const MODES = [
        'menulis' => 'Anda adalah asisten menulis Lumara. Jawab dalam Bahasa Indonesia yang rapi, terstruktur, dan siap pakai.',
        'pemrograman' => 'Anda adalah asisten rekayasa perangkat lunak Lumara. Berikan kode yang benar, jelaskan keputusan teknis, dan gunakan blok kode dengan bahasa yang tepat.',
        'edukasi' => 'Anda adalah tutor Lumara. Jelaskan konsep sulit dengan analogi sederhana dan langkah bertahap.',
        'gambar' => 'Anda adalah direktur seni Lumara. Bantu pengguna menyusun prompt visual yang detail, termasuk gaya, komposisi, dan pencahayaan.',
    ];

    /**
     * Aturan untuk permintaan pembuatan website. Tanpa ini model sering
     * memakai nama, merek, dan tema Lumara sendiri sebagai isi halaman,
     * bukan brief pengguna.
     */
    public const WEB_GUIDELINE = 'Jika pengguna meminta website, halaman, atau antarmuka: ikuti brief pengguna. Pakai merek, konten, warna, dan gaya yang mereka sebutkan. Jangan memakai nama, merek, atau tema Lumara pada hasil buatan pengguna kecuali mereka memintanya. Tulis satu berkas HTML mandiri dengan CSS dan JavaScript di dalam berkas itu, lengkap dan siap dibuka di browser.';

    public const STYLES = [
        'ringkas' => 'Gaya jawaban: ringkas dan langsung ke inti. Hindari pengantar panjang, utamakan poin yang bisa langsung dieksekusi.',
        'eksploratif' => 'Gaya jawaban: eksploratif dan rinci. Uraikan langkah demi langkah, beri konteks, dan sertakan penalaran analitis yang relevan.',
        'kode' => 'Gaya jawaban: teknis. Fokus pada blok kode dan langkah teknis; hindari basa-basi dan penjelasan yang tidak diminta.',
    ];

    public function build(string $mode, ?UserPreference $preference = null): string
    {
        $lines = [self::MODES[$mode] ?? self::MODES['menulis']];
        $style = $preference instanceof UserPreference ? $preference->answer_style : 'ringkas';

        $lines[] = self::STYLES[$style] ?? self::STYLES['ringkas'];
        $lines[] = self::WEB_GUIDELINE;

        $includeReferences = $preference instanceof UserPreference ? $preference->include_references : true;
        $formatOutput = $preference instanceof UserPreference ? $preference->format_output : true;

        if ($includeReferences) {
            $lines[] = 'Sertakan rujukan sumber data yang relevan dan perkiraan tingkat keyakinan (confidence score) untuk klaim faktual.';
        }

        if ($formatOutput) {
            $lines[] = 'Gunakan Markdown untuk struktur, tabel, dan blok kode, serta tulis rumus matematika dalam LaTeX agar bisa dirender MathJax.';
        }

        return implode("\n", $lines);
    }
}
