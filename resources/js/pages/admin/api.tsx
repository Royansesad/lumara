import { Head } from '@inertiajs/react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { copyText } from '@/lib/clipboard';

type Token = { label: string; prefix: string; created_at: string; last_used_at: string; status: string };

const endpoints = [
    { method: 'POST', path: '/v1/chat/completions', calls: 822_348, percent: 64 },
    { method: 'POST', path: '/v1/embeddings', calls: 269_833, percent: 21 },
    { method: 'POST', path: '/v1/images/generations', calls: 128_492, percent: 10 },
    { method: 'POST', path: '/v1/moderations', calls: 64_246, percent: 5 },
    { method: 'GET', path: '/v1/models', calls: 12_850, percent: 1 },
];

const logs = [
    { time: '14:28:01', endpoint: 'POST /v1/chat/completions', status: '200 OK', tone: 'bg-[#e3f4ea] text-[#2f9e63]', latency: '142 ms' },
    { time: '14:27:54', endpoint: 'POST /v1/embeddings', status: '200 OK', tone: 'bg-[#e3f4ea] text-[#2f9e63]', latency: '48 ms' },
    { time: '14:27:32', endpoint: 'POST /v1/chat/completions', status: '429 Rate Limit', tone: 'bg-[#fdf3dd] text-[#b07818]', latency: '12 ms' },
    { time: '14:27:15', endpoint: 'POST /v1/images/generations', status: '200 OK', tone: 'bg-[#e3f4ea] text-[#2f9e63]', latency: '620 ms' },
    { time: '14:26:50', endpoint: 'POST /v1/chat/completions', status: '500 Timeout', tone: 'bg-[#fdeaea] text-[#c2413a]', latency: '1.240 ms' },
];

