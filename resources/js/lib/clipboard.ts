/**
 * Menyalin teks ke clipboard. Clipboard API hanya tersedia di secure context
 * (HTTPS atau localhost); pada HTTP biasa seperti lumara.test kita perlu
 * fallback agar tombol salin tidak melempar TypeError.
 */
export async function copyText(text: string): Promise<boolean> {
    if (text === '') {
        return false;
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);

            return true;
        } catch {
            // Izin clipboard bisa ditolak; lanjut ke fallback di bawah.
        }
    }

    if (typeof document === 'undefined') {
        return false;
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.width = '1px';
    textarea.style.height = '1px';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';

    document.body.appendChild(textarea);

    try {
        textarea.focus();
        textarea.select();
        textarea.setSelectionRange(0, text.length);

        return document.execCommand('copy');
    } catch {
        return false;
    } finally {
        textarea.remove();
    }
}
