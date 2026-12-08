import { Head } from '@inertiajs/react';
import { ChevronDown, ChevronLeft, ChevronRight, Clock, ShieldAlert, ShieldCheck, ThumbsUp, TriangleAlert, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

type Flag = {
    id: number;
    user: string;
    reason: string;
    model: string | null;
    created_at: string | null;
    risk: string;
    risk_rule: string;
    risk_reason: string;
    decision: string | null;
    note: string | null;
    age_hours: number;
    overdue: boolean;
    prompt_excerpt: string | null;
    assigned_to: string | null;
    assigned_to_id: number | null;
    reviewed_at: string | null;
    reviewed_by: string | null;
};

type Counts = { pending: number; approved_today: number; rejected_today: number; assigned: number };
type Rule = { key: string; title: string; description: string; level: string };

type Props = {
    policies: Rule[];
    guardrails: { key: string; title: string; description: string }[];
    flags: Flag[];
    counts: Counts;
    sla_hours: number;
    burst: { threshold: number; window_minutes: number; excluded_signals: string[] };
    can_edit: boolean;
};

const severityTone: Record<string, string> = {
    tinggi: 'text-[#c2413a]',
    sedang: 'text-[#b07818]',
    rendah: 'text-[#2f9e63]',
};

const riskTone: Record<string, string> = {
    tinggi: 'bg-[#fdeaea] text-[#c2413a]',
    sedang: 'bg-[#fdf3dd] text-[#b07818]',
    rendah: 'bg-[#e3f4ea] text-[#2f9e63]',
};

const decisionLabel: Record<string, string> = {
    disetujui: 'Disetujui',
    ditolak: 'Ditolak',
    perlu_tinjau: 'Perlu Tinjau',
};

const recommendations: Record<string, string> = {
    tinggi: 'Tolak permintaan dan simpan alasan penolakan. Sinyal guardrail atau pengulangan kegagalan perlu ditindaklanjuti sebelum prompt dijalankan lagi.',
    sedang: 'Periksa payload dan parameter permintaan. Setujui hanya bila kegagalan berasal dari data masukan yang bisa diperbaiki pengguna.',
    rendah: 'Kegagalan berasal dari infrastruktur, kuota, atau konfigurasi. Setujui permintaan lalu perbaiki penyebabnya di sisi provider.',
};

const rejectionReasons = [
    'Upaya Injeksi Prompt / Jailbreak (DAN)',
    'Konten sensitif terlarang',
    'Data pribadi tidak terenkripsi',
    'Spam atau permintaan berulang',
];

export default function AdminModeration({ policies, guardrails, flags, counts, sla_hours, burst, can_edit }: Props) {
    const [tab, setTab] = useState('Semua');
    const [page, setPage] = useState(1);
    const [activeId, setActiveId] = useState<number | null>(flags[0]?.id ?? null);
    const [decisions, setDecisions] = useState<Record<number, { decision: string; note: string | null }>>(
        Object.fromEntries(flags.filter((flag) => flag.decision).map((flag) => [flag.id, { decision: flag.decision as string, note: flag.note }])),
    );
    const [summary, setSummary] = useState(counts);
    const [reason, setReason] = useState(flags[0]?.note ?? rejectionReasons[0]);
    const [saving, setSaving] = useState(false);
    const [assignments, setAssignments] = useState<Record<number, string | null>>(
        Object.fromEntries(flags.map((flag) => [flag.id, flag.assigned_to])),
    );

    const queue = flags.map((flag) => ({
        ...flag,
        state: decisions[flag.id]?.decision ?? 'perlu_tinjau',
        note: decisions[flag.id]?.note ?? null,
        assignee: assignments[flag.id] ?? null,
    }));
    const filtered = tab === 'Semua' ? queue : queue.filter((item) => item.risk === tab.toLowerCase());
    const perPage = 6;
    const lastPage = Math.max(1, Math.ceil(filtered.length / perPage));
    const safePage = Math.min(page, lastPage);
    const visible = filtered.slice((safePage - 1) * perPage, safePage * perPage);
    const active = queue.find((item) => item.id === activeId) ?? queue[0] ?? null;
    const tabs = ['Semua', 'Tinggi', 'Sedang', 'Rendah'];

    const decide = async (decision: 'disetujui' | 'ditolak' | 'perlu_tinjau') => {
        if (!active) {
            return;
        }

        setSaving(true);

        try {
            const result = await api.post<{ counts: Counts }>(`/admin/moderasi/${active.id}`, {
                decision,
                reason: decision === 'ditolak' ? reason : null,
            });

            setDecisions((current) => ({ ...current, [active.id]: { decision, note: decision === 'ditolak' ? reason : null } }));
            setSummary(result.counts);
            toast.success(`Antrean ditandai: ${decisionLabel[decision]}.`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal menyimpan keputusan.');
        } finally {
            setSaving(false);
        }
    };

    const assign = async (assignToMe: boolean) => {
        if (!active) {
            return;
        }

        setSaving(true);

        try {
            const result = await api.post<{ assigned_to: string | null }>(`/admin/moderasi/${active.id}/tugas`, { assign: assignToMe });
            setAssignments((current) => ({ ...current, [active.id]: result.assigned_to }));
            setSummary((current) => ({ ...current, assigned: Math.max(0, current.assigned + (assignToMe ? 1 : -1)) }));
            toast.success(assignToMe ? 'Tugas tinjauan diambil.' : 'Tugas tinjauan dilepas.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memperbarui penugasan.');
        } finally {
            setSaving(false);
        }
    };

    const bulkApprove = async () => {
        const ids = visible.filter((row) => row.decision === null).map((row) => row.id);

        if (ids.length === 0) {
            toast.info('Tidak ada antrean tertunda pada halaman ini.');
            return;
        }

        if (!window.confirm(`Setujui ${ids.length} permintaan pada halaman ini? Pemilik permintaan akan melihat keputusan ini.`)) {
            return;
        }

        setSaving(true);

        try {
            const result = await api.post<{ counts: Counts; updated: number }>('/admin/moderasi/bulk', { ids, decision: 'disetujui', reason: null });
            setDecisions((current) => ({ ...current, ...Object.fromEntries(ids.map((id) => [id, { decision: 'disetujui', note: null }])) }));
            setSummary(result.counts);
            toast.success(`${result.updated} antrean disetujui.`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal menyetujui antrean.');
        } finally {
            setSaving(false);
        }
    };

    const stateTone = (state: string) =>
        state === 'disetujui' ? 'bg-[#e3f4ea] text-[#2f9e63]' : state === 'ditolak' ? 'bg-[#fdeaea] text-[#c2413a]' : 'bg-[#fdf3dd] text-[#b07818]';

    return (
        <>
            <Head title="Moderasi prompt" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#efe7fd] px-2.5 py-1 text-[9px] font-medium text-[#5b3fc9]">
                                <span className="size-1.5 rounded-full bg-[#7c5cff]" />
                                Guardrail Real-Time
                            </span>
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-[9px] text-muted-foreground">{policies.length} aturan klasifikasi</span>
                        </div>
                        <h1 className="mt-2.5 text-[30px] font-semibold tracking-[-0.03em]">Moderasi Prompt</h1>
                        <p className="mt-1 max-w-[320px] text-[12px] leading-6 text-muted-foreground">
                            Inspeksi otomatis pelanggaran guardrail dan evaluasi risiko prompt inferensi. Eskalasi pengulangan: {burst.threshold} kegagalan / {burst.window_minutes} menit,{' '}
                            {guardrails.length} guardrail pra-inferensi aktif.
                        </p>
                    </div>

                    <div className="flex gap-2">
                        <div className="rounded-[12px] border border-border bg-card px-3 py-2 text-center">
                            <p className="text-[8.5px] uppercase tracking-wide text-muted-foreground">Antrean Tertunda</p>
                            <p className="text-[16px] font-semibold leading-tight">{summary.pending}</p>
                            <p className="text-[8.5px] text-muted-foreground">Prompt</p>
                        </div>
                        <div className="rounded-[12px] border border-border bg-card px-3 py-2 text-center">
                            <p className="text-[8.5px] uppercase tracking-wide text-muted-foreground">Disetujui Hari Ini</p>
                            <p className="text-[16px] font-semibold leading-tight text-[#2f9e63]">{summary.approved_today}</p>
                            <p className="text-[8.5px] text-muted-foreground">Prompt</p>
                        </div>
                        <div className="rounded-[12px] border border-border bg-card px-3 py-2 text-center">
                            <p className="text-[8.5px] uppercase tracking-wide text-muted-foreground">Ditolak Hari Ini</p>
                            <p className="text-[16px] font-semibold leading-tight text-[#c2413a]">{summary.rejected_today}</p>
                            <p className="text-[8.5px] text-muted-foreground">Prompt</p>
                        </div>
                        <div className="rounded-[12px] border border-border bg-card px-3 py-2 text-center">
                            <p className="text-[8.5px] uppercase tracking-wide text-muted-foreground">Ditugaskan</p>
                            <p className="text-[16px] font-semibold leading-tight">{summary.assigned}</p>
                            <p className="text-[8.5px] text-muted-foreground">SLA {sla_hours} jam</p>
                        </div>
                    </div>
                </div>

                <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <ShieldAlert className="size-4 text-muted-foreground" />
                                <h2 className="text-[15px] font-semibold leading-tight tracking-[-0.02em]">
                                    Antrean
                                    <br />
                                    Tinjauan
                                </h2>
                                <span className="rounded-full bg-secondary px-2 py-0.5 text-[9px] text-muted-foreground">{filtered.length}</span>
                            </div>
                            {can_edit && (
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => void bulkApprove()}
                                    className="rounded-full border border-border px-2.5 py-1 text-[9.5px] text-muted-foreground disabled:opacity-50"
                                >
                                    Setujui yang tampil
                                </button>
                            )}
                            <div className="flex items-center gap-1 rounded-full bg-secondary/70 p-1">
                                {tabs.map((item) => (
                                    <button
                                        key={item}
                                        type="button"
                                        onClick={() => {
                                            setTab(item);
                                            setPage(1);
                                        }}
                                        className={cn('rounded-full px-2.5 py-1 text-[9.5px]', tab === item ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground')}
                                    >
                                        {item}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="mt-4 overflow-hidden rounded-[10px] bg-[#f7f6f9]">
                            {visible.map((row) => (
                                <button
                                    key={row.id}
                                    type="button"
                                    onClick={() => {
                                        setActiveId(row.id);
                                        setReason(row.note ?? rejectionReasons[0]);
                                    }}
                                    className={cn('flex w-full items-center gap-2 border-b border-border/60 px-3 py-2.5 text-left transition last:border-0', active?.id === row.id ? 'bg-card shadow-sm' : 'hover:bg-card/60')}
                                >
                                    {active?.id === row.id && <span className="h-7 w-0.5 shrink-0 rounded-full bg-[#e8553f]" />}
                                    <span className="font-mono text-[9.5px] font-medium">PRM-{String(row.id).padStart(4, '0')}</span>
                                    <span className="min-w-0 flex-1 truncate text-[10px] text-[#4b4b56]">{row.reason}</span>
                                    <span className="hidden shrink-0 truncate text-[9px] text-muted-foreground sm:block">{row.user}</span>
                                    <span className="hidden items-center gap-1 text-[9px] md:flex">
                                        <span className={cn('size-1.5 rounded-full', row.risk === 'tinggi' ? 'bg-[#e8553f]' : row.risk === 'sedang' ? 'bg-[#f5b13d]' : 'bg-[#4cb47e]')} />
                                        <span className={cn('capitalize', severityTone[row.risk])}>{row.risk}</span>
                                    </span>
                                    {row.overdue && <span className="shrink-0 rounded-full bg-[#fdeaea] px-1.5 py-0.5 text-[8px] font-medium text-[#c2413a]">Lewat SLA</span>}
                                    <span className="hidden shrink-0 text-[9px] text-muted-foreground lg:block">{row.created_at}</span>
                                    <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[8.5px] font-medium', stateTone(row.state))}>{decisionLabel[row.state]}</span>
                                </button>
                            ))}
                            {filtered.length === 0 && <p className="px-3 py-8 text-center text-[11px] text-muted-foreground">Tidak ada antrean pada kategori ini.</p>}
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-[9.5px] text-muted-foreground">
                            <span>
                                Menampilkan {filtered.length === 0 ? 0 : (safePage - 1) * perPage + 1}–{Math.min(safePage * perPage, filtered.length)} dari {filtered.length} antrean
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                                    disabled={safePage <= 1}
                                    className="grid size-6 place-items-center rounded-full border border-border disabled:opacity-40"
                                    aria-label="Halaman sebelumnya"
                                >
                                    <ChevronLeft className="size-3" />
                                </button>
                                <span className="grid size-6 place-items-center rounded-full bg-secondary">{safePage}</span>
                                <button
                                    type="button"
                                    onClick={() => setPage((value) => Math.min(lastPage, value + 1))}
                                    disabled={safePage >= lastPage}
                                    className="grid size-6 place-items-center rounded-full border border-border disabled:opacity-40"
                                    aria-label="Halaman berikutnya"
                                >
                                    <ChevronRight className="size-3" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {active ? (
                        <div className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex items-center gap-2">
                                <p className="font-mono text-[11px] font-semibold">#PRM-{String(active.id).padStart(4, '0')}</p>
                                <span className={cn('rounded-full px-2 py-0.5 text-[8.5px] font-medium capitalize', riskTone[active.risk])}>
                                    Risiko {active.risk}
                                </span>
                                <Clock className="ml-auto size-3.5 text-muted-foreground" />
                            </div>
                            <p className="mt-1 text-[9.5px] text-muted-foreground">
                                {active.created_at} · {active.user} · {active.age_hours} jam menunggu
                            </p>

                            {active.prompt_excerpt && (
                                <>
                                    <p className="mt-4 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Cuplikan Prompt (ter-redaksi)</p>
                                    <div className="mt-2 rounded-[10px] bg-[#f7f6f9] p-3 font-mono text-[9px] leading-4 text-[#4b4b56]">
                                        {active.prompt_excerpt}
                                    </div>
                                </>
                            )}

                            <p className="mt-4 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Pesan Error Provider</p>
                            <div className="mt-2 rounded-[10px] bg-[#f7f6f9] p-3 text-[10px] leading-5 text-[#4b4b56]">
                                &ldquo;{active.reason}&rdquo;
                            </div>

                            <div className="mt-3 rounded-[10px] bg-[#fdf1f0] p-3">
                                <p className="flex items-center gap-1 text-[9px] font-semibold text-[#c2413a]">
                                    <ShieldCheck className="size-3" />
                                    Sinyal Risiko Terdeteksi:
                                </p>
                                <p className="mt-1.5 font-mono text-[8.5px] text-[#7a5b58]">{active.risk_rule}</p>
                                <p className="mt-1 text-[9.5px] leading-4 text-[#7a5b58]">{active.risk_reason}</p>
                            </div>

                            <div className="mt-2.5 rounded-[10px] bg-[#f7f6f9] p-3">
                                <p className="flex items-center gap-1 text-[9px] font-semibold text-[#4b4b56]">
                                    <ShieldCheck className="size-3" />
                                    Rekomendasi Tindakan
                                </p>
                                <p className="mt-1 text-[9.5px] leading-4 text-[#6d6d78]">
                                    {recommendations[active.risk]}
                                </p>
                            </div>

                            <div className="mt-3 flex items-center justify-between rounded-[10px] border border-border px-3 py-2 text-[9px] text-muted-foreground">
                                <span>
                                    Penanggung jawab: <span className="font-medium text-foreground">{active.assignee ?? 'Belum ditugaskan'}</span>
                                </span>
                                <button
                                    type="button"
                                    disabled={saving || !can_edit}
                                    onClick={() => void assign(active.assignee === null)}
                                    className="rounded-full border border-border px-2 py-0.5 text-[8.5px] disabled:opacity-40"
                                >
                                    {active.assignee === null ? 'Ambil tugas' : 'Lepas'}
                                </button>
                            </div>

                            {(active.reviewed_at || active.reviewed_by) && (
                                <p className="mt-2 text-[8.5px] text-muted-foreground">
                                    Ditinjau {active.reviewed_at ?? '-'} oleh {active.reviewed_by ?? 'Sistem'}.
                                </p>
                            )}

                            <p className="mt-3 text-[9px] text-muted-foreground">Alasan Penolakan (bila ditolak):</p>
                            <div className="relative mt-1">
                                <select
                                    value={reason}
                                    onChange={(event) => setReason(event.target.value)}
                                    className="h-9 w-full appearance-none rounded-full border border-border bg-card px-3.5 text-[10px] outline-none"
                                >
                                    {rejectionReasons.map((item) => (
                                        <option key={item} value={item}>
                                            {item}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
                            </div>

                            <div className="mt-4 flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={saving || !can_edit}
                                    onClick={() => void decide('disetujui')}
                                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#e3f4ea] py-2 text-[10px] font-medium text-[#2f9e63] disabled:opacity-50"
                                >
                                    <ThumbsUp className="size-3" />
                                    Setujui
                                </button>
                                <button
                                    type="button"
                                    disabled={saving || !can_edit}
                                    onClick={() => void decide('perlu_tinjau')}
                                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#fdf3dd] py-2 text-[10px] font-medium text-[#b07818] disabled:opacity-50"
                                >
                                    <TriangleAlert className="size-3" />
                                    Tinjau
                                </button>
                                <button
                                    type="button"
                                    disabled={saving || !can_edit}
                                    onClick={() => void decide('ditolak')}
                                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#e8553f] py-2 text-[10px] font-medium text-white disabled:opacity-50"
                                >
                                    <X className="size-3" />
                                    Tolak
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="grid min-h-[220px] place-items-center rounded-[16px] border border-dashed border-border bg-card/60 p-6 text-center text-[11px] text-muted-foreground">
                            Tidak ada antrean moderasi saat ini.
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
