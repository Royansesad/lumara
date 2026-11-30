import { Head, useForm } from '@inertiajs/react';
import { Check, Monitor, Moon, Palette, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Preferences = {
    theme: string;
    language: string;
    density: string;
    editor_font: string;
    reduce_motion: boolean;
    default_mode: string;
};

const themes = [
    { value: 'light', label: 'Terang', icon: Sun },
    { value: 'dark', label: 'Gelap', icon: Moon },
    { value: 'system', label: 'Sistem', icon: Monitor },
];

const accents = [
    { value: 'violet', label: 'Violet', className: 'bg-violet' },
    { value: 'emerald', label: 'Emerald', className: 'bg-emerald-500' },
    { value: 'amber', label: 'Amber', className: 'bg-amber-500' },
    { value: 'sky', label: 'Sky', className: 'bg-sky-500' },
    { value: 'rose', label: 'Rose', className: 'bg-rose-400' },
];

export default function PreferencesSettings({ preferences }: { preferences: Preferences }) {
    const form = useForm<Preferences>({
        theme: preferences.theme ?? 'system',
        language: preferences.language ?? 'id',
        density: preferences.density ?? 'comfortable',
        editor_font: preferences.editor_font ?? 'geist',
        reduce_motion: Boolean(preferences.reduce_motion),
        default_mode: preferences.default_mode ?? 'menulis',
    });

    const save = () => {
        form.patch('/settings/preferensi', {
            preserveScroll: true,
            onSuccess: () => toast.success('Preferensi tersimpan.'),
        });
    };

    return (
        <>
            <Head title="Preferensi & Tampilan" />

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-[30px] font-semibold tracking-[-0.03em]">Preferensi & Tampilan</h1>
                    <p className="mt-1 text-[12px] text-muted-foreground">Sesuaikan tema, bahasa, dan kenyamanan antarmuka Lumara AI.</p>
                </div>
            </div>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <div className="flex items-start gap-3">
                    <span className="grid size-8 place-items-center rounded-xl bg-violet-soft"><Palette className="size-3.5 text-accent-foreground" /></span>
                    <div>
                        <p className="text-[13px] font-semibold">Tema Antarmuka</p>
                        <p className="text-[10.5px] text-muted-foreground">Pilih tampilan yang paling nyaman untuk mata Anda.</p>
                    </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {themes.map((theme) => {
                        const active = form.data.theme === theme.value;

                        return (
                            <button
                                key={theme.value}
                                type="button"
                                onClick={() => form.setData('theme', theme.value)}
                                className={cn('rounded-xl border p-2 text-left transition', active ? 'border-violet ring-2 ring-violet/20' : 'border-border hover:border-foreground/20')}
                            >
                                <div className={cn('h-20 rounded-lg p-2', theme.value === 'dark' ? 'bg-[#111114]' : theme.value === 'light' ? 'bg-secondary' : 'bg-gradient-to-r from-secondary to-[#111114]')}>
                                    <div className="h-1.5 w-8 rounded-full bg-violet/70" />
                                    <div className={cn('mt-1.5 h-1.5 w-14 rounded-full', theme.value === 'dark' ? 'bg-white/25' : 'bg-foreground/20')} />
                                    <div className={cn('mt-1 h-1.5 w-10 rounded-full', theme.value === 'dark' ? 'bg-white/15' : 'bg-foreground/10')} />
                                </div>
                                <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium">
                                    {active && <Check className="size-3 text-accent-foreground" />}
                                    {theme.label}
                                </p>
                            </button>
                        );
                    })}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    <p className="text-[10.5px] font-medium">Warna Aksen</p>
                    <div className="flex items-center gap-1.5">
                        {accents.map((accent) => (
                            <span key={accent.value} className={cn('size-5 rounded-full', accent.className, accent.value === 'violet' && 'ring-2 ring-violet/30 ring-offset-2 ring-offset-card')} title={accent.label} />
                        ))}
                    </div>
                    <span className="ml-auto text-[9.5px] text-muted-foreground">Aksen mengikuti token desain workspace.</span>
                </div>
            </section>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <p className="text-[13px] font-semibold">Bahasa & Regional</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="text-[10.5px] text-muted-foreground">
                        Bahasa antarmuka
                        <select value={form.data.language} onChange={(event) => form.setData('language', event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2 text-[11.5px] text-foreground">
                            <option value="id">Bahasa Indonesia</option>
                            <option value="en">English</option>
                        </select>
                    </label>
                    <label className="text-[10.5px] text-muted-foreground">
                        Font editor
                        <select value={form.data.editor_font} onChange={(event) => form.setData('editor_font', event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2 text-[11.5px] text-foreground">
                            <option value="geist">Geist Sans</option>
                            <option value="mono">Geist Mono</option>
                            <option value="serif">Serif klasik</option>
                        </select>
                    </label>
                    <label className="text-[10.5px] text-muted-foreground">
                        Mode default
                        <select value={form.data.default_mode} onChange={(event) => form.setData('default_mode', event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2 text-[11.5px] text-foreground">
                            <option value="menulis">Menulis</option>
                            <option value="pemrograman">Pemrograman</option>
                            <option value="edukasi">Edukasi</option>
                            <option value="gambar">Kreasi gambar</option>
                        </select>
                    </label>
                </div>
            </section>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <p className="text-[13px] font-semibold">Tampilan & Kepadatan</p>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                        <p className="text-[10.5px] text-muted-foreground">Kepadatan antarmuka</p>
                        <div className="mt-1 flex items-center gap-0.5 rounded-lg bg-secondary/70 p-0.5">
                            {[
                                { value: 'comfortable', label: 'Nyaman' },
                                { value: 'compact', label: 'Padat' },
                            ].map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => form.setData('density', option.value)}
                                    className={cn('flex-1 rounded-md px-2 py-1.5 text-[10.5px] transition', form.data.density === option.value ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground')}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg bg-secondary/50 p-3">
                        <span>
                            <span className="block text-[11px] font-medium">Kurangi animasi</span>
                            <span className="block text-[10px] text-muted-foreground">Matikan transisi agar antarmuka terasa lebih tenang.</span>
                        </span>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={form.data.reduce_motion}
                            onClick={() => form.setData('reduce_motion', !form.data.reduce_motion)}
                            className={cn('relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition', form.data.reduce_motion ? 'bg-violet' : 'bg-border')}
                        >
                            <span className={cn('absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-all', form.data.reduce_motion ? 'left-[18px]' : 'left-0.5')} />
                        </button>
                    </label>
                </div>
            </section>

            <div className="flex items-center justify-between rounded-[16px] border border-border bg-card px-4 py-3">
                <span className="text-[9.5px] text-muted-foreground">{form.recentlySuccessful ? 'Preferensi tersimpan.' : 'Perubahan belum disimpan.'}</span>
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => form.reset()} className="rounded-full border border-border px-3 py-1.5 text-[10.5px] font-medium">Batal</button>
                    <button type="button" onClick={save} disabled={form.processing} className="rounded-full bg-ink px-3.5 py-1.5 text-[10.5px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink">
                        Simpan Preferensi
                    </button>
                </div>
            </div>
        </>
    );
}
