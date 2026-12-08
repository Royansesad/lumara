import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Clock, Cpu, FileText, Image as ImageIcon, MoreVertical } from 'lucide-react';
import { useState } from 'react';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type Props = {
    metrics: { requests: number; tokens: number; cost: number; users: number; active_models: number; compute_hours: number; success_rate: number };
    distribution: { model: string; total: number; percent: number }[];
    trend: { date: string; tokens: number }[];
    modelHealth: { model: string; total: number; errors: number; error_rate: number; latency_ms: number }[];
    readiness: { label: string; ready: boolean; detail: string }[];
    alerts: { tone: 'danger' | 'warning'; title: string; detail: string }[];
    recent: { id: number; user: string; model: string | null; kind: string; tokens: number; tokens_in: number; tokens_out: number; cost: number; created_at: string | null }[];
};

const statTones = [
    { bg: 'bg-[#fdeede]', label: 'Model AI Aktif', note: 'Model terpasang & sehat.', href: '/admin/model' },
    { bg: 'bg-[#e3ecfb]', label: 'Total Permintaan', note: 'Total panggilan API bulan ini.', href: '/admin/permintaan' },
    { bg: 'bg-[#e0f4ea]', label: 'Tingkat Keberhasilan', note: 'Permintaan sukses dari seluruh provider.', href: '/admin/permintaan?status=success' },
];

