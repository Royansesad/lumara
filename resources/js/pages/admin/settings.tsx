import { Head, router } from '@inertiajs/react';
import { BookOpen, Check, CircleAlert, Download, Lock, Mail, Search, Send, ShieldCheck, SquareArrowOutUpRight, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

type Role = {
    role: string;
    label: string;
    description: string | null;
    users: number;
    can_view: boolean;
    can_edit: boolean;
    can_delete: boolean;
    is_locked: boolean;
};

type Activity = { id: number; time: string | null; user: string; action: string; module: string };
type ActivityPage = { data: Activity[]; current_page: number; last_page: number; total: number };
type Person = { id: number; name: string; email: string; role: string; is_active: boolean };

type Props = {
    roles: Role[];
    users: Person[];
    activity: ActivityPage;
    activityFilters: { q: string; module: string; range: number };
    activityModules: string[];
    settings: { two_factor_required: boolean; owner_id: number | null; owner_name: string | null };
};

export default function AdminSettings({ roles, users, activity, activityFilters, activityModules, settings }: Props) {
    const rows = activity.data;
    const [activityQuery, setActivityQuery] = useState(activityFilters.q);
    const [activityModule, setActivityModule] = useState(activityFilters.module);
    const [activityRange, setActivityRange] = useState(String(activityFilters.range));
    const exportHref = `/admin/pengaturan/aktivitas/ekspor?${new URLSearchParams({
        q: activityQuery,
        module: activityModule,
        range: activityRange,
    }).toString()}`;
    const [matrix, setMatrix] = useState(roles);
    const [email, setEmail] = useState('');
    const [role, setRole] = useState('user');
    const [twoFactor, setTwoFactor] = useState(settings.two_factor_required);
    const [ownerId, setOwnerId] = useState<number | null>(settings.owner_id);
    const [ownerName, setOwnerName] = useState<string | null>(settings.owner_name);
    const [banner, setBanner] = useState<string | null>(null);
    const [transferOpen, setTransferOpen] = useState(false);
    const [transferId, setTransferId] = useState(users.find((user) => user.role === 'admin')?.id ?? users[0]?.id ?? 0);
    const [inviteResult, setInviteResult] = useState<{ email: string; password: string } | null>(null);
    const [busy, setBusy] = useState(false);

    const flash = (message: string) => {
        setBanner(message);
        window.setTimeout(() => setBanner(null), 4000);
    };

    const togglePermission = async (row: Role, field: 'can_view' | 'can_edit' | 'can_delete') => {
        if (row.is_locked) {
            return;
        }

        const next = { ...row, [field]: !row[field] };

        try {
            await api.patch(`/admin/pengaturan/peran/${row.role}`, {
                can_view: next.can_view,
                can_edit: next.can_edit,
                can_delete: next.can_delete,
            });
            setMatrix((current) => current.map((item) => (item.role === row.role ? next : item)));
            flash(`Izin peran ${row.label} diperbarui.`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memperbarui izin peran.');
        }
    };

    const applyActivityFilters = (next: { q?: string; module?: string; range?: string; page?: number }) => {
        router.get(
            '/admin/pengaturan',
            {
                q: activityQuery,
                module: activityModule,
                range: activityRange,
                ...next,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const toggleTwoFactor = async () => {
        const next = !twoFactor;

        try {
            await api.patch('/admin/pengaturan/keamanan', { two_factor_required: next });
            setTwoFactor(next);
            flash(next ? '2FA diwajibkan untuk workspace.' : '2FA dibuat opsional.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memperbarui kebijakan 2FA.');
        }
    };

    const invite = async () => {
        setBusy(true);

        try {
            const result = await api.post<{ message: string; temporary_password: string }>('/admin/pengaturan/undang', { email, role });
            setInviteResult({ email, password: result.temporary_password });
            setEmail('');
            flash(result.message);
            router.reload({ only: ['users', 'activity'] });
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal mengirim undangan.');
        } finally {
            setBusy(false);
        }
    };

    const transfer = async () => {
        setBusy(true);

        try {
            const result = await api.post<{ owner: { id: number; name: string } }>('/admin/pengaturan/kepemilikan', { user_id: transferId });
            setOwnerId(result.owner.id);
            setOwnerName(result.owner.name);
            setTransferOpen(false);
            flash(`Kepemilikan workspace dialihkan ke ${result.owner.name}.`);
            router.reload({ only: ['activity', 'users', 'roles'] });
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal mengalihkan kepemilikan.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Head title="Pengaturan & Peran" />

            <div className="space-y-5">
                <div className="flex min-h-8 justify-end">
                    {banner && (
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#cfe8da] bg-[#f2fbf6] px-3 py-1.5 text-[9.5px] text-[#2f9e63]">
                            <Check className="size-3" />
                            {banner}
                            <button type="button" onClick={() => setBanner(null)} aria-label="Tutup" className="text-[#7fb99a]">
                                <X className="size-2.5" />
                            </button>
                        </span>
                    )}
                </div>

                <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                        Pusat Kendali Sistem <span className="mx-1 text-[#7c5cff]">●</span> Workspace Production
                    </p>
                    <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.03em]">Pengaturan &amp; Peran</h1>
                    <p className="mt-1 max-w-[520px] text-[12px] leading-6 text-muted-foreground">Kelola identitas workspace, struktur hak akses anggota, dan protokol keamanan data.</p>
                </div>

                <div className="grid items-start gap-6 lg:grid-cols-[228px_minmax(0,1fr)]">
                    <div>
                        <div className="grid aspect-square w-[180px] place-items-center rounded-[28px] bg-[#14141a] text-white">
                            <svg viewBox="0 0 48 48" className="size-16" fill="currentColor">
                                <path d="M24 8l3.6 9.4L37 21l-9.4 3.6L24 34l-3.6-9.4L11 21l9.4-3.6L24 8Z" />
                                <path d="M12 30l1.8 4.6L18 36l-4.2 1.4L12 42l-1.8-4.6L6 36l4.2-1.4L12 30Z" opacity="0.85" />
                            </svg>
                        </div>
                        <div className="mt-4">
                            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#5b3fc9]">
                                <BookOpen className="size-3.5" />
                                Dokumentasi Tata Kelola
                            </p>
                            <p className="mt-1 text-[10px] leading-5 text-muted-foreground">Pahami batasan granular setiap peran dalam matriks RBAC sebelum melakukan delegasi hak istimewa.</p>
                            <p className="mt-2 text-[9.5px] text-muted-foreground">
                                Pemilik workspace: <span className="font-medium text-foreground">{ownerName ?? 'Belum ditentukan'}</span>
                            </p>
                        </div>
                    </div>

                    <div className="space-y-5">
                        <div>
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Matriks Peran &amp; Hak Akses</h2>
                                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">Struktur otorisasi berbasis peran (Role-Based Access Control) seluruh workspace.</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        document.getElementById('invite-email')?.focus();
                                        document.getElementById('invite-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11px] font-medium text-white dark:bg-white dark:text-ink"
                                >
                                    <UserPlus className="size-3.5" />
                                    Undang anggota
                                </button>
                            </div>

                            <table className="mt-4 w-full">
                                <thead>
                                    <tr className="bg-[#f4f2f6] text-left text-[8.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                                        <th className="px-4 py-2.5">Nama Peran &amp; Deskripsi</th>
                                        <th className="px-2 py-2.5">Akses Lihat</th>
                                        <th className="px-2 py-2.5">Akses Ubah</th>
                                        <th className="px-2 py-2.5">Akses Hapus</th>
                                        <th className="px-2 py-2.5">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {matrix.map((row) => (
                                        <tr key={row.role} className="border-b border-border/70">
                                            <td className="px-4 py-3.5">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <p className="text-[11.5px] font-medium">{row.label}</p>
                                                    {row.is_locked && <span className="rounded-full bg-[#efe7fd] px-1.5 py-0.5 text-[8px] font-medium text-[#5b3fc9]">Bawaan</span>}
                                                    {row.users > 0 && <span className="text-[8.5px] text-muted-foreground">{row.users} akun</span>}
                                                </div>
                                                <p className="mt-0.5 max-w-[300px] text-[9.5px] leading-4 text-muted-foreground">{row.description}</p>
                                            </td>
                                            {(['can_view', 'can_edit', 'can_delete'] as const).map((field) => (
                                                <td key={field} className="px-2 py-3.5">
                                                    <button
                                                        type="button"
                                                        disabled={row.is_locked}
                                                        onClick={() => void togglePermission(row, field)}
                                                        aria-label={`${row.label} ${field}`}
                                                        className={cn(
                                                            'grid size-4 place-items-center rounded-[3px] border transition disabled:opacity-70',
                                                            row[field] ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink' : 'border-border hover:border-ink/40',
                                                        )}
                                                    >
                                                        {row[field] && <Check className="size-2.5" />}
                                                    </button>
                                                </td>
                                            ))}
                                            <td className="px-2 py-3.5">{row.is_locked ? <Lock className="size-3.5 text-muted-foreground" /> : <span className="text-[9px] text-muted-foreground">Dapat diubah</span>}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div id="invite-form" className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex items-center gap-2">
                                <span className="grid size-8 place-items-center rounded-full bg-[#e6e1fb]">
                                    <Send className="size-3.5 text-[#5b3fc9]" />
                                </span>
                                <div>
                                    <h3 className="text-[14px] font-semibold tracking-[-0.02em]">Undang Anggota Baru</h3>
                                    <p className="text-[10px] text-muted-foreground">Kirimkan undangan resmi via email untuk bergabung ke kontrol workspace.</p>
                                </div>
                            </div>

                            <div className="mt-4 flex flex-wrap items-end gap-3">
                                <div className="min-w-[220px] flex-1">
                                    <p className="text-[10px] font-medium">Alamat Email Korporat</p>
                                    <div className="relative mt-1">
                                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            id="invite-email"
                                            value={email}
                                            onChange={(event) => setEmail(event.target.value)}
                                            placeholder="alexandra.siregar@gmail.com"
                                            className="h-10 w-full rounded-[8px] bg-[#f5f4f7] pl-10 pr-3 text-[11px] outline-none"
                                        />
                                    </div>
                                    <p className="mt-1 flex items-center gap-1 text-[9px] text-[#c2413a]">
                                        <CircleAlert className="size-2.5" />
                                        Akun dibuat dengan kata sandi sementara dan tautan atur ulang kata sandi.
                                    </p>
                                </div>

                                <div className="min-w-[170px]">
                                    <p className="text-[10px] font-medium">Pilih Peran</p>
                                    <select
                                        value={role}
                                        onChange={(event) => setRole(event.target.value)}
                                        className="mt-1 h-10 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                                    >
                                        <option value="user">Kreator</option>
                                        <option value="moderator">Moderator</option>
                                        <option value="finance">Finance</option>
                                        <option value="admin">Administrator</option>
                                    </select>
                                </div>

                                <button
                                    type="button"
                                    disabled={busy || !email.includes('@')}
                                    onClick={() => void invite()}
                                    className="h-10 rounded-full bg-ink px-4 text-[10px] font-medium leading-tight text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                                >
                                    Kirim
                                    <br />
                                    undangan
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-[16px] bg-[#f4f2f6] p-4">
                            <span className="grid size-9 place-items-center rounded-[6px] bg-white">
                                <ShieldCheck className="size-4 text-muted-foreground" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="text-[13px] font-semibold tracking-[-0.02em]">Autentikasi Dua Faktor (2FA)</p>
                                <p className="text-[10px] text-muted-foreground">Wajibkan seluruh anggota workspace menggunakan aplikasi autentikator (TOTP) saat login.</p>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={twoFactor}
                                onClick={() => void toggleTwoFactor()}
                                className={cn('relative h-6 w-11 shrink-0 rounded-full transition', twoFactor ? 'bg-[#14141a] dark:bg-white' : 'bg-border')}
                            >
                                <span className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-all dark:bg-[#14141a]', twoFactor ? 'left-[22px]' : 'left-0.5')} />
                            </button>
                        </div>

                        <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-[13px] font-semibold tracking-[-0.02em]">Log Aktivitas Keamanan</h3>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <div className="relative">
                                        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
                                        <input
                                            value={activityQuery}
                                            onChange={(event) => setActivityQuery(event.target.value)}
                                            onKeyDown={(event) => {
                                                if (event.key === 'Enter') {
                                                    applyActivityFilters({ q: activityQuery });
                                                }
                                            }}
                                            placeholder="Cari aktivitas / pengguna"
                                            className="h-7 w-[170px] rounded-full border border-border bg-card pl-7 pr-2 text-[9.5px] outline-none"
                                        />
                                    </div>
                                    <select
                                        value={activityModule}
                                        onChange={(event) => {
                                            setActivityModule(event.target.value);
                                            applyActivityFilters({ module: event.target.value, page: 1 });
                                        }}
                                        className="h-7 rounded-full border border-border bg-card px-2 text-[9.5px] outline-none"
                                    >
                                        <option value="">Semua modul</option>
                                        {activityModules.map((module) => (
                                            <option key={module} value={module}>
                                                {module}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        value={activityRange}
                                        onChange={(event) => {
                                            setActivityRange(event.target.value);
                                            applyActivityFilters({ range: event.target.value, page: 1 });
                                        }}
                                        className="h-7 rounded-full border border-border bg-card px-2 text-[9.5px] outline-none"
                                    >
                                        <option value="0">Semua waktu</option>
                                        <option value="1">24 jam</option>
                                        <option value="7">7 hari</option>
                                        <option value="30">30 hari</option>
                                        <option value="90">90 hari</option>
                                    </select>
                                    <a href={exportHref} className="inline-flex h-7 items-center gap-1 rounded-full border border-border px-2 text-[9.5px]">
                                        <Download className="size-2.5" /> CSV
                                    </a>
                                    <button type="button" onClick={() => applyActivityFilters({ q: activityQuery, page: 1 })} className="h-7 rounded-full bg-ink px-2.5 text-[9.5px] text-white dark:bg-white dark:text-ink">
                                        Terapkan
                                    </button>
                                </div>
                            </div>
                            <table className="mt-2 w-full">
                                <thead>
                                    <tr className="bg-[#f4f2f6] text-left text-[8.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                                        <th className="px-3 py-2">Waktu &amp; Tanggal</th>
                                        <th className="px-3 py-2">Pengguna</th>
                                        <th className="px-3 py-2">Aktivitas</th>
                                        <th className="px-3 py-2 text-right">Modul</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((item) => (
                                        <tr key={item.id} className="border-b border-border/70 text-[10px]">
                                            <td className="px-3 py-2.5 text-muted-foreground">{item.time}</td>
                                            <td className="px-3 py-2.5 font-medium">{item.user}</td>
                                            <td className="px-3 py-2.5 text-muted-foreground">{item.action}</td>
                                            <td className="px-3 py-2.5 text-right">
                                                <span className="inline-flex items-center gap-1 rounded-full bg-[#e3f4ea] px-2 py-0.5 text-[8.5px] font-medium text-[#2f9e63]">
                                                    <span className="size-1 rounded-full bg-[#4cb47e]" />
                                                    {item.module}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {rows.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="py-6 text-center text-[10.5px] text-muted-foreground">
                                                Belum ada aktivitas admin tercatat.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>

                            <div className="mt-2 flex items-center justify-between text-[9px] text-muted-foreground">
                                <span>
                                    Halaman {activity.current_page} dari {activity.last_page} · {activity.total} peristiwa
                                </span>
                                <div className="flex gap-1">
                                    <button
                                        type="button"
                                        disabled={activity.current_page <= 1}
                                        onClick={() => applyActivityFilters({ page: activity.current_page - 1 })}
                                        className="rounded-full border border-border px-2 py-0.5 disabled:opacity-40"
                                    >
                                        Sebelumnya
                                    </button>
                                    <button
                                        type="button"
                                        disabled={activity.current_page >= activity.last_page}
                                        onClick={() => applyActivityFilters({ page: activity.current_page + 1 })}
                                        className="rounded-full border border-border px-2 py-0.5 disabled:opacity-40"
                                    >
                                        Berikutnya
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-[16px] bg-[#fdf1f0] p-5">
                            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#c2413a]">
                                <CircleAlert className="size-3.5" />
                                Zona Bahaya
                            </p>
                            <p className="mt-1.5 text-[10px] leading-5 text-[#8a5f5c]">
                                Mengalihkan kepemilikan memberi hak administrator penuh kepada pengguna lain. Tindakan ini tercatat pada log aktivitas.
                            </p>
                            <button
                                type="button"
                                onClick={() => setTransferOpen(true)}
                                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#e9bcb8] bg-white px-3.5 py-2 text-[10px] font-medium text-[#c2413a]"
                            >
                                <SquareArrowOutUpRight className="size-3" />
                                Alihkan kepemilikan workspace
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {transferOpen && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setTransferOpen(false)}>
                    <div className="w-full max-w-sm rounded-[18px] bg-card p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
                        <div className="flex items-start justify-between">
                            <p className="text-[13px] font-semibold">Alihkan kepemilikan workspace</p>
                            <button type="button" onClick={() => setTransferOpen(false)} aria-label="Tutup">
                                <X className="size-3.5 text-muted-foreground" />
                            </button>
                        </div>
                        <p className="mt-1 text-[10px] leading-4 text-muted-foreground">Pilih anggota yang akan menjadi pemilik. Mereka akan mendapat peran Administrator.</p>
                        <select
                            value={transferId}
                            onChange={(event) => setTransferId(Number(event.target.value))}
                            className="mt-3 h-10 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                        >
                            {users.map((person) => (
                                <option key={person.id} value={person.id}>
                                    {person.name} · {person.email}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            disabled={busy || users.length === 0}
                            onClick={() => void transfer()}
                            className="mt-3 w-full rounded-full bg-[#c2413a] py-2.5 text-[11.5px] font-medium text-white disabled:opacity-50"
                        >
                            {busy ? 'Memproses...' : 'Alihkan kepemilikan'}
                        </button>
                    </div>
                </div>
            )}

            {inviteResult && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setInviteResult(null)}>
                    <div className="w-full max-w-sm rounded-[18px] bg-card p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
                        <div className="flex items-start justify-between">
                            <p className="text-[13px] font-semibold">Undangan dibuat</p>
                            <button type="button" onClick={() => setInviteResult(null)} aria-label="Tutup">
                                <X className="size-3.5 text-muted-foreground" />
                            </button>
                        </div>
                        <p className="mt-2 text-[10.5px] leading-5 text-muted-foreground">
                            Tautan atur kata sandi dikirim ke <span className="font-medium text-foreground">{inviteResult.email}</span>. Kata sandi sementara:
                        </p>
                        <code className="mt-2 block rounded-[8px] bg-secondary px-3 py-2 font-mono text-[11px]">{inviteResult.password}</code>
                        <button type="button" onClick={() => setInviteResult(null)} className="mt-3 w-full rounded-full bg-ink py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink">
                            Selesai
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
