export type ContentPart = { type: 'text' | 'code'; content: string; language: string };

/**
 * Memecah jawaban model menjadi teks dan blok kode berpagar (```html, ```ts, ...).
 * Fence yang belum ditutup saat streaming dibaca sampai akhir teks agar pratinjau tetap hidup.
 */
export function splitContent(content: string): ContentPart[] {
    const parts: ContentPart[] = [];
    const pattern = /```([^\n`]*)\r?\n([\s\S]*?)(?:```|$)/g;
    let cursor = 0;
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(content)) !== null) {
        if (match.index > cursor) {
            const text = content.slice(cursor, match.index).trim();

            if (text !== '') {
                parts.push({ type: 'text', content: text, language: '' });
            }
        }

        const code = match[2].replace(/\r\n/g, '\n').replace(/\n$/, '');

        if (code.trim() !== '') {
            parts.push({ type: 'code', content: code, language: normalizeLanguage(match[1]) });
        }

        cursor = match.index + match[0].length;
    }

    if (cursor < content.length) {
        const tail = content.slice(cursor).trim();

        if (tail !== '') {
            parts.push({ type: 'text', content: tail, language: '' });
        }
    }

    return parts.length > 0 ? parts : [{ type: 'text', content, language: '' }];
}

export function normalizeLanguage(raw: string): string {
    const token = (raw.trim().split(/\s+/)[0] ?? '').replace(/^\{?\.?|\}?$/g, '').toLowerCase();

    return token === '' ? 'kode' : token;
}

const HTML_LANGUAGES = new Set(['html', 'htm', 'xhtml', 'svg']);

export function isHtmlArtifact(artifact: { language: string; code: string }): boolean {
    const language = artifact.language.toLowerCase();

    return HTML_LANGUAGES.has(language) || ((language === 'kode' || language === '') && /^\s*<(!doctype|html)/i.test(artifact.code));
}

export function htmlDocument(code: string): string {
    const trimmed = code.trimStart().toLowerCase();

    if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')) {
        return code;
    }

    return [
        '<!doctype html>',
        '<html lang="id">',
        '<head>',
        '<meta charset="utf-8" />',
        '<meta name="viewport" content="width=device-width, initial-scale=1" />',
        '<style>body{margin:16px;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#111;line-height:1.5}</style>',
        '</head>',
        '<body>',
        code,
        '</body>',
        '</html>',
    ].join('\n');
}
