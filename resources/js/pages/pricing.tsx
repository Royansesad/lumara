import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Check, Minus, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { useState } from 'react';
import { LumaraLogo } from '@/components/lumara/logo';
import { formatNumber, rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Plan } from '@/types/lumara';

const comparison = [
    { label: 'Token AI per bulan', values: ['50.000', '400.000', '1.200.000'] },
    { label: 'Provider AI sendiri (BYOK)', values: [true, true, true] },
    { label: 'Studio gambar & sketsa', values: [false, true, true] },
    { label: 'Proyek tak terbatas', values: [false, true, true] },
    { label: 'Prioritas antrean rendering', values: [false, false, true] },
    { label: 'Log audit & SSO', values: [false, false, true] },
];

const faqs = [
    { q: 'Apakah harga sudah termasuk biaya provider AI?', a: 'Belum. Lumara memakai kunci API milik Anda (BYOK), sehingga biaya token dibayar langsung ke provider dengan harga mereka.' },
    { q: 'Bisakah berpindah paket kapan saja?', a: 'Bisa. Pada versi lokal ini perubahan paket dilakukan melalui halaman admin karena gateway pembayaran belum diaktifkan.' },
    { q: 'Apa yang terjadi jika kuota habis?', a: 'Percakapan tetap bisa dibuka, tetapi permintaan AI baru akan ditolak sampai kuota direset atau Anda melakukan top up.' },
];

