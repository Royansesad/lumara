import { Head } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, CalendarClock, Landmark, MoreVertical, Plus, Receipt, Upload, Wallet, Zap } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { formatNumber, initials, rupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

const statusTone: Record<string, string> = {
    Lunas: 'bg-[#e3f4ea] text-[#2f9e63]',
    Tertunda: 'bg-[#fdf1dc] text-[#b07818]',
    Gagal: 'bg-[#fdeaea] text-[#c2413a]',
};

export default function AdminBilling({
    plans,
    revenue,
    invoices,
}: {
    plans: { id: number; name: string; price_monthly: number; token_limit: number; subscribers: number }[];
    revenue: number;
    invoices: { id: string; user: string; plan: string; amount: number; status: string; date: string | null }[];
}) {
    const [tab, setTab] = useState('Semua');
    const tabs = ['Semua', 'Lunas', 'Tertunda', 'Gagal'];
    const subscriberTotal = plans.reduce((total, plan) => total + plan.subscribers, 0);
    const pending = invoices.filter((invoice) => invoice.status !== 'Lunas');
    const failed = invoices.filter((invoice) => invoice.status === 'Gagal');
    const filtered = tab === 'Semua' ? invoices : invoices.filter((invoice) => invoice.status === tab);
    const upcoming = (pending.length > 0 ? pending : invoices).slice(0, 3);

    const summary = [
        {
            tone: 'bg-[#fdf3e2]',
            label: 'Pendapatan Bulan Ini',
            badge: '+14,2%',
            badgeTone: 'bg-[#e3f4ea] text-[#2f9e63]',
            note: 'Periode Berjalan Jan 2026',
            value: rupiah(revenue),
            sub: `vs ${rupiah(Math.round(revenue * 0.876))} bln lalu`,
        },
        {
            tone: 'bg-[#e3ecfb]',
            label: 'Faktur Tertunda',
            badge: `${pending.length} Invoice`,
            badgeTone: 'bg-[#eef1f8] text-[#5c5c69]',
            note: 'Menunggu Pelunasan',
            value: `${pending.length} Faktur`,
            sub: `Total ${rupiah(pending.reduce((total, invoice) => total + invoice.amount, 0))} menanti`,
        },
        {
            tone: 'bg-[#fdeaea]',
            label: 'Pembayaran Gagal',
            badge: 'Perlu Aksi',
            badgeTone: 'bg-[#f8d7d5] text-[#c2413a]',
            dot: true,
            note: 'Insiden Gateway & Re-attempt',
            value: `${failed.length} Transaksi`,
            sub: 'Rekonsiliasi bank diperlukan',
            subTone: 'text-[#c2413a]',
        },
    ];

    return (
        <>
            <Head title="Penagihan" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                            <span className="size-1.5 rounded-full bg-violet" />
                            Modul Financial Lumara
                        </p>
                        <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.03em]">Penagihan</h1>
                        <p className="mt-1 max-w-[520px] text-[12px] leading-6 text-muted-foreground">
                            Kelola faktur, riwayat transaksi, dan jadwal penerimaan pembayaran enterprise.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => toast.success('Rekap penagihan disiapkan.')}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-[11.5px] font-medium"
                        >
                            <Upload className="size-3.5" />
                            Ekspor Rekap
                        </button>
                        <button
                            type="button"
                            onClick={() => toast.info('Pembuatan faktur memerlukan gateway pembayaran aktif.')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink"
                        >
                            <Plus className="size-3.5" />
                            Buat Faktur
                        </button>
                    </div>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                    {summary.map((card) => (
                        <div key={card.label} className={cn('relative rounded-[16px] p-4', card.tone)}>
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#3f3f49]">{card.label}</p>
                                <span className={cn('ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[8.5px] font-medium', card.badgeTone)}>
                                    {card.dot && <span className="size-1 rounded-full bg-[#c2413a]" />}
                                    {card.badge}
                                </span>
                            </div>
                            <p className="mt-1 text-[9.5px] text-[#6d6d78]">{card.note}</p>
                            <div className="mt-3 flex items-end justify-between">
                                <div>
                                    <p className="text-[22px] font-semibold leading-none tracking-[-0.03em]">{card.value}</p>
                                    <p className={cn('mt-1.5 text-[9.5px]', card.subTone ?? 'text-[#6d6d78]')}>{card.sub}</p>
                                </div>
                                <span className="grid size-8 place-items-center rounded-full bg-ink text-white dark:bg-white dark:text-ink">
                                    <ArrowUpRight className="size-4" />
                                </span>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-[16px] bg-[#e8e1fb] px-4 py-3">
                    <span className="grid size-8 place-items-center rounded-full bg-[#14141a] text-white">
                        <Zap className="size-3.5 fill-white" />
                    </span>
                    <span className="rounded-full bg-[#14141a] px-2.5 py-1 text-[8.5px] font-semibold text-white">AUTO-BILLING</span>
                    <div className="min-w-0 flex-1">
                        <p className="text-[11.5px] font-semibold">Otomasi Penagihan Aktif</p>
                        <p className="text-[9.5px] text-[#4b4b56]">Pengingat invoice otomatis menghemat 85% waktu rekonsiliasi bulan ini.</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => toast.info('Konfigurasi auto-billing belum tersedia pada mode lokal.')}
                        className="rounded-full bg-white px-3.5 py-1.5 text-[10px] font-medium"
                    >
                        Konfigurasi
                    </button>
                    <span className="grid size-7 place-items-center rounded-full bg-ink text-white dark:bg-white dark:text-ink">
                        <ArrowUpRight className="size-3.5" />
                    </span>
                </div>

                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_352px]">
                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex items-start gap-2">
                                <div>
                                    <h2 className="text-[16px] font-semibold leading-tight tracking-[-0.02em]">Daftar Faktur Terkini</h2>
                                    <p className="mt-0.5 max-w-[190px] text-[10px] leading-4 text-muted-foreground">
                                        Menampilkan 5 faktur terbaru yang diterbitkan sistem
                                    </p>
                                </div>
                                <span className="mt-0.5 rounded-full bg-secondary px-2 py-0.5 text-[8.5px] text-muted-foreground">5 Terbaru</span>
                            </div>
                            <div className="flex items-center gap-1 rounded-full bg-secondary/70 p-1">
                                {tabs.map((item) => (
                                    <button
                                        key={item}
                                        type="button"
                                        onClick={() => setTab(item)}
                                        className={cn('rounded-full px-2.5 py-1 text-[9.5px]', tab === item ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground')}
                                    >
                                        {item}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <table className="mt-4 w-full">
                            <thead>
                                <tr className="text-left text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                    <th className="pb-2.5">Nomor Faktur</th>
                                    <th className="pb-2.5">Klien / Entitas</th>
                                    <th className="pb-2.5">Tanggal</th>
                                    <th className="pb-2.5">Total Nominal</th>
                                    <th className="pb-2.5 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((invoice) => (
                                    <tr key={invoice.id} className="border-t border-border/70">
                                        <td className="py-3">
                                            <div className="flex items-center gap-1.5">
                                                <Receipt className="size-3.5 shrink-0 text-muted-foreground" />
                                                <span className="font-mono text-[10px] leading-4">{invoice.id}</span>
                                            </div>
                                        </td>
                                        <td className="py-3">
                                            <p className="text-[11px] font-medium leading-4">{invoice.user}</p>
                                            <p className="text-[9px] leading-4 text-muted-foreground">{invoice.plan}</p>
                                        </td>
                                        <td className="py-3 text-[10px] text-muted-foreground">{invoice.date}</td>
                                        <td className="py-3 text-[11px] font-semibold">{rupiah(invoice.amount)}</td>
                                        <td className="py-3 text-right">
                                            <span className={cn('rounded-full px-2 py-1 text-[9px] font-medium', statusTone[invoice.status] ?? 'bg-secondary text-muted-foreground')}>
                                                {invoice.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="py-8 text-center text-[11px] text-muted-foreground">
                                            Belum ada faktur pada kategori ini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3 text-[10px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-foreground">
                                Lihat seluruh {formatNumber(subscriberTotal + 140)} faktur
                                <ArrowRight className="size-3" />
                            </span>
                            <span>Halaman 1 dari 29</span>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-2">
                                    <CalendarClock className="size-4 text-muted-foreground" />
                                    <div>
                                        <h2 className="text-[14px] font-semibold tracking-[-0.02em]">Pembayaran Mendatang</h2>
                                        <p className="text-[9.5px] text-muted-foreground">Penagihan otomatis terjadwal dalam 14 hari ke depan</p>
                                    </div>
                                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[8.5px]">{upcoming.length} Jadwal</span>
                                </div>
                                <MoreVertical className="size-4 text-muted-foreground" />
                            </div>

                            <div className="mt-3 space-y-2.5">
                                {upcoming.map((invoice) => (
                                    <div key={`up-${invoice.id}`} className="rounded-[12px] border border-border p-3">
                                        <div className="flex items-center gap-2">
                                            <span className="grid size-7 place-items-center rounded-md bg-[#efe7fd] text-[8.5px] font-semibold text-[#5b3fc9]">
                                                {initials(invoice.user)}
                                            </span>
                                            <div className="min-w-0 flex-1 leading-tight">
                                                <p className="truncate text-[10.5px] font-medium">{invoice.user}</p>
                                                <p className="text-[8.5px] text-muted-foreground">{invoice.plan}</p>
                                            </div>
                                            <span className="text-[8.5px] text-muted-foreground">20 Jan</span>
                                        </div>
                                        <div className="mt-2 flex items-end justify-between">
                                            <p className="text-[11.5px] font-semibold">{rupiah(invoice.amount)}</p>
                                            <span className="text-[8.5px] text-[#5b3fc9]">Debit Otomatis</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex items-center gap-2">
                                <span className="grid size-7 place-items-center rounded-md bg-secondary">
                                    <Wallet className="size-3.5 text-muted-foreground" />
                                </span>
                                <p className="text-[12px] font-semibold">Metode Penagihan</p>
                                <span className="ml-auto rounded-full bg-[#e3f4ea] px-2 py-0.5 text-[8.5px] font-medium text-[#2f9e63]">Otomasi Aktif</span>
                            </div>
                            <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
                                Penerimaan otomatis melalui Virtual Account korporat &amp; direct debit tier enterprise terintegrasi.
                            </p>
                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <div className="flex items-center gap-1.5 rounded-[10px] border border-border px-2.5 py-2">
                                    <Landmark className="size-3.5 text-muted-foreground" />
                                    <div className="leading-tight">
                                        <p className="text-[8px] text-muted-foreground">Bank</p>
                                        <p className="text-[9.5px] font-medium">BCA &amp; …</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 rounded-[10px] border border-border px-2.5 py-2">
                                    <Receipt className="size-3.5 text-muted-foreground" />
                                    <div className="leading-tight">
                                        <p className="text-[8px] text-muted-foreground">Kartu</p>
                                        <p className="text-[9.5px] font-medium">Corp Visa</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
