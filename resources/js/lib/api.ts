function metaCsrfToken(): string {
    return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
}

function cookieCsrfToken(): string {
    const cookie = document.cookie.split('; ').find((item) => item.startsWith('XSRF-TOKEN='));

    return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : '';
}

/**
 * The XSRF-TOKEN cookie is refreshed on every response, while the meta tag
 * goes stale after the session token is regenerated (login, logout).
 */
export function csrfHeaders(): Record<string, string> {
    const cookieToken = cookieCsrfToken();

    if (cookieToken !== '') {
        return { 'X-XSRF-TOKEN': cookieToken };
    }

    return { 'X-CSRF-TOKEN': metaCsrfToken() };
}

function parsePayload(text: string): Record<string, unknown> {
    if (text === '') {
        return {};
    }

    try {
        return JSON.parse(text) as Record<string, unknown>;
    } catch {
        // Halaman galat HTML (mis. 419/500) bukan JSON; beri pesan umum saja.
        return {};
    }
}

function baseHeaders(): HeadersInit {
    return {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...csrfHeaders(),
    };
}

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
    const response = await fetch(url, {
        method,
        headers: baseHeaders(),
        credentials: 'same-origin',
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    const payload = parsePayload(await response.text());

    if (!response.ok) {
        const message =
            (payload.message as string | undefined) ??
            (response.status === 422 ? 'Data yang dikirim belum lengkap.' : 'Terjadi kesalahan pada server.');

        throw new ApiError(message, response.status);
    }

    return payload as T;
}

async function requestForm<T>(url: string, body: FormData): Promise<T> {
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            ...csrfHeaders(),
        },
        credentials: 'same-origin',
        body,
    });

    const payload = parsePayload(await response.text());

    if (!response.ok) {
        const message =
            (payload.message as string | undefined) ??
            (response.status === 422 ? 'Data yang dikirim belum lengkap.' : 'Terjadi kesalahan pada server.');

        throw new ApiError(message, response.status);
    }

    return payload as T;
}

export const api = {
    get: <T>(url: string) => request<T>('GET', url),
    post: <T>(url: string, body?: unknown) => request<T>('POST', url, body),
    postForm: <T>(url: string, body: FormData) => requestForm<T>(url, body),
    patch: <T>(url: string, body?: unknown) => request<T>('PATCH', url, body),
    del: <T>(url: string, body?: unknown) => request<T>('DELETE', url, body),
};

type StreamEvent = {
    delta?: string;
    message?: string;
    tokens?: number;
    title?: string;
    model?: string;
    partial?: boolean;
    dropped?: number;
    truncated?: number;
};

type DonePayload = { tokens: number; title: string; model?: string; dropped?: number; truncated?: number };

type StreamHandlers = {
    onDelta: (delta: string) => void;
    onDone: (payload: DonePayload) => void;
    onError: (message: string, partial?: boolean) => void;
    onFallback?: (payload: { message: string; model: string }) => void;
};

export async function streamChat(url: string, body: unknown, handlers: StreamHandlers): Promise<void> {
    let response: Response;

    try {
        response = await fetch(url, {
            method: 'POST',
            headers: { ...baseHeaders(), Accept: 'text/event-stream' },
            credentials: 'same-origin',
            body: JSON.stringify(body),
        });
    } catch {
        handlers.onError('Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.');
        return;
    }

    if (!response.ok || !response.body) {
        const payload = (await response.json().catch(() => ({}))) as { message?: string };
        handlers.onError(payload.message ?? 'Permintaan AI gagal dikirim.');
        return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    let finished = false;

    const handleEvent = (raw: string) => {
        const lines = raw.split('\n');
        let event = 'message';
        let data = '';

        for (const line of lines) {
            if (line.startsWith('event:')) {
                event = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
                data += line.slice(5).trim();
            }
        }

        if (data === '') {
            return;
        }

        let payload: StreamEvent;

        try {
            payload = JSON.parse(data) as StreamEvent;
        } catch {
            // Potongan event yang terbelah antar-chunk bukan kesalahan fatal.
            return;
        }

        if (event === 'fallback') {
            handlers.onFallback?.({ message: payload.message ?? '', model: payload.model ?? '' });
            return;
        }

        if (event === 'error') {
            finished = true;
            handlers.onError(payload.message ?? 'Provider AI menolak permintaan.', payload.partial === true);
            return;
        }

        if (event === 'done') {
            finished = true;
            handlers.onDone({
                tokens: payload.tokens ?? 0,
                title: payload.title ?? '',
                model: payload.model,
                dropped: payload.dropped,
                truncated: payload.truncated,
            });
            return;
        }

        if (payload.delta) {
            handlers.onDelta(payload.delta);
        }
    };

    while (true) {
        const { done, value } = await reader.read();

        if (done) {
            break;
        }

        buffer += decoder.decode(value, { stream: true });

        let boundary = buffer.indexOf('\n\n');

        while (boundary !== -1) {
            const raw = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);

            if (raw.trim() !== '' && !raw.startsWith(':')) {
                handleEvent(raw);
            }

            boundary = buffer.indexOf('\n\n');
        }
    }

    // Event terakhir bisa tiba tanpa pemisah \n\n penutup saat koneksi ditutup.
    if (buffer.trim() !== '') {
        handleEvent(buffer);
    }

    // Koneksi tertutup tanpa event done/error berarti jawaban tidak pernah
    // selesai. Jangan anggap sukses: pengguna harus tahu dan bisa mencoba lagi.
    if (!finished) {
        handlers.onError('Koneksi ke provider terputus sebelum jawaban selesai. Coba lagi.');
    }
}
