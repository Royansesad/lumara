export function formatNumber(value: number): string {
    return new Intl.NumberFormat('id-ID').format(value);
}

export function compactNumber(value: number): string {
    return new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function rupiah(value: number): string {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
}

export function percent(value: number): string {
    return `${Math.min(100, Math.max(0, Math.round(value)))}%`;
}

export function initials(name: string | null | undefined): string {
    if (!name) {
        return 'LA';
    }

    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('');
}

export function timeAgo(value: string | null | undefined): string {
    if (!value) {
        return '-';
    }

    const date = new Date(value);
    const diff = Date.now() - date.getTime();
    const minutes = Math.round(diff / 60000);

    if (minutes < 1) {
        return 'baru saja';
    }

    if (minutes < 60) {
        return `${minutes} menit lalu`;
    }

    const hours = Math.round(minutes / 60);

    if (hours < 24) {
        return `${hours} jam lalu`;
    }

    const days = Math.round(hours / 24);

    if (days < 30) {
        return `${days} hari lalu`;
    }

    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
