import { Head, Link } from '@inertiajs/react';
import { Download, LayoutGrid, Rows3, Search, Sparkles, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Item = {
    uuid: string;
    prompt: string;
    style: string | null;
    kind: string;
    aspect_ratio: string;
    is_favorite: boolean;
    images: string[];
    created_at: string | null;
};

type Counts = { all: number; text: number; sketch: number };

export default function GalleryIndex({ generations, counts }: { generations: Item[]; counts: Counts }) {
    const [filter, setFilter] = useState<'all' | 'text' | 'sketch'>('all');
    const [ratio, setRatio] = useState('Semua');
    const [style, setStyle] = useState('Semua');
    const [query, setQuery] = useState('');
    const [dense, setDense] = useState(false);

    const styles = useMemo(() => ['Semua', ...Array.from(new Set(generations.map((item) => item.style).filter(Boolean) as string[]))], [generations]);
    const ratios = useMemo(() => ['Semua', ...Array.from(new Set(generations.map((item) => item.aspect_ratio)))], [generations]);

    const visible = useMemo(
        () =>
            generations.filter((item) => {
                if (filter === 'text' && item.kind !== 'text-to-image') {
                    return false;
                }

                if (filter === 'sketch' && item.kind !== 'sketch-to-image') {
                    return false;
                }

                if (ratio !== 'Semua' && item.aspect_ratio !== ratio) {
                    return false;
                }

                if (style !== 'Semua' && item.style !== style) {
                    return false;
                }

                return query === '' || item.prompt.toLowerCase().includes(query.toLowerCase());
            }),
        [filter, generations, query, ratio, style],
    );

    const reset = () => {
        setRatio('Semua');
        setStyle('Semua');
        setQuery('');
    };

    return (
        <>
            <Head title="Galeri" />
            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-soft px-2.5 py-1 text-[10px] font-medium text-accent-foreground">
                                <Sparkles className="size-3" />
                                Arsip Visual Cerdas
                            </span>
                            <span className="text-[10px] text-muted-foreground">Penyimpanan Terpakai: 2.4 GB / 25 GB</span>
                        </div>
                        <h1 className="mt-2 max-w-md text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] lg:text-[40px]">
                            Galeri Karya Visual
                        </h1>
                        <p className="mt-2 max-w-md text-[12.5px] leading-6 text-muted-foreground">
                            Koleksi hasil generasi Teks ke Gambar dan Sketsa ke Gambar dengan metadata prompt lengkap, parameter difusi, dan riwayat revisi model.
                        </p>
                    </div>
                    <div className="flex flex-col items-end gap-2 self-end">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    placeholder="Cari prompt, model, atau gaya..."
                                    className="h-9 w-56 rounded-xl border border-border bg-card pl-9 pr-10 text-[11px] outline-none focus:border-violet/40"
                                />
                                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border px-1 text-[9px] text-muted-foreground">⌘F</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => toast.success('Metadata koleksi disiapkan untuk diekspor.')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-[11px] font-medium"
                            >
                                <Download className="size-3.5" />
                                Ekspor Koleksi
                            </button>
                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-mint px-2.5 py-2 text-[10.5px] font-medium text-emerald-700">
                                <span className="size-1.5 rounded-full bg-emerald-500" />
                                Total {counts.all} Karya Visual
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 rounded-[16px] border border-border bg-card p-2">
                    <div className="flex items-center gap-0.5 rounded-lg bg-secondary/70 p-0.5">
                        {[
                            { key: 'all', label: 'Semua', count: counts.all },
                            { key: 'text', label: 'Teks ke Gambar', count: counts.text },
                            { key: 'sketch', label: 'Sketsa ke Gambar', count: counts.sketch },
                        ].map((option) => (
                            <button
                                key={option.key}
                                type="button"
                                onClick={() => setFilter(option.key as typeof filter)}
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[10.5px] transition',
                                    filter === option.key ? 'bg-ink font-medium text-white dark:bg-white dark:text-ink' : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {option.label}
                                <span className={cn('rounded px-1 text-[9px]', filter === option.key ? 'bg-white/15' : 'bg-secondary')}>{option.count}</span>
                            </button>
                        ))}
                    </div>

                    <div className="ml-auto flex items-center gap-2">
                        <select value={ratio} onChange={(event) => setRatio(event.target.value)} className="h-8 rounded-lg border border-border bg-card px-2 text-[10.5px]">
                            {ratios.map((option) => <option key={option} value={option}>Rasio: {option}</option>)}
                        </select>
                        <select value={style} onChange={(event) => setStyle(event.target.value)} className="h-8 rounded-lg border border-border bg-card px-2 text-[10.5px]">
                            {styles.map((option) => <option key={option} value={option}>Gaya: {option}</option>)}
                        </select>
                        <div className="flex items-center gap-0.5 rounded-lg bg-secondary/70 p-0.5">
                            <button type="button" onClick={() => setDense(false)} className={cn('grid size-7 place-items-center rounded-md', !dense && 'bg-card shadow-sm')} aria-label="Grid">
                                <LayoutGrid className="size-3.5" />
                            </button>
                            <button type="button" onClick={() => setDense(true)} className={cn('grid size-7 place-items-center rounded-md', dense && 'bg-card shadow-sm')} aria-label="Rapat">
                                <Rows3 className="size-3.5" />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-muted-foreground">Filter aktif:</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5">Rasio: {ratio}</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5">Gaya: {style}</span>
                    </div>
                    <button type="button" onClick={reset} className="font-medium text-accent-foreground hover:underline">↺ Reset Filter</button>
                </div>

                {visible.length === 0 ? (
                    <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-border bg-card/60 text-center">
                        <span className="grid size-11 place-items-center rounded-xl bg-secondary"><Sparkles className="size-4 text-muted-foreground" /></span>
                        <p className="text-[12.5px] font-medium">Belum ada karya yang cocok</p>
                        <p className="max-w-xs text-[11px] text-muted-foreground">Ubah filter atau mulai buat gambar baru di studio.</p>
                        <Link href="/buat/teks-ke-gambar" className="mt-1 rounded-full bg-ink px-3.5 py-2 text-[11px] font-medium text-white">Buka studio</Link>
                    </div>
                ) : (
                    <div className={cn('gap-3', dense ? 'grid sm:grid-cols-3 xl:grid-cols-4' : 'columns-1 sm:columns-2 xl:columns-3 [&>*]:mb-3')}>
                        {visible.flatMap((item, itemIndex) =>
                            (item.images.length > 0 ? item.images.slice(0, 1) : [null]).map((image, imageIndex) => (
                                <figure key={`${item.uuid}-${imageIndex}`} className="break-inside-avoid overflow-hidden rounded-[14px] border border-border bg-card">
                                    <div className="relative">
                                        {image ? (
                                            <img src={image} alt={item.prompt} className={cn('w-full object-cover', !dense && itemIndex % 5 === 1 ? 'aspect-[4/5]' : 'aspect-[4/3]')} loading="lazy" />
                                        ) : (
                                            <div className="grid aspect-[4/3] place-items-center bg-secondary text-[10px] text-muted-foreground">Tanpa pratinjau</div>
                                        )}
                                        {item.is_favorite && (
                                            <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-white/90">
                                                <Star className="size-3 fill-amber-400 text-amber-400" />
                                            </span>
                                        )}
                                    </div>
                                    <figcaption className="space-y-1.5 p-3">
                                        <div className="flex items-center justify-between text-[9.5px]">
                                            <span className="inline-flex items-center gap-1 font-medium text-accent-foreground">
                                                <Sparkles className="size-3" />
                                                {item.kind === 'sketch-to-image' ? 'Sketsa ke Gambar' : 'Teks ke Gambar'}
                                            </span>
                                            <span className="text-muted-foreground">{item.created_at ?? 'baru saja'}</span>
                                        </div>
                                        <p className={cn('text-[11px] leading-relaxed', dense ? 'line-clamp-1' : 'line-clamp-2')}>{item.prompt}</p>
                                        {!dense && (
                                            <p className="text-[9px] text-muted-foreground">{item.style ?? 'Default'} · {item.aspect_ratio}</p>
                                        )}
                                    </figcaption>
                                </figure>
                            )),
                        )}
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[10px] text-muted-foreground">
                    <span>Menampilkan {visible.length} dari {counts.all} aset · <button type="button" className="text-accent-foreground">Pilih Banyak (Bulk Mode)</button></span>
                    <div className="flex items-center gap-1">
                        <span className="grid size-6 place-items-center rounded-md border border-border">‹</span>
                        <span className="grid size-6 place-items-center rounded-md bg-ink font-medium text-white">1</span>
                        <span className="grid size-6 place-items-center rounded-md border border-border">2</span>
                        <span className="px-1">…</span>
                        <span className="grid size-6 place-items-center rounded-md border border-border">25</span>
                        <span className="grid size-6 place-items-center rounded-md border border-border">›</span>
                    </div>
                </div>
            </div>
        </>
    );
}