export default function AdminDashboard({ metrics, distribution, modelHealth, readiness, alerts, recent }: Props) {
    const page = usePage<{ auth: { user: { name: string } }; workspace: { percent: number; tokens_used: number; token_limit: number; plan: { name: string } } | null }>();
    const firstName = page.props.auth.user.name.split(' ')[0];
    const workspace = page.props.workspace;
    const percent = workspace?.percent ?? 0;
    const requestTotal = metrics.requests >= 1_000_000 ? `${(metrics.requests / 1_000_000).toFixed(2).replace('.', ',')} jt` : formatNumber(metrics.requests);
    const tokensUsed = workspace?.tokens_used ?? 0;
    const tokenLimit = workspace?.token_limit ?? 0;
    const maxRecentTokens = Math.max(1, ...recent.map((row) => row.tokens));

    const stats = [
        { ...statTones[0], value: formatNumber(metrics.active_models) },
        { ...statTones[1], value: formatNumber(metrics.requests) },
        { ...statTones[2], value: `${metrics.success_rate}%` },
    ];

    const totalDistribution = distribution.reduce((sum, row) => sum + row.percent, 0) || 1;
    const barTones = ['bg-[#7c5cff]', 'bg-[#e878b0]', 'bg-[#4cd6a0]', 'bg-[#14141a]'];
    const requestTabs = ['Semua', 'Chat', 'Visi', 'API'];
    const [requestTab, setRequestTab] = useState('Semua');
    const filteredRecent = recent.filter((row) => {
        if (requestTab === 'Semua') {
            return true;
        }

        if (requestTab === 'Chat') {
            return row.kind === 'chat';
        }

        if (requestTab === 'Visi') {
            return row.kind === 'image' || row.kind === 'sketch-to-image';
        }

        return !['chat', 'image', 'sketch-to-image'].includes(row.kind);
    });

    return (
        <>
            <Head title="Dashboard admin" />

            <div className="space-y-6">
                {alerts.length > 0 && (
                    <div className="space-y-2">
                        {alerts.map((alert) => (
                            <div
                                key={alert.title}
                                className={cn(
                                    'rounded-[14px] border px-4 py-3',
                                    alert.tone === 'danger' ? 'border-destructive/20 bg-rose text-destructive' : 'border-[#f0d9ae] bg-[#fdeede] text-[#8a5a12]',
                                )}
                            >
                                <p className="text-[11.5px] font-semibold">{alert.title}</p>
                                <p className="mt-0.5 text-[10.5px] opacity-80">{alert.detail}</p>
                            </div>
                        ))}
                    </div>
                )}

                <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_352px]">
                    <div className="space-y-4">
                        <div>
                            <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.03em]">Halo {firstName},</h1>
                            <p className="mt-1 text-[12px] text-muted-foreground">Pantau utilisasi dan kendali AI secara mendalam dan efektif.</p>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                            {stats.map((stat) => (
                                <Link key={stat.label} href={stat.href} className={cn('relative rounded-[16px] p-4 transition hover:-translate-y-0.5', stat.bg)}>
                                    <p className="max-w-[118px] text-[13px] font-semibold leading-tight">{stat.label}</p>
                                    <p className="mt-1 max-w-[126px] text-[10px] leading-4 text-[#5c5c69]">{stat.note}</p>
                                    <div className="mt-5 flex items-end justify-between">
                                        <span className="text-[30px] font-semibold leading-none tracking-[-0.03em]">{stat.value}</span>
                                        <span className="grid size-8 place-items-center rounded-full bg-ink text-white dark:bg-white dark:text-ink">
                                            <ArrowUpRight className="size-4" />
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>

                        <Link href="/admin/penagihan" className="flex flex-wrap items-center gap-4 rounded-[16px] bg-[#ded4fb] px-5 py-4 transition hover:bg-[#d6caf9]">
                            <span className="rounded-full bg-white/70 dark:bg-white/15 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#4b2fb5]">Pro</span>
                            <div className="min-w-0 flex-1">
                                <p className="text-[11px] text-[#4b2fb5]">Optimalkan dengan Lumara</p>
                                <p className="text-[19px] font-semibold leading-tight tracking-[-0.02em] text-[#2b1d63]">
                                    Cepat! Hemat hingga 18%
                                    <br />
                                    biaya token
                                </p>
                            </div>
                            <span className="size-2 rounded-full bg-ink" />
                            <span className="grid size-9 place-items-center rounded-full bg-ink text-white dark:bg-white dark:text-ink">
                                <ArrowUpRight className="size-4" />
                            </span>
                        </Link>

                        <div className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Permintaan terbaru</h2>
                                        <span className="rounded-full bg-[#ece7fb] px-2 py-0.5 text-[9px] font-medium text-[#5b3fc9]">{formatNumber(metrics.requests)} permintaan</span>
                                    </div>
                                    <p className="mt-1 max-w-[220px] text-[10px] leading-4 text-muted-foreground">Pantau ringkasan log permintaan terakhir sistem</p>
                                </div>
                                <div className="flex items-center gap-1 rounded-full bg-secondary/70 p-1">
                                    {requestTabs.map((tab) => (
                                        <button
                                            key={tab}
                                            type="button"
                                            onClick={() => setRequestTab(tab)}
                                            className={cn(
                                                'rounded-full px-2.5 py-1 text-[9.5px]',
                                                requestTab === tab ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground',
                                            )}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="mt-4 divide-y divide-border/70">
                                {filteredRecent.slice(0, 4).map((row, index) => (
                                    <Link
                                        key={row.id}
                                        href={`/admin/permintaan${row.model ? `?q=${encodeURIComponent(row.model)}` : ''}`}
                                        className="flex flex-wrap items-center gap-3 py-3 transition hover:bg-secondary/30"
                                    >
                                        <span
                                            className={cn(
                                                'grid size-8 shrink-0 place-items-center rounded-[10px]',
                                                index % 3 === 0 ? 'bg-[#dff3ea] text-[#2f9e63]' : index % 3 === 1 ? 'bg-[#e6e9fd] text-[#5b6bd8]' : 'bg-[#efe7fd] text-[#7c5cff]',
                                            )}
                                        >
                                            {row.kind === 'image' ? <ImageIcon className="size-3.5" /> : row.kind === 'chat' ? <Cpu className="size-3.5" /> : <FileText className="size-3.5" />}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[11px] font-semibold">{(row.model ?? row.kind).toUpperCase()}</p>
                                            <p className="truncate text-[9.5px] text-muted-foreground">
                                                {row.user} · {row.created_at ?? 'baru saja'}
                                            </p>
                                        </div>
                                        <span className="relative grid size-6 place-items-center">
                                            <svg viewBox="0 0 24 24" className="size-6 -rotate-90">
                                                <circle cx="12" cy="12" r="9" fill="none" stroke="#ececf1" strokeWidth="2.5" />
                                                <circle
                                                    cx="12"
                                                    cy="12"
                                                    r="9"
                                                    fill="none"
                                                    stroke="#7c5cff"
                                                    strokeWidth="2.5"
                                                    strokeDasharray={`${Math.max(2, (row.tokens / maxRecentTokens) * 56)} 56`}
                                                    strokeLinecap="round"
                                                />
                                            </svg>
                                            <span className="absolute text-[6.5px] font-medium text-muted-foreground">{Math.round((row.tokens / maxRecentTokens) * 100)}%</span>
                                        </span>
                                        <div className="flex items-center gap-3 text-right">
                                            <div>
                                                <p className="text-[13px] font-semibold leading-none">{formatNumber(row.tokens_in)}</p>
                                                <p className="mt-0.5 text-[8px] uppercase tracking-wide text-muted-foreground">masuk</p>
                                            </div>
                                            <div>
                                                <p className="text-[13px] font-semibold leading-none">{formatNumber(row.tokens_out)}</p>
                                                <p className="mt-0.5 text-[8px] uppercase tracking-wide text-muted-foreground">keluar</p>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                                {filteredRecent.length === 0 && <p className="py-6 text-center text-[11px] text-muted-foreground">Belum ada permintaan pada kategori ini.</p>}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="rounded-[16px] bg-[#1c1d2b] p-5 text-white">
                            <div className="flex items-center gap-2">
                                <span className="grid size-6 place-items-center rounded-full bg-[#7c5cff]/30">
                                    <Cpu className="size-3.5 text-[#c9bfff]" />
                                </span>
                                <p className="text-[22px] font-semibold tracking-[-0.02em]">{requestTotal}</p>
                                <span className="text-[11px] text-white/60">permintaan</span>
                            </div>
                            <p className="mt-4 flex items-center gap-2 text-[11px] text-white/60">
                                <Clock className="size-3.5" />
                                {metrics.compute_hours} jam <span className="text-white/40">waktu komputasi terpakai</span>
                            </p>
                        </div>

                        <div className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex items-start justify-between">
                                <div>
                                    <h2 className="text-[14px] font-semibold tracking-[-0.02em]">Penggunaan kuota</h2>
                                    <p className="mt-0.5 text-[10px] text-muted-foreground">Paket saat ini: {workspace?.plan.name ?? 'Enterprise'}</p>
                                </div>
                                <Link href="/admin/penagihan" aria-label="Buka penagihan">
                                    <MoreVertical className="size-4 text-muted-foreground" />
                                </Link>
                            </div>

                            <QuotaGauge percent={percent} />

                            <p className="mt-3 text-center text-[10.5px] text-muted-foreground">
                                {formatNumber(tokensUsed)} dari {formatNumber(tokenLimit)} token kuota terpakai
                            </p>

                            <div className="mt-4 flex items-center gap-2">
                                <Link href="/admin/penagihan" className="flex-1 rounded-full border border-border py-2 text-center text-[10.5px] font-medium">
                                    Rincian paket
                                </Link>
                                <Link href="/admin/pengguna" className="flex-1 rounded-full bg-ink py-2 text-center text-[10.5px] font-medium text-white dark:bg-white dark:text-ink">
                                    Tingkatkan
                                </Link>
                            </div>
                        </div>

                        <div className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex items-start justify-between">
                                <div>
                                    <h2 className="text-[14px] font-semibold tracking-[-0.02em]">Distribusi model populer</h2>
                                    <p className="mt-0.5 text-[10px] text-muted-foreground">Berdasarkan volume permintaan</p>
                                </div>
                                <Link href="/admin/permintaan" aria-label="Buka daftar permintaan">
                                    <MoreVertical className="size-4 text-muted-foreground" />
                                </Link>
                            </div>

                            <div className="mt-4 flex h-2 gap-1 overflow-hidden rounded-full">
                                {distribution.slice(0, 4).map((row, index) => (
                                    <span key={row.model} className={cn('h-full rounded-full', barTones[index % barTones.length])} style={{ width: `${(row.percent / totalDistribution) * 100}%` }} />
                                ))}
                                {distribution.length === 0 && <span className="h-full w-full rounded-full bg-secondary" />}
                            </div>

                            <div className="mt-4 space-y-3">
                                {distribution.slice(0, 3).map((row, index) => (
                                    <div key={row.model} className="flex items-center gap-2">
                                        <span className={cn('size-1.5 rounded-full', barTones[index % barTones.length])} />
                                        <span className="min-w-0 flex-1 truncate text-[10.5px]">{row.model}</span>
                                        <span className="text-[10.5px] font-medium">{row.percent}%</span>
                                    </div>
                                ))}
                                {distribution.length === 0 && <p className="text-[10.5px] text-muted-foreground">Belum ada data distribusi.</p>}
                            </div>
                        </div>

                        <div className="rounded-[16px] border border-border bg-card p-5">
                            <div className="flex items-start justify-between">
                                <div>
                                    <h2 className="text-[14px] font-semibold tracking-[-0.02em]">Kesehatan model & sistem</h2>
                                    <p className="mt-0.5 text-[10px] text-muted-foreground">7 hari terakhir · galat, latensi, dan kesiapan layanan</p>
                                </div>
                                <Link href="/admin/model" aria-label="Buka model AI">
                                    <MoreVertical className="size-4 text-muted-foreground" />
                                </Link>
                            </div>

                            <div className="mt-3 space-y-2">
                                {modelHealth.map((row) => (
                                    <div key={row.model} className="flex items-center gap-2 text-[10.5px]">
                                        <span className="min-w-0 flex-1 truncate">{row.model}</span>
                                        <span className="text-muted-foreground">{row.total} panggilan</span>
                                        <span className={cn('pill px-1.5 py-0.5 text-[8.5px]', row.error_rate > 20 ? 'bg-rose text-destructive' : 'bg-mint text-emerald-700 dark:text-emerald-300')}>
                                            {row.error_rate}% galat
                                        </span>
                                        <span className="w-14 text-right text-muted-foreground">{row.latency_ms} ms</span>
                                    </div>
                                ))}
                                {modelHealth.length === 0 && <p className="text-[10.5px] text-muted-foreground">Belum ada permintaan AI tercatat.</p>}
                            </div>

                            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-3">
                                {readiness.map((item) => (
                                    <span
                                        key={item.label}
                                        title={item.detail}
                                        className={cn('pill px-2 py-0.5 text-[9px]', item.ready ? 'bg-mint text-emerald-700 dark:text-emerald-300' : 'bg-rose text-destructive')}
                                    >
                                        {item.label}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

function QuotaGauge({ percent }: { percent: number }) {
    const ticks = Array.from({ length: 27 });

    return (
        <div className="relative mx-auto mt-5 h-[92px] w-[188px]">
            <svg viewBox="0 0 200 108" className="absolute inset-0 h-full w-full">
                {ticks.map((_, index) => {
                    const angle = Math.PI + (index / (ticks.length - 1)) * Math.PI;
                    const inner = 78;
                    const outer = 92;
                    const cx = 100;
                    const cy = 100;
                    const active = index / (ticks.length - 1) <= percent / 100;

                    return (
                        <line
                            key={index}
                            x1={cx + Math.cos(angle) * inner}
                            y1={cy + Math.sin(angle) * inner}
                            x2={cx + Math.cos(angle) * outer}
                            y2={cy + Math.sin(angle) * outer}
                            stroke={active ? '#7c5cff' : '#e6e4ee'}
                            strokeWidth="3.5"
                            strokeLinecap="round"
                        />
                    );
                })}
            </svg>
            <div className="absolute inset-x-0 bottom-2 text-center">
                <p className="text-[24px] font-semibold leading-none tracking-[-0.03em]">{percent}%</p>
            </div>
        </div>
    );
}
