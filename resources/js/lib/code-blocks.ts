import hljs from 'highlight.js/lib/common';

export type ContentPart = { type: 'text' | 'code'; content: string; language: string };

const ALIASES: Record<string, string> = {
    js: 'javascript',
    jsx: 'javascript',
    mjs: 'javascript',
    cjs: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    py: 'python',
    sh: 'bash',
    shell: 'bash',
    zsh: 'bash',
    console: 'bash',
    html: 'xml',
    htm: 'xml',
    xhtml: 'xml',
    svg: 'xml',
    vue: 'xml',
    yml: 'yaml',
    jsonc: 'json',
    md: 'markdown',
    mysql: 'sql',
    pgsql: 'sql',
    postgres: 'sql',
};

/**
 * Menorotkan kode ke HTML ber-span kelas highlight.js, atau null bila bahasanya
 * tidak dikenali (blok lalu dirender sebagai teks biasa).
 */
export function highlightCode(code: string, language: string): string | null {
    const requested = language.trim().toLowerCase();
    const name = ALIASES[requested] ?? requested;

    if (name === '' || name === 'kode' || !hljs.getLanguage(name)) {
        return null;
    }

    try {
        return hljs.highlight(code, { language: name, ignoreIllegals: true }).value;
    } catch {
        return null;
    }
}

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

/**
 * Pratinjau menjalankan HTML/JS buatan model. Sandbox iframe tidak memblokir
 * permintaan jaringan, jadi CSP ini menutup jalur exfiltrasi data. Hanya
 * CDN Tailwind dan Google Fonts yang diizinkan karena model sering memakainya
 * untuk styling; origin lain tetap diblokir.
 */
const PREVIEW_CSP =
    "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; img-src data: blob:; font-src https://fonts.gstatic.com data:; media-src data: blob:; script-src 'unsafe-inline' https://cdn.tailwindcss.com; connect-src 'none'; form-action 'none'; base-uri 'none'";

function withPreviewCsp(document: string): string {
    const meta = `<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}" />`;

    if (/<head[^>]*>/i.test(document)) {
        return document.replace(/<head[^>]*>/i, (match) => `${match}\n${meta}`);
    }

    if (/<html[^>]*>/i.test(document)) {
        return document.replace(/<html[^>]*>/i, (match) => `${match}\n<head>${meta}</head>`);
    }

    return `${meta}\n${document}`;
}

export function htmlDocument(code: string): string {
    const trimmed = code.trimStart().toLowerCase();

    if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html')) {
        return withPreviewCsp(code);
    }

    return withPreviewCsp([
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
    ].join('\n'));
}
