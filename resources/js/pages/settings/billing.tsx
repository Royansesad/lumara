import { Head, Link } from '@inertiajs/react';
import { Check, CreditCard, Download, Sparkles, Wallet, Zap } from 'lucide-react';
import { formatNumber, rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Plan, WorkspaceSummary } from '@/types/lumara';

type BillingProps = {
    summary: WorkspaceSummary;
    plans: Plan[];
    subscription: { status: string; plan: string; started_at: string | null; renews_at: string | null } | null;
    invoices: { id: string; date: string; amount: number; status: string }[];
};

const topUps = [
    { label: 'Paket Kilat', tokens: 50_000, price: 29_000 },
    { label: 'Paket Standar', tokens: 150_000, price: 69_000, popular: true },
    { label: 'Paket Studio', tokens: 400_000, price: 149_000 },
];

export default function BillingSettings({ summary, plans, subscription, invoices }: BillingProps) {
    const percent = Math.min(100, summary.percent);

    return (
        <>
            <Head title="Langganan & Tagihan" />

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="flex items-center gap-2 text-[30px] font-semibold tracking-[-0.03em]">
                        Langganan & Tagihan
                        <span className="rounded-full bg-violet-soft px-2 py-0.5 text-[9px] font-semibold text-accent-foreground">PRO</span>
                    </h1>
                    <p className="mt-1 text-[12px] text-muted-foreground">Kelola paket, kuota token, dan riwayat transaksi workspace.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button type="button" className="rounded-full border border-border bg-card px-3 py-2 text-[10.5px] font-medium">Kelola Pembayaran</button>
                    <Link href="/paket" className="rounded-full bg-ink px-3.5 py-2 text-[10.5px] font-medium text-white dark:bg-white dark:text-ink">Upgrade Paket</Link>
                </div>
            </div>

            <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
                <section className="relative overflow-hidden rounded-[18px] bg-gradient-to-br from-[#1b1b22] via-[#141419] to-[#241f45] p-5 text-white">
                    <div className="absolute -right-10 -top-10 size-40 rounded-full bg-violet/25 blur-2xl" />
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[8.5px] font-semibold tracking-wide">PAKET AKTIF</span>
                    <p className="mt-2 text-[24px] font-semibold tracking-[-0.02em]">{subscription?.plan ?? summary.plan.name}</p>
                    <p className="mt-0.5 text-[11px] text-white/60">
                        {rupiah(summary.plan.price_monthly)} / bulan · {subscription?.status ?? 'aktif'}
                        {subscription?.renews_at ? ` · diperbarui ${subscription.renews_at}` : ''}
                    </p>

                    <ul className="mt-4 space-y-1.5">
                        {['Kunci API provider sendiri', 'Streaming tanpa batas antrean', 'Studio gambar & sketsa', 'Riwayat tak terbatas'].map((feature) => (
                            <li key={feature} className="flex items-center gap-1.5 text-[10.5px] text-white/75">
                                <Check className="size-3 text-emerald-400" />
                                {feature}
                            </li>
                        ))}
                    </ul>

                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
                        <div>
                            <p className="text-[13px] font-semibold">{formatNumber(summary.sessions)}</p>
                            <p className="text-[8.5px] text-white/50">Sesi</p>
                        </div>
                        <div>
                            <p className="text-[13px] font-semibold">{formatNumber(summary.images)}</p>
                            <p className="text-[8.5px] text-white/50">Gambar</p>
                        </div>
                        <div>
                            <p className="text-[13px] font-semibold">{formatNumber(summary.projects)}</p>
                            <p className="text-[8.5px] text-white/50">Proyek</p>
                        </div>
                    </div>
                </section>

                <section className="rounded-[18px] border border-border bg-card p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-[12.5px] font-semibold">Pemakaian Kuota AI</p>
                        <span className="text-[10px] font-semibold text-accent-foreground">{percent}%</span>
                    </div>

                    <div className="mt-3 flex items-center gap-4">
                        <div
                            className="relative size-20 shrink-0 rounded-full"
                            style={{ background: `conic-gradient(var(--color-violet) ${percent * 3.6}deg, var(--color-secondary) 0deg)` }}
                        >
                            <div className="absolute inset-[10px] grid place-items-center rounded-full bg-card">
                                <span className="text-[15px] font-semibold">{percent}%</span>
                            </div>
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                            <div>
                                <p className="flex justify-between text-[9.5px] text-muted-foreground"><span>Token</span><span>{formatNumber(summary.tokens_used)} / {formatNumber(summary.token_limit)}</span></p>
                                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-violet" style={{ width: `${percent}%` }} /></div>
                            </div>
                            <div>
                                <p className="flex justify-between text-[9.5px] text-muted-foreground"><span>Aset visual</span><span>{formatNumber(summary.images)} / 500</span></p>
                                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-[#3b82f6]" style={{ width: `${Math.min(100, (summary.images / 500) * 100)}%` }} /></div>
                            </div>
                            <div>
                                <p className="flex justify-between text-[9.5px] text-muted-foreground"><span>Proyek</span><span>{formatNumber(summary.projects)} / 50</span></p>
                                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-peach" style={{ width: `${Math.min(100, (summary.projects / 50) * 100)}%` }} /></div>
                            </div>
                        </div>
                    </div>

                    <p className="mt-3 rounded-lg bg-secondary/60 px-2.5 py-1.5 text-[9.5px] text-muted-foreground">
                        Reset otomatis pada {summary.plan.renews_at ?? 'awal bulan berikutnya'} · pembayaran nyata belum aktif di mode lokal.
                    </p>
                </section>
            </div>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-[13px] font-semibold">Top Up Kuota & Token</p>
                        <p className="text-[10.5px] text-muted-foreground">Tambahan token instan tanpa mengubah paket aktif.</p>
                    </div>
                    <Wallet className="size-4 text-muted-foreground" />
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    {topUps.map((pack) => (
                        <div key={pack.label} className={cn('rounded-xl border p-3', pack.popular ? 'border-violet ring-2 ring-violet/10' : 'border-border')}>
                            <div className="flex items-center justify-between">
                                <p className="text-[11px] font-medium">{pack.label}</p>
                                {pack.popular && <span className="rounded-full bg-violet-soft px-1.5 py-0.5 text-[8px] font-semibold text-accent-foreground">Populer</span>}
                            </div>
                            <p className="mt-1 text-[16px] font-semibold tracking-tight">{rupiah(pack.price)}</p>
                            <p className="text-[9.5px] text-muted-foreground">{formatNumber(pack.tokens)} token</p>
                            <button type="button" disabled className="mt-2 w-full rounded-full border border-border py-1.5 text-[9.5px] text-muted-foreground">Segera hadir</button>
                        </div>
                    ))}
                </div>
            </section>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <div className="flex items-center justify-between">
                    <p className="text-[13px] font-semibold">Bandingkan Paket</p>
                    <Link href="/paket" className="text-[10px] font-medium text-accent-foreground hover:underline">Lihat semua paket</Link>
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    {plans.map((plan) => {
                        const active = plan.slug === summary.plan.slug;

                        return (
                            <div key={plan.id} className={cn('rounded-xl border p-3.5', active ? 'border-violet bg-violet-soft/30' : 'border-border')}>
                                <div className="flex items-center justify-between">
                                    <p className="text-[11.5px] font-semibold">{plan.name}</p>
                                    {active && <span className="rounded-full bg-violet px-1.5 py-0.5 text-[8px] font-semibold text-white">Aktif</span>}
                                </div>
                                <p className="mt-1 text-[18px] font-semibold tracking-tight">{rupiah(plan.price_monthly)}</p>
                                <p className="text-[9px] text-muted-foreground">{formatNumber(plan.token_limit)} token / bulan</p>
                                <ul className="mt-2 space-y-1">
                                    {(plan.features ?? []).slice(0, 3).map((feature) => (
                                        <li key={feature} className="flex items-start gap-1 text-[9.5px] text-muted-foreground">
                                            <Check className="mt-0.5 size-2.5 shrink-0 text-emerald-600" />
                                            {feature}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </div>
            </section>

            <div className="grid gap-3 lg:grid-cols-[1fr_1.4fr]">
                <section className="rounded-[16px] border border-border bg-card p-5">
                    <p className="text-[13px] font-semibold">Metode Pembayaran</p>
                    <div className="mt-3 flex items-center gap-3 rounded-xl bg-gradient-to-br from-secondary to-violet-soft/60 p-3">
                        <span className="grid size-8 place-items-center rounded-lg bg-ink text-white"><CreditCard className="size-3.5" /></span>
                        <div>
                            <p className="text-[11px] font-medium">Visa •••• 4242</p>
                            <p className="text-[9.5px] text-muted-foreground">Kedaluwarsa 08/28</p>
                        </div>
                        <button type="button" disabled className="ml-auto rounded-full border border-border bg-card px-2.5 py-1 text-[9px] text-muted-foreground">Ubah</button>
                    </div>
                    <p className="mt-2 text-[9px] text-muted-foreground">Data kartu contoh. Gateway pembayaran belum terhubung.</p>
                </section>

                <section className="overflow-hidden rounded-[16px] border border-border bg-card">
                    <div className="flex items-center justify-between px-5 py-4">
                        <p className="text-[13px] font-semibold">Riwayat Transaksi</p>
                        <button type="button" className="inline-flex items-center gap-1 text-[10px] font-medium text-accent-foreground"><Download className="size-3" />Unduh</button>
                    </div>
                    <div className="grid grid-cols-[1fr_auto_auto] gap-2 border-y border-border bg-secondary/40 px-5 py-2 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                        <span>Invoice</span>
                        <span>Tanggal</span>
                        <span className="text-right">Jumlah</span>
                    </div>
                    {invoices.map((invoice) => (
                        <div key={invoice.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 border-b border-border px-5 py-2.5 text-[10.5px] last:border-0">
                            <span className="truncate font-mono text-[9.5px]">{invoice.id}</span>
                            <span className="text-muted-foreground">{invoice.date}</span>
                            <span className="text-right">
                                {rupiah(invoice.amount)}
                                <span className="ml-2 rounded-full bg-mint px-1.5 py-0.5 text-[8px] text-emerald-700">{invoice.status}</span>
                            </span>
                        </div>
                    ))}
                    <p className="flex items-center gap-1.5 px-5 py-2.5 text-[9px] text-muted-foreground">
                        <Sparkles className="size-2.5" />
                        Pembayaran nyata dinonaktifkan pada mode lokal. <Zap className="size-2.5" />
                    </p>
                </section>
            </div>
        </>
    );
}