export default function Pricing({ plans, currentPlan }: { plans: Plan[]; currentPlan?: string | null }) {
    const [yearly, setYearly] = useState(false);

    return (
        <>
            <Head title="Paket & Harga" />
            <div className="min-h-screen bg-background">
                <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
                    <Link href="/"><LumaraLogo subtitle="AI Workspace" /></Link>
                    <nav className="flex items-center gap-5 text-[12px]">
                        <Link href="/#fitur" className="hidden text-muted-foreground hover:text-foreground sm:block">Fitur</Link>
                        <Link href="/" className="hidden text-muted-foreground hover:text-foreground sm:block">Beranda</Link>
                        <Link href="/login" className="text-muted-foreground hover:text-foreground">Masuk</Link>
                        <Link href="/register" className="rounded-full bg-ink px-4 py-2 font-medium text-white dark:bg-white dark:text-ink">Mulai gratis</Link>
                    </nav>
                </header>

                <main className="mx-auto max-w-6xl px-6 pb-16">
                    <div className="mx-auto max-w-2xl pt-8 text-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-soft px-3 py-1 text-[10.5px] font-medium text-accent-foreground">
                            <Sparkles className="size-3" />
                            Harga transparan, tanpa biaya tersembunyi
                        </span>
                        <h1 className="mt-3 text-[36px] font-semibold leading-[1.05] tracking-[-0.035em] lg:text-[48px]">
                            Paket yang tumbuh bersama pekerjaan Anda
                        </h1>
                        <p className="mt-3 text-[13px] leading-7 text-muted-foreground">
                            Semua paket memakai kunci API Anda sendiri, jadi biaya provider tetap transparan dan bisa Anda kendalikan.
                        </p>

                        <div className="mt-5 inline-flex items-center gap-1 rounded-full bg-card p-1 text-[11px] ring-1 ring-border">
                            <button type="button" onClick={() => setYearly(false)} className={cn('rounded-full px-3 py-1.5', !yearly && 'bg-ink font-medium text-white dark:bg-white dark:text-ink')}>
                                Bulanan
                            </button>
                            <button type="button" onClick={() => setYearly(true)} className={cn('rounded-full px-3 py-1.5', yearly && 'bg-ink font-medium text-white dark:bg-white dark:text-ink')}>
                                Tahunan · hemat 20%
                            </button>
                        </div>
                    </div>

                    <div className="mt-8 grid gap-3 lg:grid-cols-3">
                        {plans.map((plan) => {
                            const active = plan.slug === currentPlan;
                            const price = yearly ? Math.round(plan.price_monthly * 10) : plan.price_monthly;
                            const dark = plan.is_popular;

                            return (
                                <div
                                    key={plan.id}
                                    className={cn(
                                        'relative flex flex-col rounded-[20px] border p-5',
                                        dark ? 'border-transparent bg-gradient-to-br from-[#1b1b22] to-[#26203f] text-white' : 'border-border bg-card',
                                    )}
                                >
                                    {dark && (
                                        <span className="absolute -top-2.5 left-5 rounded-full bg-violet px-2.5 py-1 text-[8.5px] font-semibold uppercase tracking-wide text-white">Paling populer</span>
                                    )}
                                    <p className={cn('text-[12px] font-semibold', dark && 'text-white')}>{plan.name}</p>
                                    <p className={cn('mt-0.5 text-[10.5px]', dark ? 'text-white/60' : 'text-muted-foreground')}>{plan.tagline}</p>
                                    <p className={cn('mt-3 text-[28px] font-semibold tracking-[-0.03em]', dark && 'text-white')}>
                                        {rupiah(price)}
                                        <span className={cn('text-[11px] font-normal', dark ? 'text-white/50' : 'text-muted-foreground')}> / {yearly ? 'tahun' : 'bulan'}</span>
                                    </p>
                                    <p className={cn('mt-0.5 text-[10px]', dark ? 'text-white/50' : 'text-muted-foreground')}>{formatNumber(plan.token_limit)} token per bulan</p>

                                    <ul className="mt-4 space-y-1.5">
                                        {(plan.features ?? []).slice(0, 5).map((feature) => (
                                            <li key={feature} className={cn('flex items-start gap-1.5 text-[11px]', dark ? 'text-white/75' : 'text-foreground/75')}>
                                                <Check className={cn('mt-0.5 size-3 shrink-0', dark ? 'text-emerald-400' : 'text-emerald-600')} />
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>

                                    <button
                                        type="button"
                                        disabled
                                        className={cn(
                                            'mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-[11.5px] font-medium',
                                            dark ? 'bg-white text-ink' : 'border border-border text-foreground/70',
                                        )}
                                    >
                                        {active ? 'Paket saat ini' : 'Aktifkan setelah integrasi pembayaran'}
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    <section className="mt-10 overflow-hidden rounded-[20px] border border-border bg-card">
                        <div className="grid grid-cols-[1.6fr_repeat(3,1fr)] gap-2 border-b border-border bg-secondary/40 px-5 py-2.5 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                            <span>Perbandingan fitur</span>
                            <span className="text-center">Pemula</span>
                            <span className="text-center">Kreator Pro</span>
                            <span className="text-center">Studio & Tim</span>
                        </div>
                        {comparison.map((row) => (
                            <div key={row.label} className="grid grid-cols-[1.6fr_repeat(3,1fr)] items-center gap-2 border-b border-border px-5 py-2.5 text-[11px] last:border-0">
                                <span className="text-foreground/80">{row.label}</span>
                                {row.values.map((value, index) => (
                                    <span key={index} className="flex justify-center">
                                        {typeof value === 'boolean' ? (
                                            value ? <Check className="size-3.5 text-emerald-600" /> : <Minus className="size-3.5 text-muted-foreground/40" />
                                        ) : (
                                            <span className="text-[10.5px] text-muted-foreground">{value}</span>
                                        )}
                                    </span>
                                ))}
                            </div>
                        ))}
                    </section>

                    <div className="mt-8 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
                        <section className="rounded-[20px] border border-border bg-card p-5">
                            <p className="text-[14px] font-semibold">Pertanyaan umum</p>
                            <div className="mt-2 divide-y divide-border">
                                {faqs.map((faq) => (
                                    <div key={faq.q} className="py-2.5">
                                        <p className="text-[11.5px] font-medium">{faq.q}</p>
                                        <p className="mt-1 text-[10.5px] leading-5 text-muted-foreground">{faq.a}</p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="flex flex-col justify-between rounded-[20px] border border-border bg-gradient-to-br from-violet-soft via-card to-sky/60 p-5">
                            <div>
                                <span className="grid size-9 place-items-center rounded-xl bg-card"><ShieldCheck className="size-4 text-accent-foreground" /></span>
                                <p className="mt-3 text-[14px] font-semibold">Butuh paket khusus tim?</p>
                                <p className="mt-1 text-[10.5px] leading-5 text-muted-foreground">Kuota per anggota, SSO, log audit, dan SLA 99.99% untuk organisasi.</p>
                                <p className="mt-3 flex items-center gap-1 text-[10.5px] text-muted-foreground">
                                    <Star className="size-3 fill-amber-400 text-amber-400" />
                                    Digunakan 128 tim produk di Indonesia
                                </p>
                            </div>
                            <Link href="/register" className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink">
                                Mulai sekarang
                                <ArrowRight className="size-3.5" />
                            </Link>
                        </section>
                    </div>
                </main>
            </div>
        </>
    );
}
