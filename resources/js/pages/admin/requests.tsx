import { Head, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Download, RefreshCw, Save, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { formatNumber, rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type Row = {
    id: number;
    user: string;
    model: string | null;
    preset: string | null;
    kind: string;
    tokens_in: number;
    tokens_out: number;
    cost: number;
    latency_ms: number | null;
    status: string;
    error: string | null;
    created_at: string | null;
};

type Paginated = {
    data: Row[];
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
    total: number;
};

const statusTone: Record<string, string> = {
    success: 'bg-[#e3f4ea] text-[#2f9e63]',
    failed: 'bg-[#fdeaea] text-[#c2413a]',
    pending: 'bg-[#fdf1dc] text-[#b07818]',
};

const statusLabel: Record<string, string> = {
    success: 'Sukses',
    failed: 'Gagal',
    pending: 'Menunggu',
    error: 'Gagal',
};

const statusKey: Record<string, string> = {
    success: 'success',
    failed: 'failed',
    pending: 'pending',
    error: 'failed',
};

const kindLabel: Record<string, string> = {
    chat: 'Chat',
    image: 'Gambar',
};

export default function AdminRequests({
    requests,
    filters,
    totals,
    trend,
}: {
    requests: Paginated;
    filters: { status?: string; kind?: string; q?: string; range?: number };
    totals: { requests: number; cost: number; tokens: number };
    trend: { date: string; requests: number; cost: number }[];
}) {
    const [q, setQ] = useState(filters.q ?? '');
    const range = Number(filters.range ?? 30);

    useEffect(() => {
        if (window.location.search !== '') {
            return;
        }

        const raw = window.localStorage.getItem('lumara:admin-requests-view');

        if (!raw) {
            return;
        }

        try {
            const saved = JSON.parse(raw) as Record<string, string | number>;

            if (Object.keys(saved).length > 0) {
                router.get('/admin/permintaan', saved, { preserveState: true, replace: true });
            }
        } catch {
            window.localStorage.removeItem('lumara:admin-requests-view');
        }
    }, []);

    const apply = (payload: Record<string, string | number>) => {
        router.get('/admin/permintaan', { ...filters, ...payload }, { preserveState: true, preserveScroll: true });
    };

    const saveView = () => {
        window.localStorage.setItem('lumara:admin-requests-view', JSON.stringify(filters));
        toast.success('Tampilan filter saat ini disimpan dan dipakai saat halaman dibuka kembali.');
    };

    const exportCsv = () => {
        if (requests.data.length === 0) {
            toast.info('Belum ada permintaan untuk diekspor.');
            return;
        }

        const header = ['Tanggal', 'Pengguna', 'Model', 'Jenis', 'Token Masuk', 'Token Keluar', 'Biaya', 'Status'];
        const rows = requests.data.map((row) => [
            row.created_at ?? '',
            row.user,
            row.model ?? '',
            row.kind,
            row.tokens_in,
            row.tokens_out,
            row.cost,
            statusLabel[row.status] ?? row.status,
        ]);
        const csv = [header, ...rows]
            .map((cells) => cells.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\r\n');
        const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = `permintaan-lumara-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success('CSV permintaan diunduh.');
    };

    const series = trend.length > 0 ? trend : [{ date: '01 Jan', requests: 0, cost: 0 }];
    const maxRequests = Math.max(1, ...series.map((point) => point.requests));
    const maxCost = Math.max(1, ...series.map((point) => point.cost));
    const points = series.length > 1 ? series.length - 1 : 1;
    const step = Math.max(1, Math.floor(series.length / 6));

    const requestLine = series.map((point, index) => `${(index / points) * 620},${120 - (point.requests / maxRequests) * 92}`).join(' ');
    const costLine = series.map((point, index) => `${(index / points) * 620},${124 - (point.cost / maxCost) * 70}`).join(' ');
    const requestArea = `0,140 ${requestLine} 620,140`;

    return (
        <>
            <Head title="Permintaan & biaya" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                            <span className="size-1.5 rounded-full bg-violet" />
                            Telemetri &amp; Finansial
                        </p>
                        <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.03em]">Permintaan &amp; Biaya</h1>
                        <p className="mt-1 max-w-[440px] text-[12px] leading-6 text-muted-foreground">
                            Pantau tren volume panggilan API, konsumsi token, dan estimasi biaya per model secara presisi.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button type="button" onClick={saveView} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-[11.5px] font-medium">
                            <Save className="size-3.5" />
                            Simpan tampilan
                        </button>
                        <button
                            type="button"
                            onClick={exportCsv}
                            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink"
                        >
                            <Download className="size-3.5" />
                            Ekspor CSV
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={range}
                        onChange={(event) => apply({ range: event.target.value })}
                        className="h-9 rounded-full border border-border bg-card px-3.5 text-[11px] outline-none"
                    >
                        <option value={7}>7 Hari Terakhir</option>
                        <option value={30}>30 Hari Terakhir</option>
                        <option value={90}>90 Hari Terakhir</option>
                    </select>
                    <select
                        value={filters.status ?? ''}
                        onChange={(event) => apply({ status: event.target.value })}
                        className="h-9 rounded-full border border-border bg-card px-3.5 text-[11px] outline-none"
                    >
                        <option value="">Status: Semua</option>
                        <option value="success">Sukses</option>
                        <option value="failed">Gagal</option>
                        <option value="pending">Menunggu</option>
                    </select>
                    <select
                        value={filters.kind ?? ''}
                        onChange={(event) => apply({ kind: event.target.value })}
                        className="h-9 rounded-full border border-border bg-card px-3.5 text-[11px] outline-none"
                    >
                        <option value="">Jenis: Semua</option>
                        <option value="chat">Chat</option>
                        <option value="image">Gambar</option>
                    </select>
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            apply({ q });
                        }}
                        className="relative min-w-[190px]"
                    >
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="Cari model atau pengguna..."
                            className="h-9 w-full rounded-full border border-border bg-card pl-9 pr-3 text-[11px] outline-none"
                        />
                    </form>
                    <button
                        type="button"
                        onClick={() => {
                            setQ('');
                            router.get('/admin/permintaan', {}, { preserveState: true });
                        }}
                        className="ml-auto inline-flex items-center gap-1 text-[10.5px] text-muted-foreground hover:text-foreground"
                    >
                        <RefreshCw className="size-3" />
                        Reset
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[9.5px]">
                    <span className="text-muted-foreground">Filter terpasang:</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#efe9fd] px-2.5 py-1 text-[#5b3fc9]">
                        {range} Hari Terakhir
                    </span>
                    {filters.status && (
                        <button type="button" onClick={() => apply({ status: '' })} className="inline-flex items-center gap-1.5 rounded-full bg-[#efe9fd] px-2.5 py-1 text-[#5b3fc9]">
                            Status: {statusLabel[filters.status] ?? filters.status}
                            <X className="size-2.5" />
                        </button>
                    )}
                    {filters.kind && (
                        <button type="button" onClick={() => apply({ kind: '' })} className="inline-flex items-center gap-1.5 rounded-full bg-[#efe9fd] px-2.5 py-1 text-[#5b3fc9]">
                            Jenis: {kindLabel[filters.kind] ?? filters.kind}
                            <X className="size-2.5" />
                        </button>
                    )}
                    {filters.q && (
                        <button
                            type="button"
                            onClick={() => {
                                setQ('');
                                apply({ q: '' });
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#efe9fd] px-2.5 py-1 text-[#5b3fc9]"
                        >
                            Cari: {filters.q}
                            <X className="size-2.5" />
                        </button>
                    )}
                </div>

                <div className="rounded-[16px] border border-border bg-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Tren Volume Inferensi &amp; Beban Biaya Harian</h2>
                            <p className="mt-0.5 text-[10px] text-muted-foreground">Metrik sinkronisasi real-time gateway agregat Lumara</p>
                        </div>
                        <div className="flex items-center gap-4 text-[9.5px]">
                            <span className="flex items-center gap-1.5">
                                <span className="size-1.5 rounded-full bg-[#7c5cff]" />
                                Permintaan (req)
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="size-1.5 rounded-full bg-ink dark:bg-white" />
                                Biaya Harian (Rp)
                            </span>
                        </div>
                    </div>

                    <div className="mt-5 flex gap-3">
                        <div className="flex flex-col justify-between py-1 text-[8.5px] text-muted-foreground">
                            <span>
                                {formatNumber(Math.max(1, Math.round(maxRequests)))} req / {rupiah(Math.round(maxCost))}
                            </span>
                            <span>
                                {formatNumber(Math.round(maxRequests / 2))} req / {rupiah(Math.round(maxCost / 2))}
                            </span>
                            <span className="opacity-0">-</span>
                        </div>
                        <div className="relative min-w-0 flex-1 text-ink dark:text-white">
                            <svg viewBox="0 0 620 150" className="w-full" preserveAspectRatio="none">
                                <defs>
                                    <linearGradient id="reqFill" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#7c5cff" stopOpacity="0.2" />
                                        <stop offset="100%" stopColor="#7c5cff" stopOpacity="0" />
                                    </linearGradient>
                                </defs>
                                {[30, 62, 94, 126].map((y) => (
                                    <line key={y} x1="0" y1={y} x2="620" y2={y} className="stroke-border" strokeWidth="1" />
                                ))}
                                <polygon points={requestArea} fill="url(#reqFill)" />
                                <polyline points={requestLine} fill="none" stroke="#7c5cff" strokeWidth="2" strokeLinejoin="round" />
                                <polyline points={costLine} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                            </svg>
                        </div>
                    </div>

                    <div className="mt-2 flex justify-between pl-8 text-[8.5px] text-muted-foreground">
                        {series
                            .filter((_, index) => index % step === 0)
                            .map((point) => (
                                <span key={point.date}>{point.date}</span>
                            ))}
                    </div>
                </div>

                <div className="rounded-[16px] border border-border bg-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Rincian Beban Harian Terakhir</h2>
                        <span className="rounded-full bg-secondary px-2.5 py-1 text-[9px] text-muted-foreground">{requests.data.length} Baris Ditampilkan</span>
                    </div>

                    <table className="mt-4 w-full">
                        <thead>
                            <tr className="text-left text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                <th className="pb-2.5">Tanggal</th>
                                <th className="pb-2.5">Model</th>
                                <th className="pb-2.5">Token Masuk</th>
                                <th className="pb-2.5">Token Keluar</th>
                                <th className="pb-2.5">Total Biaya (Rp)</th>
                                <th className="pb-2.5 text-right">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {requests.data.map((row) => (
                                <tr key={row.id} className="border-t border-border/70 text-[10.5px]">
                                    <td className="py-3">
                                        <span className="font-mono text-[10px]">{row.created_at}</span>
                                    </td>
                                    <td className="py-3">
                                        <p className="font-medium">{row.model ?? row.kind}</p>
                                        <p className="text-[9px] text-muted-foreground">{row.user}</p>
                                    </td>
                                    <td className="py-3 text-muted-foreground">{formatNumber(row.tokens_in)}</td>
                                    <td className="py-3 text-muted-foreground">{formatNumber(row.tokens_out)}</td>
                                    <td className="py-3 font-medium">{rupiah(row.cost)}</td>
                                    <td className="py-3 text-right">
                                        <span className={cn('rounded-full px-2 py-1 text-[9px] font-medium', statusTone[statusKey[row.status] ?? row.status] ?? 'bg-secondary text-muted-foreground')}>
                                            {statusLabel[row.status] ?? row.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {requests.data.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="py-8 text-center text-[11px] text-muted-foreground">
                                        Tidak ada permintaan yang cocok dengan filter ini.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3 text-[10px] text-muted-foreground">
                        <span>
                            {formatNumber(totals.requests)} permintaan · {formatNumber(totals.tokens)} token · {rupiah(totals.cost)}
                        </span>
                        <div className="flex items-center gap-2">
                            <span>
                                Halaman {requests.current_page} dari {requests.last_page}
                            </span>
                            <button
                                type="button"
                                disabled={!requests.prev_page_url}
                                onClick={() => requests.prev_page_url && router.get(requests.prev_page_url, {}, { preserveState: true })}
                                className="grid size-6 place-items-center rounded-full border border-border disabled:opacity-40"
                            >
                                <ChevronLeft className="size-3" />
                            </button>
                            <button
                                type="button"
                                disabled={!requests.next_page_url}
                                onClick={() => requests.next_page_url && router.get(requests.next_page_url, {}, { preserveState: true })}
                                className="grid size-6 place-items-center rounded-full border border-border disabled:opacity-40"
                            >
                                <ChevronRight className="size-3" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