export default function AdminApi({ baseUrl, tokens }: { baseUrl: string; tokens: Token[] }) {
    const copy = async (value: string) => {
        const copied = await copyText(value);

        if (copied) {
            toast.success('Disalin ke clipboard.');
        } else {
            toast.error('Gagal menyalin ke clipboard.');
        }
    };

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
                        onClick={() => toast.info('Pembuatan API key memerlukan konfigurasi gateway.')}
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
                                <p className="mt-0.5 text-[10px] text-muted-foreground">{tokens.filter((token) => token.status === 'aktif').length} kunci aktif terdaftar dalam workspace produksi</p>
                            </div>
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-[9px] text-muted-foreground">Live Gateway</span>
                        </div>

                        <div className="mt-4 space-y-2.5">
                            {tokens.map((token) => (
                                <div key={token.label} className="rounded-[10px] bg-[#f7f6f9] px-3.5 py-2.5">
                                    <div className="flex items-center gap-2">
                                        <p className="text-[10.5px] font-medium">{token.label}</p>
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
                                            <button type="button" onClick={() => void copy(token.prefix)} aria-label="Salin kunci">
                                                <Copy className="size-3.5" />
                                            </button>
                                            <button type="button" onClick={() => toast.info('Pencabutan kunci belum diaktifkan.')} aria-label="Cabut kunci">
                                                <Trash2 className="size-3.5 text-[#d9534f]" />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                                        <code className="rounded bg-white px-2 py-0.5 font-mono text-[9.5px]">{token.prefix}••••••••••••••••94f2</code>
                                        <span className="text-[8.5px] text-muted-foreground">Dibuat {token.created_at}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[9px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">🔒 Tersimpan aman dengan enkripsi AES-256</span>
                            <button type="button" className="font-medium text-[#5b3fc9]">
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
                                <p className="text-[10.5px] font-semibold">68%</p>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e6e4ee]">
                                <div className="h-full w-[68%] rounded-full bg-[#14141a] dark:bg-white" />
                            </div>
                            <p className="mt-2 text-[9px] text-muted-foreground">816.000 / 1.200.000 token</p>
                        </div>

                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            <div className="rounded-[12px] bg-[#f7f6f9] p-3.5">
                                <p className="text-[8.5px] text-muted-foreground">Kecepatan Request (RPM)</p>
                                <p className="mt-0.5 text-[16px] font-semibold leading-none">1.420</p>
                                <p className="mt-1 text-[8.5px] text-muted-foreground">Maks 3.000 req/mnt</p>
                            </div>
                            <div className="rounded-[12px] bg-[#f7f6f9] p-3.5">
                                <p className="text-[8.5px] text-muted-foreground">Siklus Penagihan</p>
                                <p className="mt-0.5 text-[14px] font-semibold leading-none">01 Feb 2026</p>
                                <p className="mt-1 text-[8.5px] text-muted-foreground">Reset kuota otomatis</p>
                            </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[9px]">
                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                                <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                                Cluster Gateway ID-JKT-01 Prima
                            </span>
                            <button type="button" className="font-medium text-[#4b4b56]">
                                Naikkan Limit
                            </button>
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
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-[9px] text-muted-foreground">Total 1.297.769 Req</span>
                        </div>

                        <div className="mt-4 space-y-3">
                            {endpoints.map((endpoint) => (
                                <div key={endpoint.path}>
                                    <div className="flex items-center justify-between text-[9.5px]">
                                        <span className="font-mono">
                                            <span className="text-muted-foreground">{endpoint.method}</span> {endpoint.path}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {endpoint.calls.toLocaleString('id-ID')} req ({endpoint.percent}%)
                                        </span>
                                    </div>
                                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#f0eef4]">
                                        <div className="h-full rounded-full bg-[#14141a] dark:bg-white" style={{ width: `${endpoint.percent}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[9px] text-muted-foreground">
                            <span>Rata-rata latensi agregat: 118 ms</span>
                            <button type="button" onClick={() => toast.success('Laporan CSV disiapkan.')} className="font-medium text-[#5b3fc9]">
                                Unduh laporan CSV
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
                                onClick={() => void copy(`curl ${baseUrl}/chat/completions`)}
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
{`curl ${baseUrl}/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer sk-lar-prod-••••••" \\
  -d '{
    "model": "assistant-v2.6",
    "messages": [{"role": "user", "content": "Halo"}]
  }'`}
                            </pre>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[9px] text-muted-foreground">
                            <span>Tersedia SDK: Node.js, Python, Golang</span>
                            <button type="button" className="font-medium text-[#5b3fc9]">
                                Buka Referensi API →
                            </button>
                        </div>
                    </div>
                </div>

                <div className="rounded-[16px] border border-border bg-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                            <h2 className="text-[16px] font-semibold tracking-[-0.02em]">Log Permintaan Inferensi</h2>
                            <p className="mt-0.5 text-[10px] text-muted-foreground">5 log request terkini secara real-time</p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-[9.5px] text-[#2f9e63]">
                            <span className="size-1.5 rounded-full bg-[#4cb47e]" />
                            Streaming WebSocket Aktif
                        </span>
                    </div>

                    <table className="mt-4 w-full">
                        <thead>
                            <tr className="bg-[#f7f6f9] text-left text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                                <th className="px-3 py-2.5">Timestamp</th>
                                <th className="px-3 py-2.5">Endpoint Inferensi</th>
                                <th className="px-3 py-2.5">Status Response</th>
                                <th className="px-3 py-2.5 text-right">Latency</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map((log) => (
                                <tr key={log.time} className="border-b border-border/60 text-[10px]">
                                    <td className="px-3 py-3 text-muted-foreground">{log.time}</td>
                                    <td className="px-3 py-3 font-mono text-[9.5px]">{log.endpoint}</td>
                                    <td className="px-3 py-3">
                                        <span className={`rounded px-2 py-0.5 text-[8.5px] font-medium ${log.tone}`}>{log.status}</span>
                                    </td>
                                    <td className="px-3 py-3 text-right text-muted-foreground">{log.latency}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[9px] text-muted-foreground">
                        <span>Menampilkan 5 inferensi terumumtakhir dari 24.810 rekaman log harian.</span>
                        <button type="button" className="font-medium text-[#5b3fc9]">
                            Buka antarmuka Log Explorer lengkap →
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
