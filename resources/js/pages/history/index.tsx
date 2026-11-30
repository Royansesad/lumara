import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ChevronDown,
    Clock,
    Code2,
    Download,
    Image as ImageIcon,
    MoreVertical,
    PenLine,
    Search,
    Sparkles,
    Star,
    Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type Row = {
    uuid: string;
    title: string;
    mode: string;
    status: string;
    model_slug: string | null;
    tokens: number;
    is_favorite: boolean;
    created_at: string | null;
    updated_at: string | null;
};

type Paginated = {
    data: Row[];
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
    total: number;
};

const filters = [
    { key: 'all', label: 'Semua Aktivitas' },
    { key: 'menulis', label: 'Teks & Chat' },
    { key: 'gambar', label: 'Generasi Gambar' },
    { key: 'sketsa', label: 'Sketsa ke Visual' },
    { key: 'pemrograman', label: 'Pemrograman & SQL' },
];

function dayGroups(rows: Row[]) {
    const groups: { label: string; items: Row[] }[] = [];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const buckets: Record<string, Row[]> = {};

    rows.forEach((row) => {
        const date = new Date(row.updated_at ?? row.created_at ?? now.toISOString());
        const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
        const diff = Math.round((today - day) / 86_400_000);

        const label =
            diff <= 0
                ? `Hari Ini — ${date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`
                : diff === 1
                    ? `Kemarin — ${date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`
                    : diff <= 7
                        ? 'Minggu Lalu'
                        : 'Lebih Lama';

        buckets[label] = buckets[label] ?? [];
        buckets[label].push(row);
    });

    Object.entries(buckets).forEach(([label, items]) => groups.push({ label, items }));

    return groups;
}

