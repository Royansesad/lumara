import { csrfHeaders } from '@/lib/api';

export type Attachment = {
    name: string;
    size: number;
    content: string;
    truncated: boolean;
};

/** Batas karakter per berkas agar satu pesan tetap masuk akal untuk model. */
export const MAX_ATTACHMENT_CHARS = 120_000;

const TEXT_MIME_TYPES = new Set([
    'application/json',
    'application/xml',
    'application/x-yaml',
    'application/yaml',
    'application/javascript',
    'application/x-httpd-php',
    'application/sql',
]);

const TEXT_EXTENSIONS = new Set([
    'txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'jsonc', 'xml', 'yaml', 'yml',
    'html', 'htm', 'css', 'scss', 'sass', 'less', 'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx',
    'php', 'py', 'rb', 'go', 'rs', 'java', 'kt', 'swift', 'c', 'h', 'cpp', 'hpp', 'cs',
    'sql', 'sh', 'bash', 'zsh', 'env', 'ini', 'toml', 'log', 'vue', 'svelte', 'astro', 'blade', 'twig', 'conf',
]);

const LANGUAGE_BY_EXTENSION: Record<string, string> = {
    php: 'php',
    py: 'python',
    js: 'javascript',
    mjs: 'javascript',
    cjs: 'javascript',
    jsx: 'jsx',
    ts: 'typescript',
    tsx: 'tsx',
    json: 'json',
    jsonc: 'json',
    md: 'markdown',
    markdown: 'markdown',
    csv: 'csv',
    tsv: 'csv',
    html: 'html',
    htm: 'html',
    css: 'css',
    scss: 'scss',
    sql: 'sql',
    sh: 'bash',
    bash: 'bash',
    zsh: 'bash',
    yml: 'yaml',
    yaml: 'yaml',
    xml: 'xml',
    vue: 'vue',
    svelte: 'svelte',
    go: 'go',
    rs: 'rust',
    java: 'java',
    rb: 'ruby',
    cs: 'csharp',
    kt: 'kotlin',
    swift: 'swift',
    c: 'c',
    h: 'c',
    cpp: 'cpp',
};

function extensionOf(name: string): string {
    const parts = name.toLowerCase().split('.');

    return parts.length > 1 ? (parts.pop() ?? '') : '';
}

const SERVER_EXTENSIONS = new Set(['docx', 'pdf']);

export function isSupportedFile(file: File): boolean {
    if (file.type.startsWith('text/') || TEXT_MIME_TYPES.has(file.type)) {
        return true;
    }

    const extension = extensionOf(file.name);

    return TEXT_EXTENSIONS.has(extension) || SERVER_EXTENSIONS.has(extension);
}

export function formatSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function readOnServer(file: File): Promise<Attachment> {
    const form = new FormData();
    form.append('file', file);

    const response = await fetch('/api/lampiran', {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...csrfHeaders() },
        credentials: 'same-origin',
        body: form,
    });

    const payload = (await response.json().catch(() => ({}))) as { name?: string; content?: string; truncated?: boolean; message?: string };

    if (!response.ok) {
        throw new Error(payload.message ?? 'Berkas gagal dibaca di server.');
    }

    return {
        name: payload.name ?? file.name,
        size: file.size,
        content: payload.content ?? '',
        truncated: Boolean(payload.truncated),
    };
}

export async function readAttachment(file: File): Promise<Attachment> {
    const extension = extensionOf(file.name);

    // Dokumen biner dan berkas besar diekstrak di server (DOCX/teks besar).
    if (SERVER_EXTENSIONS.has(extension) || file.size > 1_000_000) {
        return readOnServer(file);
    }

    const text = await file.text();
    const truncated = text.length > MAX_ATTACHMENT_CHARS;

    return {
        name: file.name,
        size: file.size,
        truncated,
        content: truncated
            ? `${text.slice(0, MAX_ATTACHMENT_CHARS)}\n… (dipotong karena melebihi ${MAX_ATTACHMENT_CHARS.toLocaleString('id-ID')} karakter)`
            : text,
    };
}

/**
 * Menyatukan teks pengguna dengan isi berkas sebagai blok kode berlabel,
 * sehingga model menerima konteks berkas dan riwayat percakapan tetap utuh.
 */
export function buildPrompt(text: string, attachments: Attachment[]): string {
    const body = text.trim();

    if (attachments.length === 0) {
        return body;
    }

    const blocks = attachments.map((attachment) => {
        const fence = LANGUAGE_BY_EXTENSION[extensionOf(attachment.name)] ?? '';

        return `Lampiran: ${attachment.name}\n\`\`\`${fence}\n${attachment.content.replace(/\n+$/, '')}\n\`\`\``;
    });

    return [body, ...blocks].filter((part) => part !== '').join('\n\n');
}
