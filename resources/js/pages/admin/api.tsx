import { Head, Link } from '@inertiajs/react';
import { Copy, Download, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { copyText } from '@/lib/clipboard';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type Token = {
    id: number;
    name: string;
    prefix: string;
    last_four: string;
    status: string;
    created_at: string | null;
    last_used_at: string;
    revoked_at: string | null;
    expires_at: string | null;
    abilities: string[];
    ability_labels: string[];
    owner: string;
};

type Endpoint = { method: string; path: string; calls: number; percent: number };
type Log = { time: string | null; token: string | null; endpoint: string; status: string; tone: string; latency: string };
type AbilityOption = { value: string; label: string };

type Props = {
    baseUrl: string;
    tokens: Token[];
    usage: { used: number; limit: number; percent: number; requests_last_hour: number; cycle: string };
    endpoints: Endpoint[];
    total_requests: number;
    average_latency: number;
    logs: Log[];
    ability_options: AbilityOption[];
};

export default function AdminApi({ baseUrl, tokens, usage, endpoints, total_requests, average_latency, logs, ability_options }: Props) {
    const [items, setItems] = useState(tokens);
    const [createOpen, setCreateOpen] = useState(false);
    const [auditOpen, setAuditOpen] = useState(false);
    const [name, setName] = useState('');
    const [plain, setPlain] = useState<string | null>(null);
    const [expiresIn, setExpiresIn] = useState('30');
    const [scopes, setScopes] = useState<string[]>(['models', 'me']);
    const [busy, setBusy] = useState(false);
    const [revoking, setRevoking] = useState<number | null>(null);

    const copy = async (value: string) => {
        const copied = await copyText(value);

        if (copied) {
            toast.success('Disalin ke clipboard.');
        } else {
            toast.error('Gagal menyalin ke clipboard.');
        }
    };

    const createKey = async () => {
        setBusy(true);

        try {
            const result = await api.post<{ plain: string; token: Token }>('/admin/api-developer', {
                name,
                expires_in_days: expiresIn === '' ? null : Number(expiresIn),
                abilities: scopes,
            });
            setItems((current) => [result.token, ...current]);
            setPlain(result.plain);
            setName('');
            toast.success('Kunci API dibuat. Salin sekarang — nilainya tidak ditampilkan lagi.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal membuat kunci API.');
        } finally {
            setBusy(false);
        }
    };

    const revoke = async (token: Token) => {
        if (!window.confirm(`Cabut kunci ${token.name}? Klien yang memakainya akan langsung ditolak.`)) {
            return;
        }

        setRevoking(token.id);

        try {
            await api.del(`/admin/api-developer/${token.id}`);
            setItems((current) => current.map((item) => (item.id === token.id ? { ...item, status: 'dicabut', revoked_at: 'baru saja' } : item)));
            toast.success('Kunci API dicabut.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal mencabut kunci.');
        } finally {
            setRevoking(null);
        }
    };

    const exportLogs = () => {
        if (logs.length === 0) {
            toast.info('Belum ada log untuk diekspor.');
            return;
        }

        const header = ['Waktu', 'Endpoint', 'Status', 'Latensi'];
        const rows = logs.map((log) => [log.time ?? '', log.endpoint, log.status, log.latency]);
        const csv = [header, ...rows].map((cells) => cells.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
        const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = `log-api-lumara-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success('Laporan CSV diunduh.');
    };

    const activeTokens = items.filter((token) => token.status === 'aktif');

    return (
        <>
            <Head title="API Developer" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                            Produk &amp; Alat <span className="mx-1">·</span> REST API v1
                        </p>
                        <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.03em]">API Developer</h1>
                        <p className="mt-1 text-[12px] text-muted-foreground">Kelola kredensial API key, pantau batas kuota &amp; rate limit, serta log inferensi.</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setPlain(null);
                            setCreateOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink"
                    >
                        <Plus className="size-3.5" />
                        Buat API Key
                    </button>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Kredensial API Key</h2>
                                <p className="mt-0.5 text-[10px] text-muted-foreground">{activeTokens.length} kunci aktif terdaftar dalam workspace produksi</p>
                            </div>
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-[9px] text-muted-foreground">Live Gateway</span>
                        </div>

                        <div className="mt-4 space-y-2.5">
                            {items.slice(0, 5).map((token) => (
                                <div key={token.id} className="rounded-[10px] bg-[#f7f6f9] px-3.5 py-2.5">
                                    <div className="flex items-center gap-2">
                                        <p className="text-[10.5px] font-medium">{token.name}</p>
                                        <span
                                            className={
                                                token.status === 'aktif'
                                                    ? 'rounded-full bg-[#e3f4ea] px-1.5 py-0.5 text-[8px] font-medium text-[#2f9e63]'
                                                    : 'rounded-full bg-[#f1f0f4] px-1.5 py-0.5 text-[8px] font-medium text-[#6d6d78]'
                                            }
                                        >
                                            {token.status === 'aktif' ? 'Aktif' : 'Dicabut'}
                                        </span>
                                        <div className="ml-auto flex items-center gap-2 text-muted-foreground">
                                            <button type="button" onClick={() => void copy(`${token.prefix}••••${token.last_four}`)} aria-label="Salin kunci">
                                                <Copy className="size-3.5" />
                                            </button>
                                            {token.status === 'aktif' && (
                                                <button type="button" disabled={revoking === token.id} onClick={() => void revoke(token)} aria-label="Cabut kunci" className="disabled:opacity-40">
                                                    <Trash2 className="size-3.5 text-[#d9534f]" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                                        <code className="rounded bg-secondary px-2 py-0.5 font-mono text-[9.5px] dark:bg-white/10">
                                            {token.prefix}••••••••••••{token.last_four}
                                        </code>
                                        <span className="text-[8.5px] text-muted-foreground">Dibuat {token.created_at ?? '-'}</span>
                                        <span className="text-[8.5px] text-muted-foreground">Dipakai {token.last_used_at}</span>
                                        <span className="text-[8.5px] text-muted-foreground">Kedaluwarsa {token.expires_at ?? 'tanpa batas'}</span>
                                    </div>
                                    <p className="mt-1 text-[8.5px] text-muted-foreground">Scope: {token.ability_labels.join(' · ')}</p>
                                </div>
                            ))}
                            {items.length === 0 && <p className="rounded-[10px] bg-[#f7f6f9] px-3.5 py-6 text-center text-[10.5px] text-muted-foreground">Belum ada API key. Buat kunci pertama Anda.</p>}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[9px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                                <ShieldCheck className="size-3" /> Tersimpan aman dengan hash SHA-256
                            </span>
                            <button type="button" onClick={() => setAuditOpen(true)} className="font-medium text-[#5b3fc9]">
                                Buka audit log kunci
                            </button>
                        </div>
                    </div>

                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Batas Rate &amp; Kuota</h2>
                                <p className="mt-0.5 text-[10px] text-muted-foreground">Tier 4 Enterprise</p>
                            </div>
                            <span className="rounded-full bg-[#efe7fd] px-2.5 py-1 text-[9px] font-medium text-[#5b3fc9]">Enterprise SLA</span>
                        </div>

                        <div className="mt-4 rounded-[12px] bg-[#f7f6f9] p-4">
                            <div className="flex items-center justify-between">
                                <p className="text-[10.5px] font-medium">Konsumsi Kuota Bulanan</p>
                                <p className="text-[10.5px] font-semibold">{usage.percent}%</p>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e6e4ee]">
                                <div className="h-full rounded-full bg-ink dark:bg-white" style={{ width: `${usage.percent}%` }} />
                            </div>
                            <p className="mt-2 text-[9px] text-muted-foreground">
                                {formatNumber(usage.used)} / {formatNumber(usage.limit)} token
                            </p>
                        </div>

                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            <div className="rounded-[12px] bg-[#f7f6f9] p-3.5">
                                <p className="text-[8.5px] text-muted-foreground">Request 60 Menit Terakhir</p>
                                <p className="mt-0.5 text-[16px] font-semibold leading-none">{formatNumber(usage.requests_last_hour)}</p>
                                <p className="mt-1 text-[8.5px] text-muted-foreground">Dihitung dari log gateway</p>
                            </div>
                            <div className="rounded-[12px] bg-[#f7f6f9] p-3.5">
                                <p className="text-[8.5px] text-muted-foreground">Siklus Penagihan</p>
                                <p className="mt-0.5 text-[14px] font-semibold leading-none">{usage.cycle}</p>
                                <p className="mt-1 text-[8.5px] text-muted-foreground">Reset kuota otomatis</p>
                            </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[9px]">
                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                                <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                                Cluster Gateway ID-JKT-01 Prima
                            </span>
                            <Link href="/admin/pengguna" className="font-medium text-[#4b4b56]">
                                Naikkan Limit
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Penggunaan per Endpoint</h2>
                                <p className="mt-0.5 text-[10px] text-muted-foreground">Berdasarkan volume request 30 hari</p>
                            </div>
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-[9px] text-muted-foreground">Total {formatNumber(total_requests)} Req</span>
                        </div>

                        <div className="mt-4 space-y-3">
                            {endpoints.map((endpoint) => (
                                <div key={endpoint.path}>
                                    <div className="flex items-center justify-between text-[9.5px]">
                                        <span className="font-mono">
                                            <span className="text-muted-foreground">{endpoint.method}</span> {endpoint.path}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {formatNumber(endpoint.calls)} req ({endpoint.percent}%)
                                        </span>
                                    </div>
                                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#f0eef4]">
                                        <div className="h-full rounded-full bg-ink dark:bg-white" style={{ width: `${endpoint.percent}%` }} />
                                    </div>
                                </div>
                            ))}
                            {endpoints.length === 0 && <p className="text-[10.5px] text-muted-foreground">Belum ada trafik API dalam 30 hari terakhir.</p>}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[9px] text-muted-foreground">
                            <span>Rata-rata latensi agregat: {formatNumber(average_latency)} ms</span>
                            <button type="button" onClick={exportLogs} className="inline-flex items-center gap-1 font-medium text-[#5b3fc9]">
                                <Download className="size-2.5" /> Unduh laporan CSV
                            </button>
                        </div>
                    </div>

                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Contoh Integrasi Kode</h2>
                                <p className="mt-0.5 text-[10px] text-muted-foreground">Contoh kode cURL</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => void copy(`curl ${baseUrl}/models -H "Authorization: Bearer <API_KEY>"`)}
                                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[9.5px] font-medium"
                            >
                                <Copy className="size-3" />
                                Salin Kode
                            </button>
                        </div>

                        <div className="mt-4 overflow-hidden rounded-[12px] bg-[#14151b] p-4">
                            <div className="flex items-center gap-1.5">
                                <span className="size-1.5 rounded-full bg-[#f26a5c]" />
                                <span className="size-1.5 rounded-full bg-[#f5be4f]" />
                                <span className="size-1.5 rounded-full bg-[#4cc38a]" />
                                <span className="ml-2 text-[8.5px] text-white/40">bash — cURL v1</span>
                            </div>
                            <pre className="mt-2 overflow-x-auto font-mono text-[9px] leading-4 text-white/75">
{`curl ${baseUrl}/models \\\\
  -H "Authorization: Bearer <API_KEY>"`}
                            </pre>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[9px] text-muted-foreground">
                            <span>Endpoint tersedia: /v1/models, /v1/me</span>
                            <Link href="/admin/dokumentasi" className="font-medium text-[#5b3fc9]">
                                Buka Referensi API →
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="rounded-[16px] border border-border bg-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Log Permintaan Inferensi</h2>
                            <p className="mt-0.5 text-[10px] text-muted-foreground">5 log request terkini dari gateway</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-[9.5px] text-[#2f9e63]">
                            <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                            Log tersinkron
                        </span>
                    </div>

                    <table className="mt-4 w-full">
                        <thead>
                            <tr className="bg-[#f7f6f9] text-left text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                <th className="px-3 py-2.5">Timestamp</th>
                                <th className="px-3 py-2.5">Token</th>
                                <th className="px-3 py-2.5">Endpoint Inferensi</th>
                                <th className="px-3 py-2.5">Status Response</th>
                                <th className="px-3 py-2.5 text-right">Latency</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map((log, index) => (
                                <tr key={`${log.time}-${index}`} className="border-b border-border/60 text-[10px]">
                                    <td className="px-3 py-3 text-muted-foreground">{log.time}</td>
                                    <td className="px-3 py-3 text-muted-foreground">{log.token ?? 'Sesi web'}</td>
                                    <td className="px-3 py-3 font-mono text-[9.5px]">{log.endpoint}</td>
                                    <td className="px-3 py-3">
                                        <span className={`rounded px-2 py-0.5 text-[8.5px] font-medium ${log.tone}`}>{log.status}</span>
                                    </td>
                                    <td className="px-3 py-3 text-right text-muted-foreground">{log.latency}</td>
                                </tr>
                            ))}
                            {logs.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="py-8 text-center text-[11px] text-muted-foreground">
                                        Belum ada log inferensi.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[9px] text-muted-foreground">
                        <span>Menampilkan {logs.length} log terakhir dari {formatNumber(total_requests)} rekaman 30 hari.</span>
                        <button type="button" onClick={() => setAuditOpen(true)} className="font-medium text-[#5b3fc9]">
                            Lihat audit kunci API →
                        </button>
                    </div>
                </div>
            </div>

            {createOpen && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setCreateOpen(false)}>
                    <div className="w-full max-w-sm rounded-[18px] bg-card p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-[13px] font-semibold">Buat API key baru</p>
                                <p className="mt-0.5 text-[10px] text-muted-foreground">Kunci hanya ditampilkan sekali setelah dibuat.</p>
                            </div>
                            <button type="button" onClick={() => setCreateOpen(false)} aria-label="Tutup">
                                <X className="size-3.5 text-muted-foreground" />
                            </button>
                        </div>

                        {plain === null ? (
                            <>
                                <input
                                    value={name}
                                    onChange={(event) => setName(event.target.value)}
                                    placeholder="Nama kunci, mis. Produksi"
                                    className="mt-4 h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] outline-none"
                                />
                                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                    <label className="text-[9px] text-muted-foreground">
                                        Masa berlaku
                                        <select
                                            value={expiresIn}
                                            onChange={(event) => setExpiresIn(event.target.value)}
                                            className="mt-1 h-9 w-full rounded-[8px] border border-border bg-card px-2 text-[10.5px] text-foreground outline-none"
                                        >
                                            <option value="7">7 hari</option>
                                            <option value="30">30 hari</option>
                                            <option value="90">90 hari</option>
                                            <option value="365">1 tahun</option>
                                        </select>
                                    </label>
                                    <div className="text-[9px] text-muted-foreground">
                                        Scope akses
                                        <div className="mt-1 space-y-0.5">
                                            {ability_options.map((option) => (
                                                <label key={option.value} className="flex items-center gap-1.5 text-[9.5px] text-foreground">
                                                    <input
                                                        type="checkbox"
                                                        checked={scopes.includes(option.value)}
                                                        onChange={(event) =>
                                                            setScopes((current) =>
                                                                event.target.checked ? [...current, option.value] : current.filter((value) => value !== option.value),
                                                            )
                                                        }
                                                    />
                                                    {option.value}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    disabled={busy || name.trim() === '' || scopes.length === 0}
                                    onClick={() => void createKey()}
                                    className="mt-3 w-full rounded-full bg-ink py-2.5 text-[11.5px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                                >
                                    {busy ? 'Membuat...' : 'Buat kunci'}
                                </button>
                            </>
                        ) : (
                            <>
                                <code className="mt-4 block break-all rounded-[8px] bg-secondary px-3 py-2 font-mono text-[10px]">{plain}</code>
                                <button type="button" onClick={() => void copy(plain)} className="mt-3 w-full rounded-full bg-ink py-2.5 text-[11.5px] font-medium text-white dark:bg-white dark:text-ink">
                                    Salin kunci
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}

            {auditOpen && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setAuditOpen(false)}>
                    <div className="w-full max-w-lg rounded-[18px] bg-card p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-[13px] font-semibold">Audit log kunci API</p>
                                <p className="mt-0.5 text-[10px] text-muted-foreground">Riwayat pembuatan, pemakaian, dan pencabutan kunci.</p>
                            </div>
                            <button type="button" onClick={() => setAuditOpen(false)} aria-label="Tutup">
                                <X className="size-3.5 text-muted-foreground" />
                            </button>
                        </div>

                        <div className="mt-4 max-h-[50vh] space-y-2 overflow-y-auto">
                            {items.map((token) => (
                                <div key={token.id} className="rounded-[10px] bg-[#f7f6f9] px-3 py-2 text-[10px]">
                                    <div className="flex items-center gap-2">
                                        <p className="font-medium">{token.name}</p>
                                        <span className={cn('ml-auto rounded-full px-2 py-0.5 text-[8.5px]', token.status === 'aktif' ? 'bg-[#e3f4ea] text-[#2f9e63]' : 'bg-[#f1f0f4] text-[#6d6d78]')}>{token.status}</span>
                                    </div>
                                    <p className="mt-1 text-[9px] text-muted-foreground">
                                        Dibuat {token.created_at ?? '-'} · terakhir dipakai {token.last_used_at}
                                        {token.revoked_at ? ` · dicabut ${token.revoked_at}` : ''} · pemilik {token.owner}
                                    </p>
                                    <p className="mt-0.5 text-[9px] text-muted-foreground">
                                        Scope: {token.ability_labels.join(', ')} · kedaluwarsa {token.expires_at ?? 'tanpa batas'}
                                    </p>
                                </div>
                            ))}
                            {items.length === 0 && <p className="py-6 text-center text-[10.5px] text-muted-foreground">Belum ada riwayat kunci.</p>}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
