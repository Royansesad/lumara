import { Head, router } from '@inertiajs/react';
import { Bot, Check, ChevronLeft, ChevronRight, Image as ImageIcon, Info, MoreVertical, Plus, RefreshCw, Sparkles, Terminal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type Health = { total: number; errors: number; error_rate: number; success_rate: number; latency_ms: number };

type Model = {
    id: number;
    slug: string;
    label: string;
    family: string | null;
    version: string | null;
    kind: string;
    provider_preset: string;
    context_window: number;
    input_cost_per_1k: number;
    output_cost_per_1k: number;
    is_active: boolean;
    is_default: boolean;
    description: string | null;
    requests: number;
    health: Health;
};

type AvailableModel = {
    slug: string;
    label: string;
    kind: string;
    context_window: number | null;
    installed: boolean;
};

function versionLabel(version: string | null): string {
    const base = (version ?? '2.6').replace(/^v/i, '');

    return `v${/^\d+(\.\d+)?$/.test(base) ? `${base}.0` : base}`;
}

function perThousandCost(value: number): string {
    return `Rp ${value.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
}

export default function AdminModels({ models }: { models: Model[] }) {
    const [items, setItems] = useState(models);
    const [activeId, setActiveId] = useState(models[0]?.id ?? null);
    const [page, setPage] = useState(1);
    const [menuOpen, setMenuOpen] = useState(false);
    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState<{ model: string; latency: number; reply: string } | null>(null);
    const [deployOpen, setDeployOpen] = useState(false);
    const [available, setAvailable] = useState<AvailableModel[]>([]);
    const [availableMessage, setAvailableMessage] = useState<string | null>(null);
    const [loadingAvailable, setLoadingAvailable] = useState(false);
    const [installing, setInstalling] = useState<string | null>(null);

    useEffect(() => {
        setItems(models);
    }, [models]);

    const perPage = 5;
    const lastPage = Math.max(1, Math.ceil(items.length / perPage));
    const safePage = Math.min(page, lastPage);
    const visibleItems = items.slice((safePage - 1) * perPage, safePage * perPage);
    const active = items.find((item) => item.id === activeId) ?? items[0] ?? null;
    const siblings = active ? items.filter((item) => item.id !== active.id && item.family !== null && item.family === active.family) : [];

    const metrics = active
        ? [
            { label: 'Tingkat Keberhasilan (24 jam)', value: `${active.health.success_rate}%`, percent: active.health.success_rate },
            { label: 'Panggilan 24 Jam', value: formatNumber(active.health.total), percent: Math.min(100, active.health.total * 8) },
            { label: 'Latensi Rata-rata', value: `${formatNumber(active.health.latency_ms)} ms`, percent: Math.max(0, 100 - Math.round(active.health.latency_ms / 50)) },
            { label: 'Tingkat Galat', value: `${active.health.error_rate}%`, percent: active.health.error_rate },
        ]
        : [];

    const openDeploy = async () => {
        setDeployOpen(true);
        setLoadingAvailable(true);
        setAvailableMessage(null);

        try {
            const result = await api.get<{ models: AvailableModel[]; message?: string }>('/admin/model/tersedia');
            setAvailable(result.models);
            setAvailableMessage(result.message ?? null);
        } catch (error) {
            setAvailableMessage(error instanceof Error ? error.message : 'Gagal memuat model dari provider.');
        } finally {
            setLoadingAvailable(false);
        }
    };

    const install = async (model: AvailableModel) => {
        setInstalling(model.slug);

        try {
            await api.post('/admin/model', {
                slug: model.slug,
                label: model.label,
                kind: model.kind,
                context_window: model.context_window,
            });
            setAvailable((current) => current.map((item) => (item.slug === model.slug ? { ...item, installed: true } : item)));
            toast.success(`${model.label} dipasang.`);
            router.reload({ only: ['models'] });
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memasang model.');
        } finally {
            setInstalling(null);
        }
    };

    const testModel = async () => {
        if (!active) {
            toast.error('Pilih model yang akan diuji.');
            return;
        }

        setTesting(true);
        setTestResult(null);

        try {
            const result = await api.post<{ latency_ms: number; reply: string }>(`/admin/model/${active.id}/uji`, {});
            setTestResult({ model: active.label, latency: result.latency_ms, reply: result.reply });
            toast.success(`Uji ${active.label} berhasil · ${result.latency_ms} ms`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Uji model gagal.');
        } finally {
            setTesting(false);
        }
    };

    const patch = async (model: Model, payload: Record<string, unknown>) => {
        try {
            await api.patch(`/admin/model/${model.id}`, payload);
            setItems((current) =>
                current.map((item) => {
                    if (item.id === model.id) {
                        return { ...item, ...payload } as Model;
                    }

                    return payload.is_default ? { ...item, is_default: false } : item;
                }),
            );
            setMenuOpen(false);
            toast.success('Model diperbarui.');
        } catch {
            toast.error('Gagal memperbarui model.');
        }
    };

    const chooseVersion = async (model: Model) => {
        await patch(model, { is_default: true, is_active: true });
        setActiveId(model.id);
    };

    return (
        <>
            <Head title="Model AI" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                            Infrastruktur komputasi
                            <span className="flex items-center gap-1 normal-case tracking-normal text-[#2f9e63]">
                                <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                                Cluster ID: lumara-sgp-01
                            </span>
                        </p>
                        <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.03em]">Model AI</h1>
                        <p className="mt-1 text-[12px] text-muted-foreground">Kelola model yang terpasang dan pantau kesehatannya secara real-time.</p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void testModel()}
                            disabled={testing || !active}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-[11.5px] font-medium disabled:opacity-50"
                        >
                            <Terminal className={testing ? 'size-3.5 animate-pulse' : 'size-3.5'} />
                            {testing ? 'Menguji...' : 'Uji model'}
                        </button>
                        <button
                            type="button"
                            onClick={() => void openDeploy()}
                            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink"
                        >
                            <Plus className="size-3.5" />
                            Deploy model
                        </button>
                    </div>
                </div>

                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_352px]">
                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Daftar Model AI Terpasang</h2>
                                <p className="mt-0.5 max-w-[230px] text-[10.5px] leading-4 text-muted-foreground">
                                    Status beban operasional dan efisiensi konsumsi token per klaster.
                                </p>
                            </div>
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-[9.5px] text-muted-foreground">
                                {items.filter((item) => item.is_active).length} Aktif di Node
                            </span>
                        </div>

                        <table className="mt-5 w-full">
                            <thead>
                                <tr className="text-left text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                    <th className="pb-2.5">Nama Model</th>
                                    <th className="pb-2.5">Versi</th>
                                    <th className="pb-2.5">Status</th>
                                    <th className="pb-2.5 text-right">Biaya / 1K Token</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleItems.map((model) => (
                                    <tr
                                        key={model.id}
                                        onClick={() => {
                                            setActiveId(model.id);
                                            setMenuOpen(false);
                                        }}
                                        className={cn('cursor-pointer border-t border-border/70 transition', active?.id === model.id ? 'bg-[#f7f6f9]' : 'hover:bg-secondary/40')}
                                    >
                                        <td className="py-3">
                                            <div className="flex items-center gap-2.5">
                                                <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', model.kind === 'image' ? 'bg-[#efe7fd] text-[#7c5cff]' : 'bg-[#14141a] text-white')}>
                                                    {model.kind === 'image' ? <ImageIcon className="size-3.5" /> : <Sparkles className="size-3.5" />}
                                                </span>
                                                <div className="leading-tight">
                                                    <p className="text-[11.5px] font-semibold">{model.label}</p>
                                                    <p className="text-[9.5px] text-muted-foreground">{model.family ?? model.provider_preset}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3 text-[10.5px] text-muted-foreground">{versionLabel(model.version)}</td>
                                        <td className="py-3">
                                            <span className={cn('rounded-full px-2.5 py-1 text-[9.5px] font-medium', model.is_active ? 'bg-[#e3f4ea] text-[#2f9e63]' : 'bg-[#f1f0f4] text-[#6d6d78]')}>
                                                {model.is_active ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="py-3 text-right text-[10.5px] font-medium">{perThousandCost(model.input_cost_per_1k)}</td>
                                    </tr>
                                ))}
                                {visibleItems.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="py-8 text-center text-[11px] text-muted-foreground">
                                            Belum ada model terpasang. Gunakan Deploy model untuk menambahkan.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3 text-[10px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-foreground">
                                Menampilkan {items.length === 0 ? 0 : (safePage - 1) * perPage + 1}–{Math.min(safePage * perPage, items.length)} dari {items.length} model
                                <RefreshCw className="size-3" />
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                                    disabled={safePage <= 1}
                                    className="grid size-6 place-items-center rounded-full hover:bg-secondary disabled:opacity-40"
                                    aria-label="Halaman sebelumnya"
                                >
                                    <ChevronLeft className="size-3.5" />
                                </button>
                                <span>
                                    Halaman {safePage} dari {lastPage}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setPage((value) => Math.min(lastPage, value + 1))}
                                    disabled={safePage >= lastPage}
                                    className="grid size-6 place-items-center rounded-full hover:bg-secondary disabled:opacity-40"
                                    aria-label="Halaman berikutnya"
                                >
                                    <ChevronRight className="size-3.5" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {active && (
                        <div className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex items-start gap-3">
                                <span className="grid size-11 shrink-0 place-items-center rounded-[12px] bg-[#14141a] text-white">
                                    <Sparkles className="size-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-[15px] font-semibold tracking-[-0.02em]">{active.label}</p>
                                    <span className="mt-1 inline-flex rounded-full bg-[#efe7fd] px-2 py-0.5 text-[9px] font-medium text-[#5b3fc9]">
                                        {active.is_default ? 'Model Utama' : active.is_active ? 'Aktif' : 'Nonaktif'}
                                    </span>
                                    <p className="mt-1.5 text-[10.5px] text-muted-foreground">{active.description ?? `${active.family ?? 'Omni'} · ${active.kind}`}</p>
                                </div>
                                <div className="relative">
                                    <button type="button" onClick={() => setMenuOpen((value) => !value)} aria-label="Aksi model">
                                        <MoreVertical className="size-4 text-muted-foreground" />
                                    </button>
                                    {menuOpen && (
                                        <div className="absolute right-0 top-6 z-20 w-44 rounded-[12px] border border-border bg-card p-1.5 shadow-xl">
                                            <button
                                                type="button"
                                                onClick={() => void patch(active, { is_default: true, is_active: true })}
                                                className="w-full rounded-lg px-2.5 py-1.5 text-left text-[10.5px] hover:bg-secondary"
                                            >
                                                Jadikan model utama
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void patch(active, { is_active: !active.is_active })}
                                                className="w-full rounded-lg px-2.5 py-1.5 text-left text-[10.5px] hover:bg-secondary"
                                            >
                                                {active.is_active ? 'Nonaktifkan model' : 'Aktifkan model'}
                                            </button>
                                            <button type="button" onClick={() => void testModel()} className="w-full rounded-lg px-2.5 py-1.5 text-left text-[10.5px] hover:bg-secondary">
                                                Uji koneksi model
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {testResult && (
                                <div className="mt-4 rounded-[12px] border border-border bg-secondary/40 p-3">
                                    <p className="flex items-center gap-1.5 text-[10px] font-semibold text-[#2f9e63]">
                                        <Check className="size-3" />
                                        Uji koneksi · {testResult.latency} ms
                                    </p>
                                    <p className="mt-1 line-clamp-3 text-[10.5px] leading-5 text-muted-foreground">
                                        {testResult.model}: “{testResult.reply}”
                                    </p>
                                </div>
                            )}

                            <div className="mt-5 flex items-center justify-between">
                                <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Metrik Performa 24 Jam</p>
                                <span className="flex items-center gap-1 text-[9.5px] font-medium text-[#2f9e63]">
                                    <span className={cn('size-1.5 rounded-full', active.health.total > 0 ? 'bg-[#4cb47e]' : 'bg-[#d8d6e0]')} />
                                    {active.health.total > 0 ? 'Terpantau' : 'Belum ada trafik'}
                                </span>
                            </div>

                            <div className="mt-3 space-y-3">
                                {metrics.map((metric) => (
                                    <div key={metric.label}>
                                        <div className="flex items-center justify-between text-[10px]">
                                            <span className="text-[#4b4b56]">{metric.label}</span>
                                            <span className="font-medium">{metric.value}</span>
                                        </div>
                                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                                            <div className="h-full rounded-full bg-[#5b3fc9]" style={{ width: `${Math.min(100, Math.max(0, metric.percent))}%` }} />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <p className="mt-5 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Versi Tersedia</p>

                            <div className="mt-2 rounded-[12px] bg-[#f6f4fb] p-3">
                                <div className="flex items-center gap-2">
                                    <p className="text-[11px] font-semibold">{versionLabel(active.version)}</p>
                                    <span className="rounded bg-[#dff3e6] px-1.5 py-0.5 text-[8.5px] font-semibold text-[#2f9e63]">{active.is_default ? 'AKTIF SEKARANG' : 'TERPASANG'}</span>
                                    <span className="ml-auto grid size-4 place-items-center rounded-full border border-[#4cb47e]">
                                        <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                                    </span>
                                </div>
                                <p className="mt-1 text-[9.5px] text-muted-foreground">
                                    {active.requests} panggilan tercatat · {active.health.total} dalam 24 jam
                                </p>
                            </div>

                            {siblings.map((sibling) => (
                                <div key={sibling.id} className="mt-2 flex items-center gap-2 px-2 py-2">
                                    <p className="text-[11px] font-medium">{versionLabel(sibling.version)}</p>
                                    <p className="truncate text-[9.5px] text-muted-foreground">{sibling.label} · {sibling.is_active ? 'siap' : 'nonaktif'}</p>
                                    <button type="button" onClick={() => void chooseVersion(sibling)} className="ml-auto text-[10px] font-medium text-[#5b3fc9]">
                                        Pilih
                                    </button>
                                </div>
                            ))}
                            {siblings.length === 0 && <p className="mt-2 px-2 text-[9.5px] text-muted-foreground">Belum ada versi lain dari keluarga model ini.</p>}

                            <div className="mt-4 flex gap-2.5 rounded-[12px] bg-[#f6f4fb] p-3">
                                <Info className="mt-0.5 size-3.5 shrink-0 text-[#5b3fc9]" />
                                <p className="text-[9.5px] leading-4 text-[#4b4b56]">
                                    Permintaan aktif akan dialihkan ke model utama dalam 5 menit. Anda bisa kembali kapan saja tanpa downtime.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => void patch(active, { is_default: true, is_active: true })}
                                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink"
                            >
                                <Bot className="size-3.5" />
                                Jadikan model utama
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {deployOpen && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setDeployOpen(false)}>
                    <div className="w-full max-w-lg overflow-hidden rounded-[18px] bg-card shadow-xl" onClick={(event) => event.stopPropagation()}>
                        <div className="flex items-center justify-between border-b border-border px-4 py-3">
                            <div>
                                <p className="text-[13px] font-semibold">Deploy model dari provider</p>
                                <p className="text-[10px] text-muted-foreground">Daftar model diambil langsung dari endpoint provider yang terhubung.</p>
                            </div>
                            <button type="button" onClick={() => setDeployOpen(false)} className="grid size-7 place-items-center rounded-full border border-border" aria-label="Tutup">
                                <X className="size-3.5" />
                            </button>
                        </div>

                        <div className="max-h-[60vh] overflow-y-auto p-3">
                            {loadingAvailable && <p className="px-1 py-6 text-center text-[11px] text-muted-foreground">Memuat model provider...</p>}

                            {!loadingAvailable && availableMessage && <p className="rounded-xl bg-secondary/60 px-3 py-2.5 text-[11px] text-muted-foreground">{availableMessage}</p>}

                            {!loadingAvailable &&
                                available.map((model) => (
                                    <div key={model.slug} className="flex items-center gap-2 border-b border-border/60 px-1 py-2 last:border-0">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[11.5px] font-medium">{model.label}</p>
                                            <p className="truncate text-[9.5px] text-muted-foreground">
                                                {model.slug} · {model.kind}
                                                {model.context_window ? ` · ${formatNumber(model.context_window)} konteks` : ''}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            disabled={model.installed || installing === model.slug}
                                            onClick={() => void install(model)}
                                            className="shrink-0 rounded-full border border-border px-2.5 py-1 text-[10px] font-medium disabled:opacity-50"
                                        >
                                            {model.installed ? 'Terpasang' : installing === model.slug ? 'Memasang...' : 'Pasang'}
                                        </button>
                                    </div>
                                ))}

                            {!loadingAvailable && !availableMessage && available.length === 0 && (
                                <p className="px-1 py-6 text-center text-[11px] text-muted-foreground">
                                    Tidak ada model terdeteksi. Hubungkan provider AI di Pengaturan → Provider AI terlebih dahulu.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
