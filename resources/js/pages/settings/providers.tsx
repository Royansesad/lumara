import { Head } from '@inertiajs/react';
import { CheckCircle2, KeyRound, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { SectionCard } from '@/components/lumara/section-card';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ProviderRecord } from '@/types/lumara';

type Preset = { value: string; label: string; base_url: string };

export default function ProviderSettings({
    providers,
    presets,
    platformReady,
}: {
    providers: ProviderRecord[];
    presets: Preset[];
    platformReady: boolean;
}) {
    const [items, setItems] = useState(providers);
    const [preset, setPreset] = useState(presets[0]?.value ?? 'openai');
    const [name, setName] = useState(presets[0]?.label ?? 'OpenAI');
    const [baseUrl, setBaseUrl] = useState(presets[0]?.base_url ?? 'https://api.openai.com/v1');
    const [apiKey, setApiKey] = useState('');
    const [isDefault, setIsDefault] = useState(items.length === 0);
    const [busy, setBusy] = useState(false);
    const [testing, setTesting] = useState<number | null>(null);
    const [tested, setTested] = useState<Record<number, number>>({});

    const choosePreset = (value: string) => {
        const found = presets.find((item) => item.value === value);
        setPreset(value);
        setName(found?.label ?? value);
        setBaseUrl(found?.base_url ?? '');
    };

    const save = async () => {
        if (name.trim() === '' || apiKey.trim() === '') {
            toast.error('Nama dan API key wajib diisi.');
            return;
        }

        if (preset === 'cloudflare' && baseUrl.includes('YOUR_ACCOUNT_ID')) {
            toast.error('Ganti YOUR_ACCOUNT_ID dengan Account ID Cloudflare.');
            return;
        }

        setBusy(true);

        try {
            const result = await api.post<{ provider: { id: number; name: string } }>('/settings/provider', {
                name,
                preset,
                base_url: baseUrl || null,
                api_key: apiKey,
                is_default: isDefault,
            });

            setItems((current) => [
                ...current.map((item) => ({ ...item, is_default: isDefault ? false : item.is_default })),
                {
                    id: result.provider.id,
                    name,
                    preset,
                    base_url: baseUrl,
                    masked_key: `••••${apiKey.slice(-4)}`,
                    has_key: true,
                    is_default: isDefault,
                    enabled: true,
                    last_checked_at: null,
                    last_error: null,
                },
            ]);
            setApiKey('');
            toast.success('Provider ditambahkan. Key tersimpan terenkripsi.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal menyimpan provider.');
        } finally {
            setBusy(false);
        }
    };

    const test = async (provider: ProviderRecord) => {
        setTesting(provider.id);

        try {
            const result = await api.post<{ count: number }>(`/settings/provider/${provider.id}/models`, {});
            setTested((current) => ({ ...current, [provider.id]: result.count }));
            toast.success(`Koneksi berhasil · ${result.count} model tersedia.`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Koneksi gagal.');
        } finally {
            setTesting(null);
        }
    };

    const makeDefault = async (provider: ProviderRecord) => {
        try {
            await api.patch(`/settings/provider/${provider.id}`, { is_default: true });
            setItems((current) => current.map((item) => ({ ...item, is_default: item.id === provider.id })));
            toast.success(`${provider.name} kini provider default.`);
        } catch {
            toast.error('Gagal menjadikan default.');
        }
    };

    const remove = async (provider: ProviderRecord) => {
        if (!window.confirm(`Hapus provider ${provider.name}?`)) {
            return;
        }

        try {
            await api.del(`/settings/provider/${provider.id}`);
            setItems((current) => current.filter((item) => item.id !== provider.id));
            toast.success('Provider dihapus.');
        } catch {
            toast.error('Gagal menghapus provider.');
        }
    };

    return (
        <>
            <Head title="Provider AI" />
            <SectionCard title="Provider AI" description="Gunakan kunci API Anda sendiri. Key disimpan terenkripsi dan tidak pernah ditampilkan kembali.">
                <div className="space-y-3">
                    {items.length === 0 && (
                        <p className="rounded-xl bg-secondary/60 px-3 py-3 text-[11.5px] text-muted-foreground">
                            Belum ada provider terhubung. Anda tetap bisa memakai kunci platform bila sudah diatur di `.env`.
                        </p>
                    )}

                    {items.map((provider) => (
                        <div key={provider.id} className="rounded-2xl border border-border/70 p-3.5">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <p className="flex items-center gap-2 text-[13px] font-medium">
                                        {provider.name}
                                        {provider.is_default && <span className="pill bg-violet-soft text-accent-foreground">Default</span>}
                                    </p>
                                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                        <KeyRound className="size-3" />
                                        {provider.masked_key} · {provider.base_url}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <button type="button" onClick={() => void test(provider)} disabled={testing === provider.id} className="inline-flex items-center gap-1 rounded-full border border-border/70 px-2.5 py-1 text-[11px]">
                                        <RefreshCw className={cn('size-3', testing === provider.id && 'animate-spin')} />
                                        Tes
                                    </button>
                                    {!provider.is_default && (
                                        <button type="button" onClick={() => void makeDefault(provider)} className="rounded-full border border-border/70 px-2.5 py-1 text-[11px]">Jadikan default</button>
                                    )}
                                    <button type="button" onClick={() => void remove(provider)} className="grid size-7 place-items-center rounded-full border border-border/70 text-muted-foreground hover:text-destructive" aria-label="Hapus">
                                        <Trash2 className="size-3" />
                                    </button>
                                </div>
                            </div>

                            {tested[provider.id] !== undefined && (
                                <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-emerald-600">
                                    <CheckCircle2 className="size-3" />
                                    {tested[provider.id]} model terdeteksi
                                </p>
                            )}

                            {provider.last_error && <p className="mt-2 rounded-lg bg-rose px-2 py-1.5 text-[11px] text-destructive">{provider.last_error}</p>}
                        </div>
                    ))}
                </div>
            </SectionCard>

            <SectionCard title="Tambah provider" description="OpenAI, Google Gemini, OpenRouter, Cloudflare Workers AI, Groq, DeepSeek, Mistral, xAI, Together AI, atau endpoint OpenAI-compatible sendiri.">
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-[11px] text-muted-foreground">
                        Preset
                        <select value={preset} onChange={(event) => choosePreset(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-border/70 bg-card px-3 text-[12px] text-foreground outline-none">
                            {presets.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                    </label>
                    <label className="text-[11px] text-muted-foreground">
                        Nama tampilan
                        <input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-border/70 bg-card px-3 text-[12px] outline-none" />
                    </label>
                    <label className="text-[11px] text-muted-foreground sm:col-span-2">
                        Base URL
                        <input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://api.openai.com/v1" className="mt-1 h-10 w-full rounded-xl border border-border/70 bg-card px-3 font-mono text-[12px] outline-none" />
                    </label>
                    {preset === 'gemini' && (
                        <p className="text-[10.5px] leading-5 text-muted-foreground sm:col-span-2">
                            Gunakan <code className="rounded bg-secondary px-1 py-0.5 font-mono">https://generativelanguage.googleapis.com/v1beta/openai</code> agar chat dan generator gambar Gemini aktif. Model gambar yang didukung: gemini-2.5-flash-image, gemini-3-pro-image-preview.
                        </p>
                    )}
                    {preset === 'cloudflare' && (
                        <p className="text-[10.5px] leading-5 text-muted-foreground sm:col-span-2">
                            Ganti <code className="rounded bg-secondary px-1 py-0.5 font-mono">YOUR_ACCOUNT_ID</code> dengan Account ID Cloudflare. Kunci API harus punya izin Workers AI.
                        </p>
                    )}
                    <label className="text-[11px] text-muted-foreground sm:col-span-2">
                        API key
                        <input value={apiKey} onChange={(event) => setApiKey(event.target.value)} type="password" placeholder={preset === 'gemini' ? 'AIza...' : preset === 'cloudflare' ? 'cf-token...' : 'sk-...'} className="mt-1 h-10 w-full rounded-xl border border-border/70 bg-card px-3 font-mono text-[12px] outline-none" />
                    </label>
                </div>

                <label className="mt-3 flex items-center gap-2 text-[11.5px] text-muted-foreground">
                    <input type="checkbox" checked={isDefault} onChange={(event) => setIsDefault(event.target.checked)} className="size-4 rounded border-border" />
                    Jadikan provider default
                </label>

                <button type="button" onClick={() => void save()} disabled={busy} className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[12.5px] font-medium text-white disabled:opacity-40 dark:bg-white dark:text-ink">
                    <Plus className="size-4" />
                    {busy ? 'Menyimpan...' : 'Simpan provider'}
                </button>

                <p className="mt-3 flex items-start gap-1.5 text-[11px] text-muted-foreground">
                    <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
                    {platformReady ? 'Kunci platform di .env terdeteksi dan bisa dipakai sebagai fallback.' : 'Belum ada kunci platform di .env — provider pribadi wajib diisi untuk memakai AI.'}
                </p>
            </SectionCard>
        </>
    );
}
