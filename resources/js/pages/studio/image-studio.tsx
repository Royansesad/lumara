import { Head, Link, router, usePage } from '@inertiajs/react';
import { ChevronDown, Download, Image as ImageIcon, RefreshCw, Sparkles, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api, ApiError, csrfHeaders } from '@/lib/api';
import { disconnectEcho, getEcho } from '@/lib/echo';
import { cn } from '@/lib/utils';
import type { GenerationRecord, LumaraUser, ModelOption } from '@/types/lumara';

type ImageProvider = {
    id: number;
    name: string;
    preset: string;
    base_url: string;
    is_default: boolean;
};

type Props = {
    kind: 'text-to-image' | 'sketch-to-image';
    title: string;
    providerReady: boolean;
    providers: ImageProvider[];
    generations: GenerationRecord[];
    aspectRatios: string[];
    styles: string[];
    models: ModelOption[];
    defaultModel: string;
    stats: { images_this_month: number; average_latency_ms: number | null };
};

const styleOptions = ['Sinematik', 'Ilustrasi', 'Foto Realistis', 'Minimalis', 'Kartun 3D'];

export default function ImageStudio({ kind, title, providerReady, providers, generations, aspectRatios, styles, models, defaultModel, stats }: Props) {
    const page = usePage<{ auth: { user: LumaraUser }; workspace: { token_limit: number }; realtime: { enabled: boolean } }>();
    const [items, setItems] = useState(generations);
    const [prompt, setPrompt] = useState('');
    const [style, setStyle] = useState(styles[0] ?? 'Sinematik');
    const [model, setModel] = useState(defaultModel || (models[0]?.id ?? ''));
    const [customModelId, setCustomModelId] = useState('');
    const CUSTOM_MODEL_VALUE = '__custom__';
    const isCustomModel = model === CUSTOM_MODEL_VALUE;
    const effectiveModel = isCustomModel ? customModelId.trim() : model;
    const [providerId, setProviderId] = useState<number | null>(providers.find((provider) => provider.is_default)?.id ?? providers[0]?.id ?? null);
    const [ratio, setRatio] = useState('1:1');
    const [count, setCount] = useState(1);
    const [busy, setBusy] = useState(false);
    const [tab, setTab] = useState<'done' | 'progress' | 'error'>('done');
    const [file, setFile] = useState<File | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);
    const itemsRef = useRef(items);
    itemsRef.current = items;

    useEffect(() => {
        if (models.length === 0) {
            return;
        }

        if (model === CUSTOM_MODEL_VALUE) {
            return;
        }

        if (!models.some((option) => option.id === model)) {
            setModel(models.some((option) => option.id === defaultModel) ? defaultModel : models[0].id);
        }
    }, [models, defaultModel, model]);

    useEffect(() => {
        if (!page.props.realtime?.enabled) {
            disconnectEcho();

            return;
        }

        const echo = getEcho();

        if (!echo) {
            return;
        }

        const channel = echo.private(`user.${page.props.auth.user.id}`);

        channel.listen('.generation.progress', (payload: { uuid: string; status: string; paths: string[]; error: string | null }) => {
            setItems((current) =>
                current.map((item) =>
                    item.uuid === payload.uuid
                        ? { ...item, status: payload.status, error: payload.error, images: payload.paths.map((path) => `/storage/${path}`) }
                        : item,
                ),
            );
        });

        return () => {
            echo.leave(`user.${page.props.auth.user.id}`);
        };
    }, [page.props.auth.user.id]);

    useEffect(() => {
        let cancelled = false;
        let timer: number | undefined;

        const poll = () => {
            const pending = itemsRef.current.filter((entry) => entry.status === 'queued' || entry.status === 'processing');

            for (const entry of pending) {
                void api
                    .get<{ status: string; images: string[]; error: string | null }>(`/buat/gambar/${entry.uuid}`)
                    .then((result) => {
                        setItems((current) =>
                            current.map((item) =>
                                item.uuid === entry.uuid ? { ...item, status: result.status, images: result.images, error: result.error } : item,
                            ),
                        );

                        if (result.status === 'failed' && result.error) {
                            toast.error(result.error);
                        }
                    })
                    .catch(() => undefined);
            }

            const oldestAge = pending.reduce((age, entry) => (entry.created_at ? Math.max(age, Date.now() - Date.parse(entry.created_at)) : age), 0);

            if (!cancelled) {
                timer = window.setTimeout(poll, oldestAge > 60_000 ? 15_000 : 4_000);
            }
        };

        poll();

        return () => {
            cancelled = true;

            if (timer !== undefined) {
                window.clearTimeout(timer);
            }
        };
    }, []);

    const refreshModels = () => {
        setRefreshing(true);

        router.get(
            window.location.pathname,
            { refresh: 1, provider_id: providerId ?? undefined },
            {
                preserveState: true,
                preserveScroll: true,
                only: ['models', 'defaultModel', 'providerReady', 'providers'],
                onSuccess: () => toast.success('Daftar model disegarkan dari provider.'),
                onError: () => toast.error('Gagal memuat ulang daftar model.'),
                onFinish: () => setRefreshing(false),
            },
        );
    };

    const generate = async () => {
        if (prompt.trim() === '' || busy || (models.length === 0 && !isCustomModel) || (isCustomModel && customModelId.trim() === '') || (kind === 'sketch-to-image' && !file)) {
            return;
        }

        setBusy(true);

        try {
            const form = new FormData();
            form.append('prompt', prompt);
            form.append('kind', kind);
            form.append('aspect_ratio', ratio);
            form.append('style', style);
            form.append('count', String(count));
            form.append('model', effectiveModel);

            if (isCustomModel && providerId !== null) {
                form.append('provider_id', String(providerId));
            }

            if (file) {
                form.append('source', file);
            }

            const response = await fetch('/buat/gambar', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    ...csrfHeaders(),
                },
                credentials: 'same-origin',
                body: form,
            });

            const payload = (await response.json()) as { uuid?: string; message?: string };

            if (!response.ok || !payload.uuid) {
                throw new ApiError(payload.message ?? 'Gagal memulai generasi gambar.', response.status);
            }

            setItems((current) => [
                { uuid: payload.uuid!, prompt, status: 'queued', aspect_ratio: ratio, style, error: null, images: [], created_at: new Date().toISOString() },
                ...current,
            ]);
            setTab('progress');
            setPrompt('');
            setFile(null);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memulai generasi.');
        } finally {
            setBusy(false);
        }
    };

    const finished = items.filter((item) => item.status === 'completed');
    const running = items.filter((item) => item.status === 'queued' || item.status === 'processing');
    const failed = items.filter((item) => item.status === 'failed');

    const visible = tab === 'progress' ? running : tab === 'error' ? failed : finished;

    const saveAll = async () => {
        const urls = finished.flatMap((item) => item.images);

        for (const [index, url] of urls.entries()) {
            try {
                const blob = await (await fetch(url)).blob();
                const href = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = href;
                link.download = `lumara-gambar-${index + 1}.png`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                URL.revokeObjectURL(href);
            } catch {
                toast.error('Sebagian gambar gagal diunduh.');
                break;
            }
        }
    };

    return (
        <>
            <Head title={title} />
            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="text-[30px] font-semibold tracking-[-0.03em] lg:text-[36px]">{title}</h1>
                        <p className="mt-1 text-[13px] text-muted-foreground">
                            {kind === 'text-to-image' ? 'Ciptakan karya visual realistis dan ilusif sinematik dari deskripsi teks Anda.' : 'Ubah sketsa kasar menjadi render final dengan gaya visual pilihan.'}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-soft px-3 py-1.5 text-[10.5px] font-medium text-accent-foreground">
                            <Sparkles className="size-3" />
                            {isCustomModel ? (customModelId.trim() || 'Model custom') : (models.find((option) => option.id === model)?.label ?? 'Belum ada model gambar')}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-soft px-3 py-1.5 text-[10.5px] font-medium text-accent-foreground">
                            <ImageIcon className="size-3" />
                            {stats.images_this_month} generasi bulan ini
                        </span>
                    </div>
                </div>

                {!providerReady && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12px] text-amber-900">
                        Provider AI belum terhubung. Generator gambar membutuhkan provider dengan dukungan Images API.{' '}
                        <Link href="/settings/provider" className="font-semibold underline">Hubungkan sekarang</Link>
                    </div>
                )}

                {providerReady && models.length === 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12px] text-amber-900">
                        Endpoint provider tidak melaporkan model gambar. Pastikan provider mendukung Images API, lalu{' '}
                        <Link href="/settings/provider" className="font-semibold underline">periksa pengaturan provider</Link>.
                    </div>
                )}

                <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
                    <div className="space-y-3">
                        <section className="rounded-[18px] border border-border bg-card p-4">
                            <div className="flex items-center justify-between">
                                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Deskripsi ide visual</p>
                                <button type="button" onClick={() => setPrompt('')} className="text-[10px] text-muted-foreground hover:text-foreground">Bersihkan</button>
                            </div>

                            <textarea
                                value={prompt}
                                onChange={(event) => setPrompt(event.target.value.slice(0, 500))}
                                rows={5}
                                placeholder="Potret futuristik arsitektur vernakular Indonesia dengan kanopi bambu organik, pencahayaan golden hour alami, lensa 35mm sinematik ultra detail."
                                className="mt-2 w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-[12px] leading-6 outline-none focus:border-violet/40"
                            />

                            <div className="mt-1.5 flex items-center justify-end text-[9.5px]">
                                <span className="text-muted-foreground">{prompt.length} / 500 karakter</span>
                            </div>

                            <div className="mt-3">
                                <div className="flex items-center justify-between">
                                    <p className="text-[10.5px] font-medium">Model Gambar</p>
                                    <button
                                        type="button"
                                        onClick={refreshModels}
                                        disabled={refreshing}
                                        className="inline-flex items-center gap-1 text-[10px] text-muted-foreground transition hover:text-foreground disabled:opacity-50"
                                    >
                                        <RefreshCw className={cn('size-3', refreshing && 'animate-spin')} />
                                        Segarkan
                                    </button>
                                </div>
                                <div className="relative mt-1.5">
                                    <Sparkles className="pointer-events-none absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-violet" />
                                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
                                    <select
                                        value={model}
                                        onChange={(event) => setModel(event.target.value)}
                                        aria-label="Pilih model gambar"
                                        className="h-9 w-full appearance-none rounded-lg border border-border bg-background pl-7 pr-7 text-[11px] outline-none focus:border-violet/40"
                                    >
                                        {models.length === 0 && <option value="">Pilih model gambar...</option>}
                                        {models.map((option) => (
                                            <option key={option.id} value={option.id}>{option.label}</option>
                                        ))}
                                        <option value={CUSTOM_MODEL_VALUE}>Model custom (ketik sendiri)</option>
                                    </select>
                                </div>
                                {models.length === 0 && (
                                    <p className="mt-1.5 text-[10px] text-muted-foreground">
                                        Belum ada model terdeteksi. Klik Segarkan atau pilih model custom.
                                    </p>
                                )}
                                {isCustomModel && (
                                    <>
                                        <input
                                            value={customModelId}
                                            onChange={(event) => setCustomModelId(event.target.value)}
                                            placeholder="Ketik id model, mis. gpt-image-1"
                                            className="mt-1.5 w-full rounded-lg border border-border bg-background px-2.5 py-2 text-[11px] outline-none focus:border-violet/40"
                                            aria-label="Id model custom"
                                        />
                                        <label className="mt-1.5 block">
                                            <span className="mb-1 block text-[10px] font-medium text-muted-foreground">Provider</span>
                                            <select
                                                value={providerId ?? ''}
                                                onChange={(event) => setProviderId(event.target.value === '' ? null : Number(event.target.value))}
                                                aria-label="Pilih provider"
                                                className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[11px] outline-none focus:border-violet/40"
                                            >
                                                <option value="">Provider default</option>
                                                {providers.map((provider) => (
                                                    <option key={provider.id} value={provider.id}>
                                                        {provider.name} ({provider.preset})
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                        {providers.length === 0 && (
                                            <p className="mt-1.5 text-[10px] text-amber-700">
                                                Belum ada provider tersimpan/terhubung. <Link href="/settings/provider" className="underline">Tambah provider</Link>.
                                            </p>
                                        )}
                                    </>
                                )}
                            </div>

                            <p className="mt-4 text-[10.5px] font-medium">Gaya Artistik</p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {styleOptions.map((option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        onClick={() => setStyle(option)}
                                        className={cn(
                                            'rounded-full px-2.5 py-1.5 text-[10.5px] transition',
                                            style === option ? 'bg-ink font-medium text-white dark:bg-white dark:text-ink' : 'border border-border text-foreground/70 hover:text-foreground',
                                        )}
                                    >
                                        {option}
                                    </button>
                                ))}
                            </div>

                            <div className="mt-4 flex items-end gap-3">
                                <div className="flex-1">
                                    <p className="text-[10.5px] font-medium">Rasio Aspek</p>
                                    <div className="mt-1.5 flex items-center gap-0.5 rounded-lg bg-secondary/70 p-0.5">
                                        {['1:1', '4:5', '16:9'].map((option) => (
                                            <button
                                                key={option}
                                                type="button"
                                                onClick={() => setRatio(option)}
                                                className={cn('flex-1 rounded-md px-2 py-1.5 text-[10px] transition', ratio === option ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground')}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[10.5px] font-medium">Jumlah Hasil</p>
                                    <div className="mt-1.5 flex items-center gap-0.5 rounded-lg bg-secondary/70 p-0.5">
                                        {[1, 2, 4].map((option) => (
                                            <button
                                                key={option}
                                                type="button"
                                                onClick={() => setCount(option)}
                                                className={cn('w-7 rounded-md px-1 py-1.5 text-center text-[10px] transition', count === option ? 'bg-ink font-medium text-white dark:bg-white dark:text-ink' : 'text-muted-foreground')}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {kind === 'sketch-to-image' && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => fileRef.current?.click()}
                                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/40 px-3 py-4 text-[11px] text-muted-foreground"
                                    >
                                        <ImageIcon className="size-3.5" />
                                        {file ? file.name : 'Unggah sketsa (PNG/JPG, maks 4MB)'}
                                    </button>
                                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
                                </>
                            )}

                            <div className="mt-4 flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => void generate()}
                                    disabled={busy || prompt.trim() === '' || (models.length === 0 && !isCustomModel) || (isCustomModel && customModelId.trim() === '') || (kind === 'sketch-to-image' && !file)}
                                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-[12px] font-medium text-white transition hover:bg-ink/90 disabled:opacity-40 dark:bg-white dark:text-ink"
                                >
                                    <Sparkles className="size-3.5" />
                                    {busy ? 'Memproses...' : 'Buat gambar'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const options = styleOptions.filter((option) => option !== style);
                                        setStyle(options[Math.floor(Math.random() * options.length)]);
                                    }}
                                    className="grid size-9 place-items-center rounded-full border border-border text-muted-foreground transition hover:text-foreground"
                                    aria-label="Gaya acak"
                                >
                                    <RefreshCw className="size-3.5" />
                                </button>
                            </div>
                        </section>

                        <div className="flex items-center gap-3 rounded-[18px] border border-border bg-card px-4 py-3">
                            <span className="grid size-8 place-items-center rounded-full bg-violet-soft"><Zap className="size-3.5 text-accent-foreground" /></span>
                            <div>
                                <p className="text-[10.5px] font-medium">Rata-rata Waktu Render</p>
                                <p className="text-[9px] text-muted-foreground">
                                    {stats.average_latency_ms === null ? 'Belum ada generasi berhasil dalam 30 hari terakhir' : 'Dari generasi berhasil 30 hari terakhir'}
                                </p>
                            </div>
                            <span className="ml-auto text-[14px] font-semibold text-emerald-600">
                                {stats.average_latency_ms === null ? '—' : `${(stats.average_latency_ms / 1000).toFixed(1).replace('.', ',')} dtk`}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] text-muted-foreground">Tampilan Status:</span>
                            {[
                                { key: 'done', label: `Hasil Selesai (${finished.length})` },
                                { key: 'progress', label: `Sedang Berjalan (${running.length})` },
                                { key: 'error', label: `Gagal (${failed.length})` },
                            ].map((option) => (
                                <button
                                    key={option.key}
                                    type="button"
                                    onClick={() => setTab(option.key as typeof tab)}
                                    className={cn(
                                        'rounded-lg px-2.5 py-1.5 text-[10.5px] transition',
                                        tab === option.key ? 'bg-card font-medium shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-[13px] font-semibold">Koleksi Terakhir Dibuat</p>
                                <p className="text-[9.5px] text-muted-foreground">Batch #{String(items[0]?.uuid ?? '9021').slice(0, 4).toUpperCase()}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => void saveAll()}
                                disabled={finished.length === 0}
                                className="inline-flex items-center gap-1 text-[10.5px] font-medium text-accent-foreground disabled:opacity-40"
                            >
                                Simpan Semua
                                <Download className="size-3" />
                            </button>
                        </div>

                        {visible.length === 0 ? (
                            <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-border bg-card/60 px-6 text-center">
                                <span className="grid size-10 place-items-center rounded-xl bg-secondary"><ImageIcon className="size-4 text-muted-foreground" /></span>
                                <p className="text-[12px] font-medium">Belum ada karya pada tampilan ini</p>
                                <p className="max-w-xs text-[11px] text-muted-foreground">{tab === 'error' ? 'Tidak ada generasi yang gagal. Bagus!' : 'Tulis deskripsi ide lalu tekan Buat gambar untuk mulai menghasilkan.'}</p>
                            </div>
                        ) : (
                            <div className="grid gap-3 sm:grid-cols-2">
                                {visible.map((item, index) => (
                                    <figure key={item.uuid} className="overflow-hidden rounded-[14px] border border-border bg-card">
                                        <div className="relative">
                                            <span className="absolute left-2 top-2 z-10 rounded-md bg-ink/80 px-1.5 py-0.5 text-[8.5px] font-medium text-white">
                                                V{index + 1} · {item.aspect_ratio === '16:9' ? '1536×1024' : item.aspect_ratio === '4:5' ? '1024×1536' : '1024×1024'}
                                            </span>
                                            {item.images[0] ? (
                                                <img src={item.images[0]} alt={item.prompt} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                                            ) : (
                                                <div className="grid aspect-[4/3] w-full place-items-center bg-secondary">
                                                    {item.status === 'failed' ? (
                                                        <span className="px-3 text-center text-[10px] text-destructive">{item.error ?? 'Generasi gagal'}</span>
                                                    ) : (
                                                        <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                                            <span className="size-1.5 animate-pulse rounded-full bg-violet" />
                                                            {item.status === 'queued' ? 'Dalam antrean' : 'Dirender'}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <figcaption className="space-y-1 p-2.5">
                                            <div className="flex items-center justify-between text-[9px] text-muted-foreground">
                                                <span>Rasio {item.aspect_ratio}</span>
                                                <span>{item.latency_ms ? `Render: ${(item.latency_ms / 1000).toFixed(1).replace('.', ',')}s` : 'Render: —'}</span>
                                            </div>
                                            <p className="line-clamp-2 text-[10.5px] leading-relaxed">{item.prompt}</p>
                                            <Link href="/galeri" className="inline-flex text-[9.5px] font-medium text-accent-foreground hover:underline">Lihat selengkapnya</Link>
                                        </figcaption>
                                    </figure>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
