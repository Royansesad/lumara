<?php

namespace App\Http\Controllers\Ai;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use ZipArchive;

class AttachmentController extends Controller
{
    private const MAX_CHARS = 120000;

    private const TEXT_EXTENSIONS = [
        'txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'jsonc', 'xml', 'yaml', 'yml',
        'html', 'htm', 'css', 'scss', 'sass', 'less', 'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx',
        'php', 'py', 'rb', 'go', 'rs', 'java', 'kt', 'swift', 'c', 'h', 'cpp', 'hpp', 'cs',
        'sql', 'sh', 'bash', 'zsh', 'env', 'ini', 'toml', 'log', 'vue', 'svelte', 'blade', 'twig',
    ];

    public function __invoke(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'max:10240'],
        ]);

        $file = $request->file('file');

        if (! $file instanceof UploadedFile) {
            return response()->json(['message' => 'Berkas tidak terbaca.'], 422);
        }

        $extension = strtolower($file->getClientOriginalExtension());

        if ($extension === 'pdf') {
            return response()->json(['message' => 'PDF belum didukung. Ekspor ke DOCX atau tempel teksnya langsung.'], 422);
        }

        $content = $extension === 'docx'
            ? $this->docxText((string) $file->getRealPath())
            : $this->plainText($file, $extension);

        if ($content === null) {
            return response()->json(['message' => 'Jenis berkas belum didukung untuk dibaca di server.'], 422);
        }

        $truncated = mb_strlen($content) > self::MAX_CHARS;

        return response()->json([
            'name' => $file->getClientOriginalName(),
            'content' => $truncated ? mb_substr($content, 0, self::MAX_CHARS) : $content,
            'truncated' => $truncated,
        ]);
    }

    private function plainText(UploadedFile $file, string $extension): ?string
    {
        if (! in_array($extension, self::TEXT_EXTENSIONS, true)) {
            return null;
        }

        $raw = (string) file_get_contents((string) $file->getRealPath());

        if (! mb_check_encoding($raw, 'UTF-8')) {
            return null;
        }

        return $raw;
    }

    private function docxText(string $path): ?string
    {
        $zip = new ZipArchive;

        if ($zip->open($path) !== true) {
            return null;
        }

        // Berkas ZIP bisa mengekspansi jauh lebih besar dari ukurannya; batasi
        // XML utama agar unggahan kecil tidak menghabiskan memori.
        $stat = $zip->statName('word/document.xml');

        if ($stat === false || (int) $stat['size'] > 5 * 1024 * 1024) {
            $zip->close();

            return null;
        }

        $xml = $zip->getFromName('word/document.xml');
        $zip->close();

        if (! is_string($xml)) {
            return null;
        }

        $withBreaks = str_replace(['</w:p>', '<w:br/>', '<w:tab/>'], ["\n", "\n", "\t"], $xml);

        return trim(html_entity_decode(strip_tags($withBreaks), ENT_QUOTES | ENT_XML1, 'UTF-8'));
    }
}