export default function HistoryIndex({
    conversations,
    stats,
    filters: applied,
}: {
    conversations: Paginated;
    stats: { sessions: number; tokens: number; images: number };
    filters?: { q?: string };
}) {
    const [query, setQuery] = useState(applied?.q ?? '');
    const [filter, setFilter] = useState('all');
    const [selected, setSelected] = useState<string[]>([]);
    const [deleting, setDeleting] = useState(false);

    const rows = useMemo(
        () =>
            conversations.data.filter((row) => {
                if (filter === 'all') {
                    return true;
                }

                if (filter === 'sketsa') {
                    return row.title.toLowerCase().includes('sketsa');
                }

                return row.mode === filter;
            }),
        [conversations.data, filter],
    );

    const groups = useMemo(() => dayGroups(rows), [rows]);

    const toggle = (uuid: string) => {
        setSelected((current) => (current.includes(uuid) ? current.filter((item) => item !== uuid) : [...current, uuid]));
    };

    const submitSearch = () => {
        router.get('/riwayat', { q: query }, { preserveState: true, preserveScroll: true });
    };

    const removeHistory = async () => {
        const usingSelection = selected.length > 0;
        const scope = usingSelection ? `${selected.length} riwayat terpilih` : 'seluruh riwayat lebih lama dari 30 hari';

        if (!window.confirm(`Hapus ${scope}? Tindakan ini permanen.`)) {
            return;
        }

        setDeleting(true);

        try {
            const result = await api.del<{ deleted: number }>(
                '/riwayat',
                usingSelection ? { uuids: selected } : { before: new Date(Date.now() - 30 * 86_400_000).toISOString() },
            );

            setSelected([]);
            toast.success(`${result.deleted} riwayat dihapus.`);
            router.reload();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal menghapus riwayat.');
        } finally {
            setDeleting(false);
        }
    };

    return (
        <>
            <Head title="Riwayat" />
            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="text-[10px] text-muted-foreground">
                            <span className="rounded bg-violet-soft px-1.5 py-0.5 font-medium text-accent-foreground">Log Workspace</span>
                            <span className="mx-1.5">·</span>
                            Sinkronisasi Cloud Real-Time
                        </p>
                        <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.035em] lg:text-[36px]">Riwayat Aktivitas & Prompt</h1>
                        <p className="mt-1.5 max-w-xl text-[12.5px] leading-6 text-muted-foreground">
                            Telusuri, filter, dan buka kembali percakapan, generasi gambar, dan skrip yang pernah dibuat dalam alur kerja Lumara AI.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <a href="/riwayat/ekspor" className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-[11px] font-medium">
                            <ArrowDownToLine className="size-3.5" />
                            Ekspor Riwayat
                        </a>
                        <button
                            type="button"
                            onClick={() => void removeHistory()}
                            disabled={deleting}
                            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-destructive disabled:opacity-50"
                        >
                            <Trash2 className="size-3.5" />
                            {deleting ? 'Menghapus...' : selected.length > 0 ? `Hapus Terpilih (${selected.length})` : 'Hapus Riwayat Lama'}
                        </button>
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                    <div className="flex items-start justify-between rounded-[16px] border border-border bg-card p-4">
                        <div>
                            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Total Sesi Dibuat</p>
                            <p className="mt-1 text-[24px] font-semibold leading-none">{formatNumber(stats.sessions)} <span className="text-[10px] font-normal text-muted-foreground">Sesi</span></p>
                            <p className="mt-2 text-[9.5px] text-emerald-600">↗ +12 minggu ini</p>
                        </div>
                        <span className="grid size-9 place-items-center rounded-xl bg-peach"><PenLine className="size-4 text-amber-700" /></span>
                    </div>
                    <div className="flex items-start justify-between rounded-[16px] border border-border bg-card p-4">
                        <div>
                            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Konsumsi Token</p>
                            <p className="mt-1 text-[24px] font-semibold leading-none">{formatNumber(stats.tokens)} <span className="text-[10px] font-normal text-muted-foreground">Token</span></p>
                            <p className="mt-2 text-[9.5px] text-accent-foreground">⚡ Hemat 18% dari cache</p>
                        </div>
                        <span className="grid size-9 place-items-center rounded-xl bg-secondary"><Code2 className="size-4 text-foreground/60" /></span>
                    </div>
                    <div className="flex items-start justify-between rounded-[16px] border border-border bg-card p-4">
                        <div>
                            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Aset Visual Tercipta</p>
                            <p className="mt-1 text-[24px] font-semibold leading-none">{formatNumber(stats.images)} <span className="text-[10px] font-normal text-muted-foreground">Visual</span></p>
                            <p className="mt-2 text-[9.5px] text-muted-foreground">◎ Gambar & Sketsa HD</p>
                        </div>
                        <span className="grid size-9 place-items-center rounded-xl bg-sky"><ImageIcon className="size-4 text-[#3b62c9]" /></span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            submitSearch();
                        }}
                        className="relative min-w-[240px] flex-1"
                    >
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Cari dalam kata kunci prompt, parameter model, atau ID sesi..."
                            className="h-9 w-full rounded-xl border border-border bg-card pl-9 pr-16 text-[11px] outline-none focus:border-violet/40"
                        />
                        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border px-1 text-[8.5px] text-muted-foreground">Tekan /</span>
                    </form>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-2 text-[10.5px] ring-1 ring-border">
                        <Clock className="size-3 text-muted-foreground" />
                        30 Hari Terakhir
                        <ChevronDown className="size-3 text-muted-foreground" />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-2 text-[10.5px] ring-1 ring-border">
                        Semua Model
                        <ChevronDown className="size-3 text-muted-foreground" />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-2 text-[10.5px] ring-1 ring-border">
                        Terbaru
                        <ChevronDown className="size-3 text-muted-foreground" />
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {filters.map((option) => (
                        <button
                            key={option.key}
                            type="button"
                            onClick={() => setFilter(option.key)}
                            className={cn(
                                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] transition',
                                filter === option.key ? 'bg-ink font-medium text-white dark:bg-white dark:text-ink' : 'bg-card text-foreground/70 ring-1 ring-border',
                            )}
                        >
                            {option.key === 'pemrograman' && <Code2 className="size-3" />}
                            {option.key === 'menulis' && <PenLine className="size-3" />}
                            {option.key === 'gambar' && <ImageIcon className="size-3" />}
                            {option.label}
                            {filter === option.key && <span className="text-[9px] text-white/60">{rows.length}</span>}
                        </button>
                    ))}
                </div>

                {groups.length === 0 ? (
                    <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-border bg-card/60 text-center">
                        <span className="grid size-11 place-items-center rounded-xl bg-secondary"><Clock className="size-4 text-muted-foreground" /></span>
                        <p className="text-[12.5px] font-medium">Belum ada aktivitas</p>
                        <p className="max-w-xs text-[11px] text-muted-foreground">Mulai percakapan atau generasi gambar untuk mengisi riwayat.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {groups.map((group) => (
                            <div key={group.label}>
                                <div className="mb-2 flex items-center justify-between">
                                    <p className="flex items-center gap-2 text-[11px] font-medium">
                                        <span className="size-1.5 rounded-full bg-violet" />
                                        {group.label}
                                        <span className="rounded bg-secondary px-1.5 py-0.5 text-[9px] text-muted-foreground">{group.items.length} sesi</span>
                                    </p>
                                    <label className="flex items-center gap-1.5 text-[9.5px] text-muted-foreground">
                                        <input
                                            type="checkbox"
                                            checked={group.items.every((item) => selected.includes(item.uuid))}
                                            onChange={() => {
                                                const allSelected = group.items.every((item) => selected.includes(item.uuid));
                                                setSelected((current) =>
                                                    allSelected ? current.filter((uuid) => !group.items.some((item) => item.uuid === uuid)) : [...new Set([...current, ...group.items.map((item) => item.uuid)])],
                                                );
                                            }}
                                            className="size-3 rounded border-border"
                                        />
                                        Pilih Semua
                                    </label>
                                </div>

                                <div className="space-y-2">
                                    {group.items.map((row, index) => {
                                        const isImage = row.mode === 'gambar';
                                        const isCode = row.mode === 'pemrograman';

                                        return (
                                            <div key={row.uuid} className="flex items-start gap-3 rounded-[14px] border border-border bg-card px-3.5 py-3">
                                                <input
                                                    type="checkbox"
                                                    checked={selected.includes(row.uuid)}
                                                    onChange={() => toggle(row.uuid)}
                                                    className="mt-1 size-3.5 rounded border-border"
                                                />
                                                <span className={cn('mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl', isImage ? 'bg-peach' : isCode ? 'bg-sky' : index % 2 === 0 ? 'bg-violet-soft' : 'bg-secondary')}>
                                                    {isImage ? <ImageIcon className="size-3.5 text-amber-700" /> : isCode ? <Code2 className="size-3.5 text-[#3b62c9]" /> : <PenLine className="size-3.5 text-accent-foreground" />}
                                                </span>

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Link href={`/chat/${row.uuid}`} className="text-[12px] font-medium hover:underline">{row.title}</Link>
                                                        <span className={cn('pill px-1.5 py-0.5 text-[8.5px]', row.status === 'draft' ? 'bg-peach text-amber-700' : 'bg-mint text-emerald-700')}>
                                                            {row.status === 'draft' ? 'Draft' : isImage ? '4 Variasi HD' : 'Selesai'}
                                                        </span>
                                                    </div>
                                                    <p className="mt-0.5 line-clamp-2 text-[10.5px] italic leading-5 text-muted-foreground">
                                                        “{row.title}”
                                                    </p>
                                                    <p className="mt-1 flex flex-wrap items-center gap-2 text-[9px] text-muted-foreground">
                                                        <Sparkles className="size-2.5 text-violet" />
                                                        {row.model_slug ?? 'Lumara Flash v2.6'}
                                                        <span>·</span>
                                                        {formatNumber(row.tokens)} token
                                                        <span>·</span>
                                                        {row.updated_at ? new Date(row.updated_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'baru saja'}
                                                    </p>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-1.5">
                                                    {isImage && (
                                                        <span className="grid size-10 place-items-center rounded-lg bg-secondary">
                                                            <ImageIcon className="size-4 text-muted-foreground" />
                                                        </span>
                                                    )}
                                                    <Star className={cn('size-3.5', row.is_favorite ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/50')} />
                                                    <Link
                                                        href={isImage ? '/galeri' : `/chat/${row.uuid}`}
                                                        className={cn('rounded-lg px-2.5 py-1.5 text-[9.5px] font-medium', isImage ? 'bg-secondary text-foreground' : 'bg-ink text-white dark:bg-white dark:text-ink')}
                                                    >
                                                        {isImage ? 'Buka di Galeri' : 'Buka Sesi'}
                                                    </Link>
                                                    <MoreVertical className="size-3.5 text-muted-foreground/70" />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[10px] text-muted-foreground">
                    <span>Menampilkan {rows.length} dari {conversations.total} riwayat</span>
                    <div className="flex items-center gap-1">
                        {conversations.prev_page_url ? <Link href={conversations.prev_page_url} className="px-1">‹ Sebelumnya</Link> : <span className="px-1 opacity-40">‹ Sebelumnya</span>}
                        {Array.from({ length: Math.min(conversations.last_page, 4) }).map((_, index) => (
                            <span
                                key={index}
                                className={cn('grid size-6 place-items-center rounded-md', conversations.current_page === index + 1 ? 'bg-ink text-white' : 'border border-border')}
                            >
                                {index + 1}
                            </span>
                        ))}
                        {conversations.last_page > 4 && <span className="px-1">…</span>}
                        {conversations.next_page_url ? <Link href={conversations.next_page_url} className="px-1">Selanjutnya ›</Link> : <span className="px-1 opacity-40">Selanjutnya ›</span>}
                    </div>
                </div>
            </div>
        </>
    );
}
