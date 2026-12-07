import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeftRight,
    BadgeCheck,
    Briefcase,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Landmark,
    Plus,
    Search,
    ShieldBan,
    SquareDashedMousePointer,
    UserPlus,
    UserRoundCheck,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatNumber, initials } from '@/lib/format';
import { cn } from '@/lib/utils';

type Row = {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'user' | 'moderator' | 'finance';
    is_active: boolean;
    workspace_tag: string | null;
    plan: string;
    plan_slug: string;
    token_limit: number;
    tokens: number;
    percent: number;
    usage: { date: string; tokens: number }[];
    renews_at: string | null;
    joined_at: string | null;
    last_active_at: string | null;
};

type Paginated = { data: Row[]; current_page: number; last_page: number; prev_page_url: string | null; next_page_url: string | null; total: number };
type Plan = { id: number; name: string; slug: string; token_limit: number; price_monthly: number };
type Filters = { q?: string; plan?: string; status?: string };

export default function AdminUsers({ users, filters, plans }: { users: Paginated; filters: Filters; plans: Plan[] }) {
    const [q, setQ] = useState(filters.q ?? '');
    const [rows, setRows] = useState(users.data);
    const [selected, setSelected] = useState<number[]>([]);
    const [activeId, setActiveId] = useState<number | null>(users.data[0]?.id ?? null);
    const [createOpen, setCreateOpen] = useState(false);
    const [bulkAction, setBulkAction] = useState<'plan' | 'tag' | null>(null);
    const [bulkPlanId, setBulkPlanId] = useState(plans[0]?.id ?? 0);
    const [bulkTag, setBulkTag] = useState('');
    const [temporary, setTemporary] = useState<{ email: string; password: string } | null>(null);
    const [busy, setBusy] = useState(false);
    const [form, setForm] = useState({ name: '', email: '', role: 'user', plan_id: plans[0]?.id ?? 0, password: '' });

    useEffect(() => {
        setRows(users.data);
        setActiveId((current) => (current !== null && users.data.some((row) => row.id === current) ? current : (users.data[0]?.id ?? null)));
    }, [users.data]);

    const active = useMemo(() => rows.find((row) => row.id === activeId) ?? null, [rows, activeId]);

    const apply = (payload: Record<string, string>) => {
        router.get('/admin/pengguna', { ...filters, ...payload }, { preserveState: true, preserveScroll: true });
    };

    const update = async (user: Row, payload: Record<string, unknown>) => {
        try {
            await api.patch(`/admin/pengguna/${user.id}`, payload);
            toast.success('Pengguna diperbarui.');
            router.reload({ only: ['users'] });
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memperbarui pengguna.');
        }
    };

    const toggleActive = async (user: Row) => {
        await update(user, { is_active: !user.is_active });
    };

    const toggle = (id: number) => {
        setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    };

    const runBulk = async (payload: Record<string, unknown>) => {
        if (selected.length === 0) {
            return;
        }

        setBusy(true);

        try {
            const result = await api.patch<{ updated: number }>('/admin/pengguna/bulk', { ids: selected, ...payload });
            toast.success(`${result.updated} pengguna diperbarui.`);
            setSelected([]);
            setBulkAction(null);
            router.reload({ only: ['users'] });
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Tindakan massal gagal.');
        } finally {
            setBusy(false);
        }
    };

    const create = async () => {
        setBusy(true);

        try {
            const result = await api.post<{ user: { email: string }; temporary_password: string | null }>('/admin/pengguna', {
                name: form.name,
                email: form.email,
                role: form.role,
                plan_id: form.plan_id,
                password: form.password === '' ? null : form.password,
            });
            setCreateOpen(false);
            setTemporary(result.temporary_password ? { email: result.user.email, password: result.temporary_password } : null);
            setForm({ name: '', email: '', role: 'user', plan_id: plans[0]?.id ?? 0, password: '' });
            toast.success('Pengguna baru ditambahkan.');
            router.reload({ only: ['users'] });
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal menambahkan pengguna.');
        } finally {
            setBusy(false);
        }
    };

    const usagePath = (row: Row) => {
        if (row.usage.length === 0) {
            return 'M0 60 L300 60';
        }

        const max = Math.max(1, ...row.usage.map((point) => point.tokens));
        const step = row.usage.length > 1 ? 300 / (row.usage.length - 1) : 300;

        return row.usage.map((point, index) => `${index === 0 ? 'M' : 'L'}${index * step} ${72 - (point.tokens / max) * 56}`).join(' ');
    };

    return (
        <>
            <Head title="Pengguna & paket" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                            <span className="size-1.5 rounded-full bg-violet" />
                            Manajemen lisensi &amp; akses
                        </p>
                        <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.03em]">Pengguna &amp; Paket</h1>
                        <p className="mt-1 max-w-[520px] text-[12px] leading-6 text-muted-foreground">
                            Kelola akun pengguna, alokasi paket langganan, dan pantau batas konsumsi kuota token secara real-time.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setCreateOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink"
                    >
                        <UserPlus className="size-3.5" />
                        Tambah Pengguna
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            apply({ q });
                        }}
                        className="relative min-w-[260px] flex-1"
                    >
                        <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="Cari nama, email, atau penanda workspace..."
                            className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-4 text-[11.5px] outline-none focus:border-violet/40"
                        />
                    </form>
                    <div className="relative">
                        <select
                            value={filters.plan ?? ''}
                            onChange={(event) => apply({ plan: event.target.value })}
                            className="h-10 appearance-none rounded-full border border-border bg-card pl-4 pr-9 text-[11.5px] outline-none"
                        >
                            <option value="">Semua Paket</option>
                            {plans.map((plan) => (
                                <option key={plan.id} value={plan.slug}>
                                    {plan.name}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    </div>
                    <div className="relative">
                        <select
                            value={filters.status ?? ''}
                            onChange={(event) => apply({ status: event.target.value })}
                            className="h-10 appearance-none rounded-full border border-border bg-card pl-4 pr-9 text-[11.5px] outline-none"
                        >
                            <option value="">Semua Status</option>
                            <option value="active">Aktif</option>
                            <option value="inactive">Nonaktif</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setQ('');
                            router.get('/admin/pengguna', {}, { preserveState: true });
                        }}
                        className="text-[11.5px] text-muted-foreground hover:text-foreground"
                    >
                        Reset
                    </button>
                </div>

                {selected.length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 rounded-full bg-[#14141a] px-4 py-2.5 text-white">
                        <span className="flex items-center gap-2 text-[11px]">
                            <span className="grid size-5 place-items-center rounded-[4px] bg-violet text-[9px] font-semibold">{selected.length}</span>
                            Pengguna Dipilih
                        </span>
                        <span className="h-4 w-px bg-white/20" />
                        <button type="button" onClick={() => setBulkAction('plan')} className="inline-flex items-center gap-1.5 text-[11px] text-white/80 hover:text-white">
                            <ArrowLeftRight className="size-3.5" />
                            Ubah Paket
                        </button>
                        <button type="button" onClick={() => setBulkAction('tag')} className="inline-flex items-center gap-1.5 text-[11px] text-white/80 hover:text-white">
                            <SquareDashedMousePointer className="size-3.5" />
                            Tandai Workspace
                        </button>
                        <button
                            type="button"
                            onClick={() => void runBulk({ action: 'deactivate' })}
                            disabled={busy}
                            className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-[#ff8a80] hover:text-[#ffb3ab] disabled:opacity-50"
                        >
                            <ShieldBan className="size-3.5" />
                            Nonaktifkan Terpilih
                        </button>
                        <button type="button" onClick={() => setSelected([])} className="rounded-full bg-white/10 px-3 py-1 text-[10.5px] text-white/80 hover:bg-white/15">
                            Batal
                        </button>
                    </div>
                )}

                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_352px]">
                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Daftar Pengguna Terdaftar</h2>
                                <p className="mt-0.5 max-w-[260px] text-[10.5px] leading-4 text-muted-foreground">Menampilkan seluruh pengguna aktif &amp; lisensi yang terpasang</p>
                            </div>
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-[9.5px] text-muted-foreground">{formatNumber(users.total)} Total Akun</span>
                        </div>

                        <table className="mt-5 w-full">
                            <thead>
                                <tr className="text-left text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                    <th className="w-8 pb-2.5" />
                                    <th className="pb-2.5">Nama &amp; Avatar</th>
                                    <th className="pb-2.5">Email</th>
                                    <th className="pb-2.5 text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((user) => (
                                    <tr
                                        key={user.id}
                                        onClick={() => setActiveId(user.id)}
                                        className={cn('cursor-pointer border-t border-border/70 text-[11.5px] transition', activeId === user.id ? 'bg-[#f7f6f9]' : 'hover:bg-secondary/40')}
                                    >
                                        <td className="py-3 pl-1">
                                            <input
                                                type="checkbox"
                                                checked={selected.includes(user.id)}
                                                onChange={() => toggle(user.id)}
                                                onClick={(event) => event.stopPropagation()}
                                                className="size-3.5 rounded-[4px] border-border"
                                            />
                                        </td>
                                        <td className="py-3">
                                            <div className="flex items-center gap-2.5">
                                                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#dcd5fb] text-[10px] font-semibold text-[#4b2fb5]">{initials(user.name)}</span>
                                                <div className="leading-tight">
                                                    <p className="flex items-center gap-1 font-medium">
                                                        {user.name}
                                                        {user.role === 'admin' && <BadgeCheck className="size-3 text-[#7c5cff]" />}
                                                    </p>
                                                    <p className="text-[9.5px] text-muted-foreground">
                                                        {user.role === 'admin' ? 'Admin Utama' : user.role === 'moderator' ? 'Moderator' : user.role === 'finance' ? 'Finance' : 'Kreator'}
                                                        {user.workspace_tag ? ` · ${user.workspace_tag}` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3 text-[11px] text-muted-foreground">{user.email}</td>
                                        <td className="py-3 text-right">
                                            <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-medium', user.is_active ? 'bg-[#e3f4ea] text-[#2f9e63]' : 'bg-[#fdeaea] text-[#c2413a]')}>
                                                {user.is_active ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {rows.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="py-10 text-center text-[11px] text-muted-foreground">
                                            Tidak ada pengguna yang cocok dengan filter ini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3 text-[10px] text-muted-foreground">
                            <span>
                                Menampilkan {rows.length} dari {formatNumber(users.total)} pengguna
                            </span>
                            <div className="flex items-center gap-1">
                                {users.prev_page_url ? (
                                    <Link href={users.prev_page_url} className="grid size-6 place-items-center rounded-full hover:bg-secondary">
                                        <ChevronLeft className="size-3.5" />
                                    </Link>
                                ) : (
                                    <span className="grid size-6 place-items-center rounded-full opacity-40">
                                        <ChevronLeft className="size-3.5" />
                                    </span>
                                )}
                                {Array.from({ length: Math.min(users.last_page, 4) }).map((_, index) => (
                                    <span key={index} className={cn('grid size-6 place-items-center rounded-full', users.current_page === index + 1 ? 'bg-ink text-white dark:bg-white dark:text-ink' : '')}>
                                        {index + 1}
                                    </span>
                                ))}
                                {users.last_page > 4 && <span className="px-1">…</span>}
                                {users.next_page_url ? (
                                    <Link href={users.next_page_url} className="grid size-6 place-items-center rounded-full hover:bg-secondary">
                                        <ChevronRight className="size-3.5" />
                                    </Link>
                                ) : (
                                    <span className="grid size-6 place-items-center rounded-full opacity-40">
                                        <ChevronRight className="size-3.5" />
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {active ? (
                        <div className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex items-start gap-3">
                                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#7c5cff] text-[15px] font-semibold text-white">{initials(active.name)}</span>
                                <div className="min-w-0 flex-1">
                                    <p className="flex items-center gap-1.5 text-[16px] font-semibold tracking-[-0.02em]">
                                        {active.name}
                                        {active.role === 'admin' && <BadgeCheck className="size-3.5 text-[#7c5cff]" />}
                                    </p>
                                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                                        {active.role === 'admin' ? 'Admin Utama' : active.role === 'moderator' ? 'Moderator' : active.role === 'finance' ? 'Finance' : 'Kreator'} · {active.email}
                                    </p>
                                </div>
                                <button type="button" onClick={() => setActiveId(null)} className="text-muted-foreground hover:text-foreground" aria-label="Tutup detail">
                                    <X className="size-4" />
                                </button>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-2">
                                <div className="rounded-[10px] bg-secondary/60 px-3 py-2">
                                    <p className="text-[9px] text-muted-foreground">Tanggal Terdaftar</p>
                                    <p className="mt-0.5 text-[11px] font-medium">{active.joined_at ?? '-'}</p>
                                </div>
                                <div className="rounded-[10px] bg-secondary/60 px-3 py-2">
                                    <p className="text-[9px] text-muted-foreground">Status Akses</p>
                                    <p className={cn('mt-0.5 flex items-center gap-1 text-[11px] font-medium', active.is_active ? 'text-[#2f9e63]' : 'text-[#c2413a]')}>
                                        <span className={cn('size-1.5 rounded-full', active.is_active ? 'bg-[#4cb47e]' : 'bg-[#e8553f]')} />
                                        {active.is_active ? `Aktif ${active.last_active_at ?? 'baru saja'}` : 'Nonaktif'}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-4 rounded-[12px] bg-[#f7f6f9] p-3.5">
                                <div className="flex items-center justify-between">
                                    <p className="text-[10.5px] font-medium">Pemakaian Kuota (30 Hari)</p>
                                    <p className="text-[9.5px] font-medium text-[#5b3fc9]">{active.percent}% Kuota</p>
                                </div>
                                <svg viewBox="0 0 300 80" className="mt-2 w-full" preserveAspectRatio="none">
                                    <defs>
                                        <linearGradient id="usageFill" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#7c5cff" stopOpacity="0.28" />
                                            <stop offset="100%" stopColor="#7c5cff" stopOpacity="0" />
                                        </linearGradient>
                                    </defs>
                                    <path d={`${usagePath(active)} L300 80 L0 80 Z`} fill="url(#usageFill)" />
                                    <path d={usagePath(active)} stroke="#7c5cff" strokeWidth="2" fill="none" />
                                </svg>
                                <div className="mt-1 flex items-center justify-between text-[9.5px]">
                                    <span className="text-muted-foreground">
                                        {formatNumber(active.tokens)} / {formatNumber(active.token_limit)} Token
                                    </span>
                                    <span className="font-medium text-[#2f9e63]">{active.percent < 90 ? 'Normal / SLA Terpenuhi' : 'Mendekati Batas'}</span>
                                </div>
                            </div>

                            <div className="mt-3 flex items-center gap-2.5 rounded-[12px] border border-border px-3 py-2.5">
                                <span className="grid size-8 place-items-center rounded-full bg-secondary">
                                    <Landmark className="size-3.5 text-muted-foreground" />
                                </span>
                                <div className="min-w-0 flex-1 leading-tight">
                                    <p className="text-[11px] font-medium">{active.plan} Custom SLA</p>
                                    <p className="text-[9.5px] text-muted-foreground">{active.renews_at ? `Diperbarui ${active.renews_at}` : 'Tahunan'}</p>
                                </div>
                                <ChevronRight className="size-3.5 text-muted-foreground" />
                            </div>

                            <div className="relative mt-3">
                                <select
                                    value=""
                                    onChange={(event) => void update(active, { plan_id: Number(event.target.value) })}
                                    className="h-10 w-full appearance-none rounded-full bg-[#7c5cff] pl-9 pr-9 text-[11.5px] font-medium text-white outline-none"
                                >
                                    <option value="" disabled className="text-ink">
                                        Ubah paket langganan ({active.plan})
                                    </option>
                                    {plans.map((plan) => (
                                        <option key={plan.id} value={plan.id} className="text-ink">
                                            {plan.name}
                                        </option>
                                    ))}
                                </select>
                                <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-white" />
                                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-3.5 -translate-y-1/2 text-white" />
                            </div>

                            <div className="relative mt-2">
                                <select
                                    value={active.role}
                                    onChange={(event) => void update(active, { role: event.target.value })}
                                    className="h-10 w-full appearance-none rounded-full border border-border bg-card pl-9 pr-9 text-[11.5px] font-medium outline-none"
                                >
                                    <option value="user">Peran: Kreator</option>
                                    <option value="moderator">Peran: Moderator</option>
                                    <option value="finance">Peran: Finance</option>
                                    <option value="admin">Peran: Admin</option>
                                </select>
                                <UserRoundCheck className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                            </div>

                            <button
                                type="button"
                                onClick={() => void toggleActive(active)}
                                className={cn(
                                    'mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-[11.5px] font-medium',
                                    active.is_active ? 'border-[#f0c9c6] text-[#c2413a]' : 'border-[#cfe8da] bg-[#f2fbf6] text-[#2f9e63]',
                                )}
                            >
                                {active.is_active ? <ShieldBan className="size-3.5" /> : <Check className="size-3.5" />}
                                {active.is_active ? 'Nonaktifkan pengguna' : 'Aktifkan pengguna'}
                            </button>

                            <p className="mt-2 text-center text-[9px] leading-4 text-muted-foreground">
                                {active.is_active
                                    ? `Menonaktifkan ${active.name} akan mengeluarkan sesi aktif dan memblokir login.`
                                    : `${active.name} tidak bisa masuk sampai diaktifkan kembali.`}
                            </p>
                        </div>
                    ) : (
                        <div className="grid min-h-[240px] place-items-center rounded-[16px] border border-dashed border-border bg-card/60 p-6 text-center">
                            <div>
                                <Plus className="mx-auto size-5 text-muted-foreground" />
                                <p className="mt-2 text-[12px] font-medium">Pilih pengguna</p>
                                <p className="mt-1 max-w-[220px] text-[10.5px] text-muted-foreground">Klik salah satu baris untuk menampilkan detail akun, paket, dan pemakaian kuota.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {createOpen && (
                <Modal title="Tambah pengguna baru" onClose={() => setCreateOpen(false)}>
                    <div className="space-y-3">
                        <Field label="Nama">
                            <input
                                value={form.name}
                                onChange={(event) => setForm({ ...form, name: event.target.value })}
                                className="h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                                placeholder="Nama pengguna"
                            />
                        </Field>
                        <Field label="Email">
                            <input
                                type="email"
                                value={form.email}
                                onChange={(event) => setForm({ ...form, email: event.target.value })}
                                className="h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                                placeholder="nama@perusahaan.com"
                            />
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Peran">
                                <select
                                    value={form.role}
                                    onChange={(event) => setForm({ ...form, role: event.target.value })}
                                    className="h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                                >
                                    <option value="user">Kreator</option>
                                    <option value="moderator">Moderator</option>
                                    <option value="finance">Finance</option>
                                    <option value="admin">Administrator</option>
                                </select>
                            </Field>
                            <Field label="Paket">
                                <select
                                    value={form.plan_id}
                                    onChange={(event) => setForm({ ...form, plan_id: Number(event.target.value) })}
                                    className="h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                                >
                                    {plans.map((plan) => (
                                        <option key={plan.id} value={plan.id}>
                                            {plan.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        </div>
                        <Field label="Kata sandi (kosongkan untuk dibuat otomatis)">
                            <input
                                type="text"
                                value={form.password}
                                onChange={(event) => setForm({ ...form, password: event.target.value })}
                                className="h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                                placeholder="Minimal 8 karakter"
                            />
                        </Field>
                        <button
                            type="button"
                            disabled={busy || form.name.trim() === '' || form.email.trim() === ''}
                            onClick={() => void create()}
                            className="mt-2 w-full rounded-full bg-ink py-2.5 text-[11.5px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                        >
                            {busy ? 'Menyimpan...' : 'Simpan pengguna'}
                        </button>
                    </div>
                </Modal>
            )}

            {bulkAction === 'plan' && (
                <Modal title={`Ubah paket ${selected.length} pengguna`} onClose={() => setBulkAction(null)}>
                    <select
                        value={bulkPlanId}
                        onChange={(event) => setBulkPlanId(Number(event.target.value))}
                        className="h-10 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                    >
                        {plans.map((plan) => (
                            <option key={plan.id} value={plan.id}>
                                {plan.name}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runBulk({ action: 'plan', plan_id: bulkPlanId })}
                        className="mt-3 w-full rounded-full bg-ink py-2.5 text-[11.5px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                    >
                        Terapkan paket
                    </button>
                </Modal>
            )}

            {bulkAction === 'tag' && (
                <Modal title={`Tandai workspace ${selected.length} pengguna`} onClose={() => setBulkAction(null)}>
                    <input
                        value={bulkTag}
                        onChange={(event) => setBulkTag(event.target.value)}
                        placeholder="Contoh: Tim Kreatif Jakarta"
                        className="h-10 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                    />
                    <button
                        type="button"
                        disabled={busy || bulkTag.trim() === ''}
                        onClick={() => void runBulk({ action: 'tag', tag: bulkTag })}
                        className="mt-3 w-full rounded-full bg-ink py-2.5 text-[11.5px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                    >
                        Simpan penanda
                    </button>
                </Modal>
            )}

            {temporary && (
                <Modal title="Akun berhasil dibuat" onClose={() => setTemporary(null)}>
                    <p className="text-[11px] leading-5 text-muted-foreground">
                        Bagikan kata sandi sementara ini kepada <span className="font-medium text-foreground">{temporary.email}</span>. Pengguna dapat menggantinya dari pengaturan keamanan.
                    </p>
                    <code className="mt-3 block rounded-[8px] bg-secondary px-3 py-2 font-mono text-[11px]">{temporary.password}</code>
                    <button type="button" onClick={() => setTemporary(null)} className="mt-3 w-full rounded-full bg-ink py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink">
                        Selesai
                    </button>
                </Modal>
            )}
        </>
    );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
    return (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={onClose}>
            <div className="w-full max-w-sm rounded-[18px] bg-card p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
                <div className="flex items-start justify-between gap-3">
                    <p className="text-[13px] font-semibold">{title}</p>
                    <button type="button" onClick={onClose} aria-label="Tutup">
                        <X className="size-3.5 text-muted-foreground" />
                    </button>
                </div>
                <div className="mt-4">{children}</div>
            </div>
        </div>
    );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <label className="block">
            <span className="text-[10px] font-medium">{label}</span>
            <div className="mt-1">{children}</div>
        </label>
    );
}
