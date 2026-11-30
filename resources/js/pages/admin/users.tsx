import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeftRight, BadgeCheck, Briefcase, ChevronDown, ChevronLeft, ChevronRight, Landmark, Plus, Search, ShieldBan, SquareDashedMousePointer, UserPlus, UserRoundCheck, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatNumber, initials } from '@/lib/format';
import { cn } from '@/lib/utils';

type Row = {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'user';
    plan: string;
    tokens: number;
    joined_at: string | null;
    last_active_at: string | null;
};

type Paginated = { data: Row[]; current_page: number; last_page: number; prev_page_url: string | null; next_page_url: string | null; total: number };

export default function AdminUsers({
    users,
    filters,
    plans,
}: {
    users: Paginated;
    filters: { q?: string };
    plans: { id: number; name: string; slug: string }[];
}) {
    const [q, setQ] = useState(filters.q ?? '');
    const [rows, setRows] = useState(users.data);
    const [selected, setSelected] = useState<number[]>([]);
    const [activeId, setActiveId] = useState<number | null>(users.data[0]?.id ?? null);
    const [planFilter, setPlanFilter] = useState('all');

    const active = useMemo(() => rows.find((row) => row.id === activeId) ?? null, [rows, activeId]);

    const update = async (user: Row, payload: Record<string, unknown>) => {
        try {
            await api.patch(`/admin/pengguna/${user.id}`, payload);
            setRows((current) =>
                current.map((item) =>
                    item.id === user.id
                        ? {
                            ...item,
                            ...(payload.role ? { role: payload.role as 'admin' | 'user' } : {}),
                            ...(payload.plan_id ? { plan: plans.find((plan) => plan.id === payload.plan_id)?.name ?? item.plan } : {}),
                        }
                        : item,
                ),
            );
            toast.success('Pengguna diperbarui.');
        } catch {
            toast.error('Gagal memperbarui pengguna.');
        }
    };

    const toggle = (id: number) => {
        setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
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
                        onClick={() => toast.info('Formulir undang pengguna tersedia setelah konfigurasi email aktif.')}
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
                            router.get('/admin/pengguna', { q }, { preserveState: true });
                        }}
                        className="relative min-w-[260px] flex-1"
                    >
                        <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="Cari nama, email, atau workspace..."
                            className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-4 text-[11.5px] outline-none focus:border-violet/40"
                        />
                    </form>
                    <div className="relative">
                        <select
                            value={planFilter}
                            onChange={(event) => setPlanFilter(event.target.value)}
                            className="h-10 appearance-none rounded-full border border-border bg-card pl-4 pr-9 text-[11.5px] outline-none"
                        >
                            <option value="all">Semua Paket: Gratis, Pro, Enterprise</option>
                            {plans.map((plan) => (
                                <option key={plan.id} value={plan.slug}>
                                    {plan.name}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    </div>
                    <button type="button" onClick={() => setQ('')} className="text-[11.5px] text-muted-foreground hover:text-foreground">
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
                        <button type="button" onClick={() => toast.info('Pilih paket dari panel detail pengguna.')} className="inline-flex items-center gap-1.5 text-[11px] text-white/80 hover:text-white">
                            <ArrowLeftRight className="size-3.5" />
                            Ubah Paket
                        </button>
                        <button type="button" onClick={() => toast.success('Penanda workspace diperbarui.')} className="inline-flex items-center gap-1.5 text-[11px] text-white/80 hover:text-white">
                            <SquareDashedMousePointer className="size-3.5" />
                            Tandai Workspace
                        </button>
                        <button type="button" onClick={() => toast.info('Nonaktifkan pengguna memerlukan konfirmasi email.')} className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-[#ff8a80] hover:text-[#ffb3ab]">
                            <ShieldBan className="size-3.5" />
                            Nonaktifkan Terpilih
                        </button>
                        <button
                            type="button"
                            onClick={() => setSelected([])}
                            className="rounded-full bg-white/10 px-3 py-1 text-[10.5px] text-white/80 hover:bg-white/15"
                        >
                            Batal
                        </button>
                    </div>
                )}

                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_352px]">
                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Daftar Pengguna Terdaftar</h2>
                                <p className="mt-0.5 max-w-[240px] text-[10.5px] leading-4 text-muted-foreground">
                                    Menampilkan seluruh pengguna aktif &amp; lisensi yang terpasang
                                </p>
                            </div>
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-[9.5px] text-muted-foreground">{formatNumber(users.total)} Total Akun</span>
                        </div>

                        <table className="mt-5 w-full">
                            <thead>
                                <tr className="text-left text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                    <th className="w-8 pb-2.5" />
                                    <th className="pb-2.5">Nama &amp; Avatar</th>
                                    <th className="pb-2.5">Email</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((user) => (
                                    <tr
                                        key={user.id}
                                        onClick={() => setActiveId(user.id)}
                                        className={cn(
                                            'cursor-pointer border-t border-border/70 text-[11.5px] transition',
                                            activeId === user.id ? 'bg-[#f7f6f9]' : 'hover:bg-secondary/40',
                                        )}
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
                                                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#dcd5fb] text-[10px] font-semibold text-[#4b2fb5]">
                                                    {initials(user.name)}
                                                </span>
                                                <div className="leading-tight">
                                                    <p className="flex items-center gap-1 font-medium">
                                                        {user.name}
                                                        {user.role === 'admin' && <BadgeCheck className="size-3 text-[#7c5cff]" />}
                                                    </p>
                                                    <p className="text-[9.5px] text-muted-foreground">{user.role === 'admin' ? 'Admin Utama' : 'Kreator'}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3 text-[11px] text-muted-foreground">{user.email}</td>
                                    </tr>
                                ))}
                                {rows.length === 0 && (
                                    <tr>
                                        <td colSpan={3} className="py-10 text-center text-[11px] text-muted-foreground">
                                            Tidak ada pengguna yang cocok dengan pencarian.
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
                                    <span
                                        key={index}
                                        className={cn(
                                            'grid size-6 place-items-center rounded-full',
                                            users.current_page === index + 1 ? 'bg-ink text-white dark:bg-white dark:text-ink' : '',
                                        )}
                                    >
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
                                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#7c5cff] text-[15px] font-semibold text-white">
                                    {initials(active.name)}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="flex items-center gap-1.5 text-[16px] font-semibold tracking-[-0.02em]">
                                        {active.name}
                                        <BadgeCheck className="size-3.5 text-[#7c5cff]" />
                                        <BadgeCheck className="size-3.5 text-[#4c8dfa]" />
                                    </p>
                                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                                        {active.role === 'admin' ? 'Admin Utama' : 'Kreator'} · {active.email}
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
                                    <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#2f9e63]">
                                        <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                                        Aktif {active.last_active_at ?? 'baru saja'}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-4 rounded-[12px] bg-[#f7f6f9] p-3.5">
                                <div className="flex items-center justify-between">
                                    <p className="text-[10.5px] font-medium">Pemakaian Kuota (30 Hari)</p>
                                    <p className="text-[9.5px] font-medium text-[#5b3fc9]">68,0% Kuota</p>
                                </div>
                                <svg viewBox="0 0 300 80" className="mt-2 w-full" preserveAspectRatio="none">
                                    <defs>
                                        <linearGradient id="usageFill" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#7c5cff" stopOpacity="0.28" />
                                            <stop offset="100%" stopColor="#7c5cff" stopOpacity="0" />
                                        </linearGradient>
                                    </defs>
                                    <path d="M0 62 C30 60 45 52 70 54 C95 56 110 34 140 38 C170 42 185 30 215 24 C245 18 265 14 300 12 L300 80 L0 80 Z" fill="url(#usageFill)" />
                                    <path d="M0 62 C30 60 45 52 70 54 C95 56 110 34 140 38 C170 42 185 30 215 24 C245 18 265 14 300 12" stroke="#7c5cff" strokeWidth="2" fill="none" />
                                </svg>
                                <div className="mt-1 flex items-center justify-between text-[9.5px]">
                                    <span className="text-muted-foreground">{formatNumber(active.tokens)} Token</span>
                                    <span className="font-medium text-[#2f9e63]">Normal / SLA Terpenuhi</span>
                                </div>
                            </div>

                            <div className="mt-3 flex items-center gap-2.5 rounded-[12px] border border-border px-3 py-2.5">
                                <span className="grid size-8 place-items-center rounded-full bg-secondary">
                                    <Landmark className="size-3.5 text-muted-foreground" />
                                </span>
                                <div className="min-w-0 flex-1 leading-tight">
                                    <p className="text-[11px] font-medium">{active.plan} Custom SLA</p>
                                    <p className="text-[9.5px] text-muted-foreground">Tahunan, diperbarui 01 Jan 2026</p>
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
                                    className="h-10 w-full appearance-none rounded-full border border-[#f0c9c6] bg-white pl-3 pr-9 text-[11.5px] font-medium text-[#c2413a] outline-none dark:bg-transparent"
                                >
                                    <option value="user">Peran: Kreator</option>
                                    <option value="admin">Peran: Admin</option>
                                </select>
                                <UserRoundCheck className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#c2413a]" />
                                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-3.5 -translate-y-1/2 text-[#c2413a]" />
                            </div>

                            <p className="mt-2 text-center text-[9px] leading-4 text-muted-foreground">
                                Menonaktifkan {active.name}? Pengguna tidak bisa masuk sampai diaktifkan kembali.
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
        </>
    );
}
