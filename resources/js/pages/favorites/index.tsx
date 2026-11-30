import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, ChevronDown, Code2, Download, FileText, Image as ImageIcon, LayoutGrid, PenLine, Play, Plus, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';

type ConversationItem = { uuid: string; title: string; mode: string; updated_at: string | null };
type GenerationItem = { uuid: string; prompt: string; images: string[] };

const modeTint: Record<string, string> = {
    menulis: 'bg-violet-soft text-accent-foreground',
    pemrograman: 'bg-sky text-[#3b62c9]',
    edukasi: 'bg-mint text-emerald-700',
    gambar: 'bg-peach text-amber-700',
};

export default function FavoritesIndex({
    conversations,
    generations,
}: {
    conversations: ConversationItem[];
    generations: GenerationItem[];
}) {
    const [filter, setFilter] = useState<'all' | 'text' | 'image' | 'code'>('all');

    const counts = {
        all: conversations.length + generations.length,
        text: conversations.filter((item) => item.mode === 'menulis' || item.mode === 'edukasi').length,
        image: generations.length,
        code: conversations.filter((item) => item.mode === 'pemrograman').length,
    };

    const showConversations = useMemo(() => filter === 'all' || filter === 'text' || filter === 'code', [filter]);
    const showImages = filter === 'all' || filter === 'image';

    return (
        <>
            <Head title="Favorit & Riwayat" />
            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="text-[10.5px] text-muted-foreground">
                            Ruang Kerja <span className="mx-1 text-border">›</span>
                            <span className="text-foreground/80">Favorit & Riwayat</span>
                        </p>
                        <h1 className="mt-1 text-[30px] font-semibold tracking-[-0.035em] lg:text-[36px]">Favorit & Riwayat</h1>
                        <p className="mt-1.5 max-w-lg text-[12.5px] leading-6 text-muted-foreground">
                            Akses cepat karya tersimpan dan pantau seluruh jejak aktivitas pembuatan AI Anda secara terpusat.
                        </p>
                    </div>
                    <div className="flex items-center gap-0.5 rounded-xl bg-card p-1 ring-1 ring-border">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-background px-3 py-1.5 text-[11px] font-medium shadow-sm">
                            <Star className="size-3.5 fill-amber-400 text-amber-400" />
                            Favorit
                            <span className="rounded bg-violet-soft px-1 text-[9px] text-accent-foreground">{counts.all}</span>
                        </span>
                        <Link href="/riwayat" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] text-muted-foreground hover:text-foreground">
                            <ImageIcon className="size-3.5" />
                            Riwayat
                        </Link>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { key: 'all', label: 'Semua Favorit', count: counts.all },
                            { key: 'text', label: 'Teks & Salinan', count: counts.text },
                            { key: 'image', label: 'Gambar & Sketsa', count: counts.image },
                            { key: 'code', label: 'Skrip Kode', count: counts.code },
                        ].map((option) => (
                            <button
                                key={option.key}
                                type="button"
                                onClick={() => setFilter(option.key as typeof filter)}
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] transition',
                                    filter === option.key ? 'bg-ink font-medium text-white dark:bg-white dark:text-ink' : 'bg-card text-foreground/70 ring-1 ring-border',
                                )}
                            >
                                {option.label} ({option.count})
                            </button>
                        ))}
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-1.5 text-[10px] ring-1 ring-border">
                            <span className="text-muted-foreground">Urutkan:</span>
                            Terbaru Ditambahkan
                            <ChevronDown className="size-3 text-muted-foreground" />
                        </span>
                        <span className="grid size-7 place-items-center rounded-lg bg-card ring-1 ring-border"><LayoutGrid className="size-3.5" /></span>
                    </div>
                </div>

                <div className="columns-1 gap-3 sm:columns-2 xl:columns-3 [&>*]:mb-3">
                    {showImages &&
                        generations.map((item) => (
                            <figure key={item.uuid} className="break-inside-avoid overflow-hidden rounded-[16px] border border-border bg-card">
                                <div className="relative">
                                    {item.images[0] ? (
                                        <img src={item.images[0]} alt={item.prompt} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                                    ) : (
                                        <div className="grid aspect-[4/3] place-items-center bg-secondary"><ImageIcon className="size-5 text-muted-foreground" /></div>
                                    )}
                                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-card/95 px-1.5 py-0.5 text-[9px] font-medium">
                                        <ImageIcon className="size-2.5 text-violet" />
                                        Teks ke Gambar
                                    </span>
                                    <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-card">
                                        <Star className="size-3 fill-amber-400 text-amber-400" />
                                    </span>
                                    <span className="absolute bottom-2 left-2 rounded bg-ink/70 px-1.5 py-0.5 text-[8.5px] text-white">Aspek Rasio 16:9 · Ultra HD</span>
                                </div>
                                <figcaption className="space-y-1.5 p-3">
                                    <div className="flex items-center justify-between text-[9px]">
                                        <span className="text-muted-foreground">15 Jan 2026</span>
                                        <span className="rounded bg-sky px-1.5 py-0.5 text-[8.5px] text-[#3b62c9]">Model v4.2</span>
                                    </div>
                                    <p className="text-[13px] font-semibold leading-snug">{item.prompt.slice(0, 44)}…</p>
                                    <p className="line-clamp-2 text-[11px] text-muted-foreground">“{item.prompt}”</p>
                                    <div className="flex items-center gap-1.5 pt-1">
                                        <span className="grid size-6 place-items-center rounded-md bg-secondary"><Download className="size-3" /></span>
                                        <span className="grid size-6 place-items-center rounded-md bg-secondary"><ImageIcon className="size-3" /></span>
                                        <Link href="/galeri" className="ml-auto inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-[9.5px] font-medium">
                                            Buka di Galeri
                                            <ArrowUpRight className="size-2.5" />
                                        </Link>
                                    </div>
                                </figcaption>
                            </figure>
                        ))}

                    {showConversations &&
                        conversations.map((item) => {
                            const isCode = item.mode === 'pemrograman';

                            return (
                                <article key={item.uuid} className={cn('break-inside-avoid overflow-hidden rounded-[16px] border p-3', isCode ? 'border-ink/80 bg-[#111114] text-white' : 'border-border bg-card')}>
                                    <div className="flex items-center justify-between">
                                        <span className={cn('inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-medium', isCode ? 'bg-white/10 text-white/80' : modeTint[item.mode] ?? 'bg-secondary text-muted-foreground')}>
                                            {isCode ? <Code2 className="size-2.5" /> : <PenLine className="size-2.5" />}
                                            {isCode ? 'Kode & Chat' : 'Menulis AI'}
                                        </span>
                                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                                    </div>

                                    <div className={cn('mt-2.5 rounded-lg p-2.5', isCode ? 'bg-white/5 font-mono text-[10px] leading-5 text-white/70' : 'bg-secondary/60 text-[10.5px] leading-5 text-foreground/75')}>
                                        {isCode ? (
                                            <>
                                                <p className="text-white/40">async def</p>
                                                <p><span className="text-violet-soft">tokenize_stream</span>(payload: TextBatch):</p>
                                                <p className="pl-3">tokens = await engine.encode(payload.content)</p>
                                                <p className="pl-3">return TokenSummary(tokens)</p>
                                            </>
                                        ) : (
                                            <>
                                                <p className="text-[8.5px] uppercase tracking-wide text-muted-foreground">Pitch deck · slide value proposition</p>
                                                <p className="mt-1">“Menghubungkan imajinasi arsitek dan seniman produk dengan kecerdasan visual presisi tinggi dalam satu alur.”</p>
                                            </>
                                        )}
                                    </div>

                                    <div className={cn('mt-2 flex items-center justify-between text-[9px]', isCode ? 'text-white/40' : 'text-muted-foreground')}>
                                        <span>{isCode ? 'Python 3.12 · Pydantic v2' : '1.480 Kata · Tone Persuasif'}</span>
                                        <span>{isCode ? '42 baris' : 'Markdown'}</span>
                                    </div>

                                    <p className={cn('mt-2 text-[13px] font-semibold leading-snug', isCode && 'text-white')}>{item.title}</p>
                                    <p className={cn('mt-1 line-clamp-2 text-[11px]', isCode ? 'text-white/55' : 'text-muted-foreground')}>
                                        {isCode ? 'Optimasi thread-pool non-blocking untuk throughput pemrosesan dokumen masif.' : 'Kompilasi narasi value proposition, 5 slide utama investor deck, dan headline hero.'}
                                    </p>

                                    <div className="mt-2 flex items-center gap-1.5">
                                        <span className={cn('grid size-6 place-items-center rounded-md', isCode ? 'bg-white/10' : 'bg-secondary')}>
                                            <Code2 className="size-3" />
                                        </span>
                                        <span className={cn('grid size-6 place-items-center rounded-md', isCode ? 'bg-white/10' : 'bg-secondary')}>
                                            {isCode ? <Play className="size-3" /> : <Download className="size-3" />}
                                        </span>
                                        <Link
                                            href={`/chat/${item.uuid}`}
                                            className={cn('ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-[9.5px] font-medium', isCode ? 'bg-white/10 text-white' : 'bg-secondary')}
                                        >
                                            {isCode ? 'Buka di Chat' : 'Buka Dokumen'}
                                            <ArrowUpRight className="size-2.5" />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}

                    <div className="break-inside-avoid rounded-[16px] border border-dashed border-border bg-secondary/40 p-6 text-center">
                        <span className="mx-auto grid size-10 place-items-center rounded-full bg-violet-soft"><Plus className="size-4 text-accent-foreground" /></span>
                        <p className="mt-2.5 text-[13px] font-semibold">Simpan Karya Baru</p>
                        <p className="mx-auto mt-1 max-w-[220px] text-[10.5px] leading-5 text-muted-foreground">
                            Klik ikon bintang pada setiap gambar, dialog chat, atau cuplikan kode untuk menyimpannya di sini.
                        </p>
                        <Link href="/dashboard" className="mt-3 inline-flex rounded-full bg-ink px-3.5 py-2 text-[10.5px] font-medium text-white dark:bg-white dark:text-ink">
                            Mulai Kreasi Baru
                        </Link>
                    </div>

                    <div className="break-inside-avoid rounded-[16px] border border-border bg-card p-4">
                        <div className="flex items-center justify-between">
                            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Distribusi Koleksi</p>
                            <span className="grid size-6 place-items-center rounded-full bg-secondary"><FileText className="size-3" /></span>
                        </div>
                        <div className="mt-3 flex items-center gap-4">
                            <div className="relative size-20 shrink-0 rounded-full bg-[conic-gradient(#7c5cff_0_45%,#3b82f6_45%_75%,#f0b27a_75%_100%)]">
                                <div className="absolute inset-[9px] rounded-full bg-card" />
                            </div>
                            <div className="min-w-0 flex-1 space-y-1.5 text-[10px]">
                                <p className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-violet" />Gambar & Sketsa<span className="ml-auto text-muted-foreground">{counts.image} item</span></p>
                                <p className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#3b82f6]" />Teks & Dokumen<span className="ml-auto text-muted-foreground">{counts.text} item</span></p>
                                <p className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-peach" />Skrip Kode<span className="ml-auto text-muted-foreground">{counts.code} item</span></p>
                            </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between rounded-lg bg-secondary/60 px-2.5 py-1.5 text-[9px] text-muted-foreground">
                            <span>Tersinkronisasi otomatis</span>
                            <span>100% Aman</span>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
