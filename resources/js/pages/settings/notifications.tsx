import { Head, useForm } from '@inertiajs/react';
import { Bell, Check, Globe, Mail, MessageSquare, Send } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Settings = {
    email_digest: boolean;
    notify_product: boolean;
    notify_usage: boolean;
    notify_security: boolean;
};

const activities: { key: keyof Settings; label: string; description: string }[] = [
    { key: 'notify_product', label: 'Pembaruan produk', description: 'Rilis fitur, model baru, dan perubahan antarmuka.' },
    { key: 'notify_usage', label: 'Peringatan kuota', description: 'Pemakaian token melewati 80% kapasitas paket.' },
    { key: 'notify_security', label: 'Keamanan akun', description: 'Login baru, perubahan kata sandi, dan passkey.' },
    { key: 'email_digest', label: 'Ringkasan berkala', description: 'Rekap aktivitas workspace dan konsumsi token.' },
];

export default function NotificationSettings({ settings }: { settings: Settings }) {
    const form = useForm<Settings>({
        email_digest: Boolean(settings.email_digest),
        notify_product: Boolean(settings.notify_product),
        notify_usage: Boolean(settings.notify_usage),
        notify_security: Boolean(settings.notify_security),
    });
    const [digest, setDigest] = useState<'harian' | 'mingguan' | 'bulanan'>('mingguan');
    const [quiet, setQuiet] = useState(true);

    const toggle = (key: keyof Settings) => {
        form.setData(key, !form.data[key]);
    };

    const save = () => {
        form.patch('/settings/notifikasi', {
            preserveScroll: true,
            onSuccess: () => toast.success('Preferensi notifikasi tersimpan.'),
        });
    };

    return (
        <>
            <Head title="Notifikasi & Email" />

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-[30px] font-semibold tracking-[-0.03em]">Notifikasi & Email</h1>
                    <p className="mt-1 text-[12px] text-muted-foreground">Atur kanal pengiriman, jenis aktivitas, dan waktu hening.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => toast.success('Email uji coba dikirim ke ' + 'alamat akun Anda.')} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-2 text-[10.5px] font-medium">
                        <Send className="size-3" />
                        Kirim Email Uji Coba
                    </button>
                    <button type="button" onClick={save} disabled={form.processing} className="rounded-full bg-ink px-3.5 py-2 text-[10.5px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink">
                        Simpan Preferensi
                    </button>
                </div>
            </div>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <p className="text-[13px] font-semibold">Saluran Pengiriman Notifikasi</p>
                <p className="text-[10.5px] text-muted-foreground">Pilih bagaimana Lumara menghubungi Anda.</p>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-border p-3">
                        <div className="flex items-center justify-between">
                            <span className="grid size-7 place-items-center rounded-lg bg-violet-soft"><Mail className="size-3.5 text-accent-foreground" /></span>
                            <span className="rounded-full bg-mint px-1.5 py-0.5 text-[8px] font-semibold text-emerald-700">Utama</span>
                        </div>
                        <p className="mt-2 text-[11.5px] font-medium">Email</p>
                        <p className="text-[9.5px] leading-4 text-muted-foreground">Ringkasan dan peringatan penting.</p>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={form.data.email_digest}
                            onClick={() => toggle('email_digest')}
                            className={cn('mt-2 relative h-5 w-9 rounded-full transition', form.data.email_digest ? 'bg-violet' : 'bg-border')}
                        >
                            <span className={cn('absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-all', form.data.email_digest ? 'left-[18px]' : 'left-0.5')} />
                        </button>
                    </div>

                    <div className="rounded-xl border border-border p-3">
                        <div className="flex items-center justify-between">
                            <span className="grid size-7 place-items-center rounded-lg bg-sky"><Bell className="size-3.5 text-[#3b62c9]" /></span>
                            <span className="rounded-full bg-sky px-1.5 py-0.5 text-[8px] font-semibold text-[#3b62c9]">Aktif</span>
                        </div>
                        <p className="mt-2 text-[11.5px] font-medium">In-App</p>
                        <p className="text-[9.5px] leading-4 text-muted-foreground">Lonceng dan toast di dalam aplikasi.</p>
                        <span className="mt-2 inline-flex items-center gap-1 text-[9px] text-emerald-600"><Check className="size-2.5" />Selalu aktif</span>
                    </div>

                    <div className="rounded-xl border border-dashed border-border p-3">
                        <div className="flex items-center justify-between">
                            <span className="grid size-7 place-items-center rounded-lg bg-secondary"><Globe className="size-3.5 text-muted-foreground" /></span>
                            <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[8px] font-semibold text-muted-foreground">Segera</span>
                        </div>
                        <p className="mt-2 text-[11.5px] font-medium">Webhook / Slack</p>
                        <p className="text-[9.5px] leading-4 text-muted-foreground">Kirim event ke endpoint tim Anda.</p>
                        <button type="button" disabled className="mt-2 rounded-full border border-border px-2 py-1 text-[9px] text-muted-foreground">Hubungkan</button>
                    </div>
                </div>
            </section>

            <section className="overflow-hidden rounded-[16px] border border-border bg-card">
                <div className="flex items-center justify-between px-5 py-4">
                    <div>
                        <p className="text-[13px] font-semibold">Preferensi Notifikasi Aktivitas AI</p>
                        <p className="text-[10.5px] text-muted-foreground">Tentukan kanal untuk setiap jenis kejadian.</p>
                    </div>
                    <MessageSquare className="size-4 text-muted-foreground" />
                </div>

                <div className="grid grid-cols-[1fr_repeat(3,64px)] items-center gap-2 border-y border-border bg-secondary/40 px-5 py-2 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    <span>Jenis aktivitas</span>
                    <span className="text-center">Email</span>
                    <span className="text-center">In-App</span>
                    <span className="text-center">Browser</span>
                </div>

                {activities.map((activity) => (
                    <div key={activity.key} className="grid grid-cols-[1fr_repeat(3,64px)] items-center gap-2 border-b border-border px-5 py-3 last:border-0">
                        <div className="min-w-0">
                            <p className="text-[11.5px] font-medium">{activity.label}</p>
                            <p className="truncate text-[9.5px] text-muted-foreground">{activity.description}</p>
                        </div>
                        <div className="flex justify-center">
                            <input type="checkbox" checked={form.data[activity.key]} onChange={() => toggle(activity.key)} className="size-3.5 rounded border-border accent-[color:var(--color-violet)]" />
                        </div>
                        <div className="flex justify-center">
                            <span className="grid size-3.5 place-items-center rounded bg-violet-soft"><Check className="size-2.5 text-accent-foreground" /></span>
                        </div>
                        <div className="flex justify-center">
                            <input type="checkbox" checked={form.data[activity.key]} onChange={() => toggle(activity.key)} className="size-3.5 rounded border-border accent-[color:var(--color-violet)]" />
                        </div>
                    </div>
                ))}
            </section>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <p className="text-[13px] font-semibold">Ringkasan Berkala & Waktu Hening</p>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    {[
                        { key: 'harian', label: 'Harian', hint: 'Setiap pukul 18.00' },
                        { key: 'mingguan', label: 'Mingguan', hint: 'Setiap Senin pagi' },
                        { key: 'bulanan', label: 'Bulanan', hint: 'Tanggal 1 setiap bulan' },
                    ].map((option) => (
                        <button
                            key={option.key}
                            type="button"
                            onClick={() => {
                                setDigest(option.key as typeof digest);
                                if (!form.data.email_digest) {
                                    form.setData('email_digest', true);
                                }
                            }}
                            className={cn('rounded-xl border p-3 text-left transition', digest === option.key ? 'border-violet ring-2 ring-violet/15' : 'border-border')}
                        >
                            <span className="flex items-center gap-1.5 text-[11px] font-medium">
                                <span className={cn('grid size-3.5 place-items-center rounded-full border', digest === option.key ? 'border-violet bg-violet' : 'border-border')}>
                                    {digest === option.key && <span className="size-1.5 rounded-full bg-white" />}
                                </span>
                                {option.label}
                            </span>
                            <span className="mt-1 block pl-5 text-[9.5px] text-muted-foreground">{option.hint}</span>
                        </button>
                    ))}
                </div>

                <label className="mt-3 flex items-start justify-between gap-3 rounded-xl bg-secondary/50 p-3">
                    <span>
                        <span className="block text-[11px] font-medium">Waktu hening (Quiet Hours)</span>
                        <span className="block text-[10px] text-muted-foreground">Tunda notifikasi non-darurat antara 22.00 – 07.00.</span>
                    </span>
                    <button type="button" role="switch" aria-checked={quiet} onClick={() => setQuiet((current) => !current)} className={cn('relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition', quiet ? 'bg-violet' : 'bg-border')}>
                        <span className={cn('absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-all', quiet ? 'left-[18px]' : 'left-0.5')} />
                    </button>
                </label>
            </section>

            <div className="flex items-center justify-between rounded-[16px] border border-border bg-card px-4 py-3">
                <span className="text-[9.5px] text-muted-foreground">{form.recentlySuccessful ? 'Preferensi notifikasi tersimpan.' : 'Terakhir disimpan: baru saja'}</span>
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => form.reset()} className="rounded-full border border-border px-3 py-1.5 text-[10.5px] font-medium">Batal</button>
                    <button type="button" onClick={save} disabled={form.processing} className="rounded-full bg-ink px-3.5 py-1.5 text-[10.5px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink">
                        Simpan Perubahan
                    </button>
                </div>
            </div>
        </>
    );
}
