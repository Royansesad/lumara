import { Head } from '@inertiajs/react';
import { ArrowUpRight, CircleAlert, Play, Plus, SlidersHorizontal, Sparkles, Trash2, Workflow, Zap } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type Run = { id: number; status: string; output: string | null; duration_ms: number | null; user: string; created_at: string | null };

type Automation = {
    id: number;
    name: string;
    action: string;
    action_label: string;
    schedule: string;
    status: string;
    runs: number;
    last_run_at: string | null;
    history: Run[];
};

type ActionOption = { value: string; label: string; description: string };

const dots = ['bg-[#7c5cff]', 'bg-[#f5b13d]', 'bg-[#e8553f]', 'bg-[#4cb47e]'];

const schedules = ['Setiap 6 jam', 'Setiap hari 03:00', 'Setiap hari 23:00', 'Mingguan', 'Tanggal 1'];

export default function AdminAutomation({ automations, actions }: { automations: Automation[]; actions: ActionOption[] }) {
    const [rules, setRules] = useState(automations);
    const [name, setName] = useState('');
    const [action, setAction] = useState(actions[0]?.value ?? 'cache-clear');
    const [schedule, setSchedule] = useState(schedules[0]);
    const [busy, setBusy] = useState(false);
    const [running, setRunning] = useState<number | null>(null);

    const activeCount = rules.filter((rule) => rule.status === 'aktif').length;
    const pausedCount = rules.filter((rule) => rule.status !== 'aktif').length;
    const totalRuns = rules.reduce((total, rule) => total + rule.runs, 0);
    const activeAction = actions.find((option) => option.value === action);

    const toggle = async (rule: Automation) => {
        const next = rule.status === 'aktif' ? 'dijeda' : 'aktif';

        try {
            await api.patch(`/admin/otomasi/${rule.id}`, { status: next });
            setRules((current) => current.map((item) => (item.id === rule.id ? { ...item, status: next } : item)));
            toast.success(next === 'aktif' ? 'Otomasi diaktifkan.' : 'Otomasi dijeda.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memperbarui status otomasi.');
        }
    };

    const runNow = async (rule: Automation) => {
        if (!window.confirm(`Jalankan ${rule.action_label} sekarang? Tindakan ini langsung mengubah sistem.`)) {
            return;
        }

        setRunning(rule.id);

        try {
            const result = await api.post<{ runs: number; output: string; status: string; history: Run }>(`/admin/otomasi/${rule.id}/jalankan`, {});
            setRules((current) =>
                current.map((item) =>
                    item.id === rule.id
                        ? { ...item, runs: result.runs, last_run_at: 'baru saja', history: [result.history, ...item.history].slice(0, 10) }
                        : item,
                ),
            );

            if (result.status === 'selesai') {
                toast.success(`${rule.name} dijalankan dalam ${result.history.duration_ms ?? 0} ms.`);
            } else {
                toast.error(`Eksekusi gagal: ${result.output}`);
            }
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal menjalankan otomasi.');
        } finally {
            setRunning(null);
        }
    };

    const simulate = async () => {
        try {
            const result = await api.post<{ message: string }>('/admin/otomasi/uji', { action });
            toast.info(result.message);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Simulasi gagal dijalankan.');
        }
    };

    const store = async () => {
        if (name.trim() === '') {
            toast.error('Nama aturan wajib diisi.');
            return;
        }

        setBusy(true);

        try {
            const result = await api.post<{ rule: { id: number; name: string } }>('/admin/otomasi', { name, action, schedule });
            setRules((current) => [
                ...current,
                {
                    id: result.rule.id,
                    name: result.rule.name,
                    action,
                    action_label: activeAction?.label ?? action,
                    schedule,
                    status: 'aktif',
                    runs: 0,
                    last_run_at: null,
                    history: [],
                },
            ]);
            setName('');
            toast.success('Aturan otomasi disimpan.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal menyimpan aturan otomasi.');
        } finally {
            setBusy(false);
        }
    };

    const remove = async (rule: Automation) => {
        if (!window.confirm(`Hapus aturan ${rule.name}?`)) {
            return;
        }

        try {
            await api.del(`/admin/otomasi/${rule.id}`);
            setRules((current) => current.filter((item) => item.id !== rule.id));
            toast.success('Aturan otomasi dihapus.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal menghapus aturan.');
        }
    };

    const stats = [
        {
            tone: 'bg-[#e3ecfb]',
            label: 'Total Eksekusi Tercatat',
            value: formatNumber(totalRuns),
            sub: `${rules.length} aturan terpasang`,
            subTone: 'text-[#2f9e63]',
        },
        {
            tone: 'bg-[#fdf3e2]',
            label: 'Otomasi Aktif',
            value: formatNumber(activeCount),
            sub: `${activeCount} dari ${rules.length} aturan berjalan`,
            subTone: 'text-[#b07818]',
        },
        {
            tone: 'bg-[#fdeaea]',
            label: 'Aturan Dijeda',
            value: formatNumber(pausedCount),
            sub: pausedCount > 0 ? 'Tidak dijalankan otomatis' : 'Semua aturan berjalan',
            subTone: pausedCount > 0 ? 'text-[#c2413a]' : 'text-[#2f9e63]',
            warn: pausedCount > 0,
        },
    ];

    return (
        <>
            <Head title="Otomasi" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-[30px] font-semibold tracking-[-0.03em]">Otomasi</h1>
                        <p className="mt-1 max-w-[520px] text-[12px] leading-6 text-muted-foreground">
                            Kelola alur kerja pemeliharaan otomatis, penjadwalan inferensi, dan pemicu kendali biaya sistem AI.
                        </p>
                    </div>
                    <a
                        href="#editor-otomasi"
                        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink"
                    >
                        <Zap className="size-3.5" />
                        Deploy otomasi
                    </a>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                    {stats.map((stat) => (
                        <div key={stat.label} className={cn('relative rounded-[16px] p-4', stat.tone)}>
                            <div className="flex items-start justify-between">
                                <p className="text-[11px] font-medium">{stat.label}</p>
                                <span className="grid size-8 place-items-center rounded-full bg-ink text-white dark:bg-white dark:text-ink">
                                    <ArrowUpRight className="size-4" />
                                </span>
                            </div>
                            <p className="mt-2 text-[26px] font-semibold leading-none tracking-[-0.03em]">{stat.value}</p>
                            <p className={cn('mt-2 flex items-center gap-1 text-[9.5px]', stat.subTone)}>
                                {stat.warn ? <CircleAlert className="size-2.5" /> : <Sparkles className="size-2.5" />}
                                {stat.sub}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Daftar Aturan Terjadwal</h2>
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-[9px] text-muted-foreground">{rules.length} Aturan Konfigurasi</span>
                        </div>

                        <div className="mt-4 space-y-3">
                            {rules.length === 0 && (
                                <p className="rounded-[16px] border border-dashed border-border bg-card/60 px-4 py-6 text-center text-[11px] text-muted-foreground">
                                    Belum ada aturan otomasi. Buat aturan pertama dari editor di sebelah kanan.
                                </p>
                            )}

                            {rules.map((rule, index) => (
                                <div key={rule.id} className="rounded-[16px] border border-border bg-card p-4">
                                    <div className="flex items-start gap-2.5">
                                        <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', dots[index % dots.length])} />
                                        <div className="min-w-0 flex-1">
                                            <p className="text-[14px] font-semibold leading-tight tracking-[-0.02em]">{rule.name}</p>
                                            <p className="mt-0.5 text-[9.5px] text-muted-foreground">
                                                {rule.runs} kali eksekusi tercatat
                                                {rule.last_run_at ? ` · terakhir ${rule.last_run_at}` : ''}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={rule.status === 'aktif'}
                                            onClick={() => void toggle(rule)}
                                            className={cn(
                                                'relative h-6 w-11 shrink-0 rounded-full transition',
                                                rule.status === 'aktif' ? 'bg-[#14141a] dark:bg-white' : 'bg-border',
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    'absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-all dark:bg-[#14141a]',
                                                    rule.status === 'aktif' ? 'left-[22px]' : 'left-0.5',
                                                )}
                                            />
                                        </button>
                                    </div>

                                    <div className="mt-3 grid gap-1 sm:grid-cols-[92px_1fr]">
                                        <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Pemicu</p>
                                        <p className="text-[10.5px] leading-4 text-[#4b4b56]">
                                            Jadwal {rule.schedule.toLowerCase()} · {rule.status === 'aktif' ? 'berjalan otomatis' : 'sedang dijeda'}
                                        </p>
                                        <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-[#5b3fc9]">Tindakan</p>
                                        <p className="text-[10.5px] leading-4 text-[#5b3fc9]">{rule.action_label}</p>
                                    </div>

                                    {rule.history.length > 0 && (
                                        <details className="mt-3 rounded-[10px] bg-[#f7f6f9] px-3 py-2">
                                            <summary className="cursor-pointer text-[9.5px] font-medium text-[#4b4b56]">Riwayat eksekusi ({rule.history.length})</summary>
                                            <div className="mt-2 space-y-1.5">
                                                {rule.history.map((run) => (
                                                    <div key={run.id} className="rounded-[8px] bg-white px-2.5 py-1.5 text-[9px]">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span
                                                                className={cn(
                                                                    'rounded-full px-1.5 py-0.5 text-[8px] font-medium',
                                                                    run.status === 'selesai' ? 'bg-[#e3f4ea] text-[#2f9e63]' : 'bg-[#fdeaea] text-[#c2413a]',
                                                                )}
                                                            >
                                                                {run.status}
                                                            </span>
                                                            <span className="text-muted-foreground">{run.created_at}</span>
                                                            <span className="text-muted-foreground">{run.user}</span>
                                                            <span className="ml-auto text-muted-foreground">{run.duration_ms ?? 0} ms</span>
                                                        </div>
                                                        {run.output && <p className="mt-1 break-words font-mono text-[8.5px] text-[#6d6d78]">{run.output}</p>}
                                                    </div>
                                                ))}
                                            </div>
                                        </details>
                                    )}

                                    <div className="mt-3 flex items-center gap-2 border-t border-border/70 pt-2.5">
                                        <button
                                            type="button"
                                            onClick={() => void runNow(rule)}
                                            disabled={running === rule.id}
                                            className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[10px] font-medium disabled:opacity-50"
                                        >
                                            <Play className="size-2.5" />
                                            {running === rule.id ? 'Menjalankan...' : 'Jalankan sekarang'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void remove(rule)}
                                            className="ml-auto inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-destructive"
                                        >
                                            <Trash2 className="size-3" />
                                            Hapus
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div id="editor-otomasi" className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex items-start gap-2">
                            <Workflow className="mt-0.5 size-4 text-[#7c5cff]" />
                            <div>
                                <p className="text-[15px] font-semibold tracking-[-0.02em]">Editor Aturan Kerja</p>
                                <p className="text-[10px] text-muted-foreground">Konfigurasi pemicu logika dan tindakan otomatis.</p>
                            </div>
                        </div>

                        <label className="mt-5 block text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                            Nama aturan
                            <input
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="Bersihkan cache tiap malam"
                                className="mt-2 h-10 w-full rounded-full border border-border bg-card px-4 text-[11px] font-normal normal-case tracking-normal outline-none"
                            />
                        </label>

                        <p className="mt-4 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Jadwal Sistem</p>
                        <div className="relative mt-2">
                            <select
                                value={schedule}
                                onChange={(event) => setSchedule(event.target.value)}
                                className="h-10 w-full appearance-none rounded-full border border-border bg-card px-4 text-[11px] outline-none"
                            >
                                {schedules.map((option) => (
                                    <option key={option} value={option}>
                                        {option}
                                    </option>
                                ))}
                            </select>
                            <SlidersHorizontal className="pointer-events-none absolute right-4 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        </div>

                        <p className="mt-4 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Tindakan Otomatis</p>
                        <div className="relative mt-2">
                            <select
                                value={action}
                                onChange={(event) => setAction(event.target.value)}
                                className="h-10 w-full appearance-none rounded-full border border-border bg-card px-4 text-[11px] outline-none"
                            >
                                {actions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <SlidersHorizontal className="pointer-events-none absolute right-4 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        </div>

                        {activeAction && <p className="mt-2 rounded-[12px] bg-[#f7f5fd] p-3 text-[9.5px] leading-4 text-[#4b4b56]">{activeAction.description}</p>}

                        <div className="mt-6 flex items-center justify-end gap-2 border-t border-border/70 pt-4">
                            <button type="button" onClick={() => void simulate()} className="rounded-full border border-border px-4 py-2 text-[11px] font-medium">
                                Uji coba
                            </button>
                            <button
                                type="button"
                                onClick={() => void store()}
                                disabled={busy}
                                className="rounded-full bg-ink px-4 py-2 text-[11px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                            >
                                {busy ? 'Menyimpan...' : 'Simpan'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
