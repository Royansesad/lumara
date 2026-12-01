import { Head } from '@inertiajs/react';
import { Accessibility, Check, CircleSlash, Code2, Command, Contrast, Layers, Loader2, Monitor, Moon, Palette, Sparkles, Sun, Zap } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { type Appearance, useAppearance } from '@/hooks/use-appearance';
import { api } from '@/lib/api';
import {
    ACCENT_OPTIONS,
    applyVisualPreferences,
    type Accent,
    type Density,
    type EditorFont,
    type VisualPreferences,
} from '@/lib/preferences';
import { cn } from '@/lib/utils';

type Preferences = {
    theme: string;
    accent: string;
    answer_style: string;
    temperature: number;
    show_usage: boolean;
    include_references: boolean;
    format_output: boolean;
    high_contrast: boolean;
    quick_launcher: boolean;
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

const answerStyles = [
    {
        value: 'ringkas',
        label: 'Ringkas & Langsung',
        description: 'To the point, hemat token, cocok untuk eksekusi cepat.',
        icon: Zap,
    },
    {
        value: 'eksploratif',
        label: 'Eksploratif & Rinci',
        description: 'Langkah per langkah, kontekstual, dengan penalaran analitis.',
        icon: Layers,
    },
    {
        value: 'kode',
        label: 'Kode & Teknis Saja',
        description: 'Blok kode serta rapi tanpa penjelasan basa-basi berlebih.',
        icon: Code2,
    },
];

export default function PreferencesSettings({ preferences }: { preferences: Preferences }) {
    const { updateAppearance } = useAppearance();
    const [values, setValues] = useState<Preferences>({
        theme: preferences.theme ?? 'system',
        accent: preferences.accent ?? 'violet',
        answer_style: preferences.answer_style ?? 'ringkas',
        temperature: Number(preferences.temperature ?? 0.7),
        show_usage: Boolean(preferences.show_usage),
        include_references: Boolean(preferences.include_references),
        format_output: Boolean(preferences.format_output),
        high_contrast: Boolean(preferences.high_contrast),
        quick_launcher: Boolean(preferences.quick_launcher),
        language: preferences.language ?? 'id',
        density: preferences.density ?? 'comfortable',
        editor_font: preferences.editor_font ?? 'geist',
        reduce_motion: Boolean(preferences.reduce_motion),
        default_mode: preferences.default_mode ?? 'menulis',
    });
    const [saving, setSaving] = useState(false);
    const [savedAt, setSavedAt] = useState<string | null>(null);

    const visualOf = (next: Preferences): VisualPreferences => ({
        accent: next.accent as Accent,
        density: next.density as Density,
        editor_font: next.editor_font as EditorFont,
        reduce_motion: next.reduce_motion,
        high_contrast: next.high_contrast,
        quick_launcher: next.quick_launcher,
    });

    const persist = async (patch: Partial<Preferences>, apply?: (next: Preferences) => void) => {
        const next = { ...values, ...patch };
        setValues(next);
        apply?.(next);
        setSaving(true);

        try {
            await api.patch('/settings/preferensi', patch);
            setSavedAt(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal menyimpan preferensi.');
        } finally {
            setSaving(false);
        }
    };

    const chooseTheme = (theme: string) => {
        updateAppearance(theme as Appearance);
        void persist({ theme });
    };

    const chooseAccent = (accent: string) => void persist({ accent }, (next) => applyVisualPreferences(visualOf(next)));

    const chooseDensity = (density: string) => void persist({ density }, (next) => applyVisualPreferences(visualOf(next)));

    const chooseEditorFont = (editor_font: string) => void persist({ editor_font }, (next) => applyVisualPreferences(visualOf(next)));

    const toggleVisual = (patch: Partial<Preferences>) => void persist(patch, (next) => applyVisualPreferences(visualOf(next)));

    const setTemperature = (temperature: number) => setValues((current) => ({ ...current, temperature }));

    const commitTemperature = (temperature: number) => {
        setTemperature(temperature);
        void persist({ temperature });
    };

    return (
        <>
            <Head title="Preferensi & Tampilan" />

            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-[30px] font-semibold tracking-[-0.03em]">Preferensi & Tampilan</h1>
                    <p className="mt-1 text-[12px] text-muted-foreground">Setiap perubahan langsung diterapkan dan disimpan otomatis.</p>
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
                        const active = values.theme === theme.value;

                        return (
                            <button
                                key={theme.value}
                                type="button"
                                onClick={() => chooseTheme(theme.value)}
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
                        {ACCENT_OPTIONS.map((accent) => {
                            const active = values.accent === accent.value;

                            return (
                                <button
                                    key={accent.value}
                                    type="button"
                                    onClick={() => chooseAccent(accent.value)}
                                    aria-label={`Warna aksen ${accent.label}`}
                                    aria-pressed={active}
                                    title={accent.label}
                                    className={cn(
                                        'grid size-6 place-items-center rounded-full transition',
                                        active ? 'ring-2 ring-offset-2 ring-offset-card' : 'hover:scale-105',
                                    )}
                                    style={{ backgroundColor: accent.swatch, boxShadow: active ? `0 0 0 2px ${accent.swatch}55` : undefined }}
                                >
                                    {active && <Check className="size-3 text-white" />}
                                </button>
                            );
                        })}
                    </div>
                    <p className="ml-auto text-[10.5px] font-medium">Ubah Kepadatan</p>
                    <div className="mt-1 flex max-w-xs items-center gap-0.5 rounded-lg bg-secondary/70 p-0.5">
                        {[
                            { value: 'comfortable', label: 'Nyaman' },
                            { value: 'compact', label: 'Padat' },
                        ].map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => chooseDensity(option.value)}
                                className={cn('flex-1 rounded-md px-2 py-1.5 text-[10.5px] transition', values.density === option.value ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground')}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                    {/* <span className="ml-auto text-[9.5px] text-muted-foreground">Aksen langsung berlaku di seluruh antarmuka.</span> */}
                </div>
            </section>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <p className="text-[13px] font-semibold">Bahasa & Regional</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="text-[10.5px] text-muted-foreground">
                        Bahasa antarmuka
                        <select
                            value={values.language}
                            onChange={(event) => void persist({ language: event.target.value })}
                            className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2 text-[11.5px] text-foreground"
                        >
                            <option value="id">Bahasa Indonesia</option>
                            <option value="en">English</option>
                        </select>
                    </label>
                    <label className="text-[10.5px] text-muted-foreground">
                        Font editor
                        <select
                            value={values.editor_font}
                            onChange={(event) => chooseEditorFont(event.target.value)}
                            className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2 text-[11.5px] text-foreground"
                        >
                            <option value="geist">Geist Sans</option>
                            <option value="mono">Monospace</option>
                            <option value="serif">Serif klasik</option>
                        </select>
                    </label>
                    <label className="text-[10.5px] text-muted-foreground">
                        Mode default
                        <select
                            value={values.default_mode}
                            onChange={(event) => void persist({ default_mode: event.target.value })}
                            className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-2 text-[11.5px] text-foreground"
                        >
                            <option value="menulis">Menulis</option>
                            <option value="pemrograman">Pemrograman</option>
                            <option value="edukasi">Edukasi</option>
                            <option value="gambar">Kreasi gambar</option>
                        </select>
                    </label>
                </div>
            </section>
{/* 
            <section className="rounded-[16px] border border-border bg-card p-5">
                <p className="text-[13px] font-semibold">Tampilan & Kepadatan</p>

                <div className="mt-3">
                    <p className="text-[10.5px] text-muted-foreground">Kepadatan antarmuka</p>
                    <div className="mt-1 flex max-w-xs items-center gap-0.5 rounded-lg bg-secondary/70 p-0.5">
                        {[
                            { value: 'comfortable', label: 'Nyaman' },
                            { value: 'compact', label: 'Padat' },
                        ].map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                onClick={() => chooseDensity(option.value)}
                                className={cn('flex-1 rounded-md px-2 py-1.5 text-[10.5px] transition', values.density === option.value ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground')}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>
            </section> */}

            
            <section className="rounded-[16px] border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-violet-soft">
                            <Sparkles className="size-3.5 text-accent-foreground" />
                        </span>
                        <div>
                            <p className="text-[13px] font-semibold">Gaya Penalaran &amp; Format AI</p>
                            <p className="mt-0.5 text-[10.5px] text-muted-foreground">Tentukan keleluasaan, kedalaman penalaran, dan struktur output model Lumara.</p>
                        </div>
                    </div>
                    <span className="rounded-full bg-violet-soft px-2.5 py-1 text-[9.5px] font-medium text-accent-foreground">LLM v4.2 Turbo</span>
                </div>

                <p className="mt-4 text-[10.5px] font-semibold">Gaya Jawaban Utama</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {answerStyles.map((style) => {
                        const active = values.answer_style === style.value;
                        const Icon = style.icon;

                        return (
                            <button
                                key={style.value}
                                type="button"
                                onClick={() => void persist({ answer_style: style.value })}
                                aria-pressed={active}
                                className={cn(
                                    'relative rounded-xl border p-3 text-left transition',
                                    active ? 'border-violet/60 bg-violet-soft/60 ring-1 ring-violet/20' : 'border-border bg-secondary/30 hover:border-foreground/20',
                                )}
                            >
                                <span className={cn('absolute right-2.5 top-2.5 size-2 rounded-full', active ? 'bg-violet' : 'border border-border bg-card')} />
                                <Icon className={cn('size-3.5', active ? 'text-accent-foreground' : 'text-muted-foreground')} />
                                <p className="mt-2 text-[11.5px] font-semibold">{style.label}</p>
                                <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">{style.description}</p>
                            </button>
                        );
                    })}
                </div>

                <div className="mt-3 rounded-xl border border-border bg-secondary/40 p-3">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <p className="text-[11.5px] font-semibold">
                                Tingkat Kreativitas Model <span className="font-normal text-muted-foreground">(Temperature)</span>
                            </p>
                            <p className="mt-0.5 text-[10px] text-muted-foreground">Menentukan variasi imajinatif vs presisi deterministik rumus.</p>
                        </div>
                        <span className="rounded-md border border-border bg-card px-2 py-0.5 text-[10.5px] font-semibold">{values.temperature.toFixed(1)}</span>
                    </div>
                    <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.1}
                        value={values.temperature}
                        onChange={(event) => setTemperature(Number(event.target.value))}
                        onPointerUp={(event) => commitTemperature(Number(event.currentTarget.value))}
                        onKeyUp={(event) => commitTemperature(Number(event.currentTarget.value))}
                        aria-label="Tingkat kreativitas model"
                        className="mt-3 w-full cursor-pointer accent-violet"
                    />
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[9px] text-muted-foreground">
                        <span>0.0 (Presisi &amp; Deterministik)</span>
                        <button
                            type="button"
                            onClick={() => commitTemperature(0.7)}
                            className={cn(
                                'text-[9.5px] font-medium transition',
                                values.temperature === 0.7 ? 'text-accent-foreground underline underline-offset-2' : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            Optimal Kreator (0.7)
                        </button>
                        <span>1.0 (Eksploratif Bebas)</span>
                    </div>
                </div>

                <div className="mt-3">
                    <SettingRow
                        title="Tampilkan rincian konsumsi token & latensi respons"
                        description="Tampilkan metrik waktu eksekusi, jumlah token, dan model di bawah setiap jawaban."
                        checked={values.show_usage}
                        onToggle={() => toggleVisual({ show_usage: !values.show_usage })}
                    />
                    <SettingRow
                        title="Sertakan referensi sumber data dan tingkat keyakinan (Confidence Score)"
                        description="Meminta model menandai rujukan dokumen pendukung dan perkiraan keyakinan jawaban."
                        checked={values.include_references}
                        onToggle={() => toggleVisual({ include_references: !values.include_references })}
                    />
                    <SettingRow
                        title="Format output otomatis Markdown & MathJax LaTeX"
                        description="Otomatisasi render tabel visual, rumus kalkulus ilmiah, dan penyorotan blok kode."
                        checked={values.format_output}
                        onToggle={() => toggleVisual({ format_output: !values.format_output })}
                    />
                </div>
            </section>

            <section className="rounded-[16px] border border-border bg-card p-5">
                <div className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-violet-soft">
                        <Accessibility className="size-3.5 text-accent-foreground" />
                    </span>
                    <div>
                        <p className="text-[13px] font-semibold">Aksesibilitas &amp; Navigasi Cepat</p>
                        <p className="mt-0.5 text-[10.5px] text-muted-foreground">Kemudahan keterbacaan, ergonomis visual, dan pintasan papan ketik.</p>
                    </div>
                </div>

                <div className="mt-3">
                    <SettingRow
                        icon={Contrast}
                        title="Mode Kontras Tinggi"
                        description="Pertegas rasio kontras teks dan garis untuk keterbacaan ekstra."
                        checked={values.high_contrast}
                        onToggle={() => toggleVisual({ high_contrast: !values.high_contrast })}
                    />
                    <SettingRow
                        icon={CircleSlash}
                        title="Kurangi Animasi (Prefers-Reduced-Motion)"
                        description="Menonaktifkan efek transisi melayang dan pengecilan kanvas dinamis."
                        checked={values.reduce_motion}
                        onToggle={() => toggleVisual({ reduce_motion: !values.reduce_motion })}
                    />
                    <SettingRow
                        icon={Command}
                        title="Shortcut Keyboard Cepat (Quick Command Launcher)"
                        badge="⌘K / Ctrl+K"
                        description="Buka pencarian global dan aksi prompt instan dengan kombinasi keyboard."
                        checked={values.quick_launcher}
                        onToggle={() => toggleVisual({ quick_launcher: !values.quick_launcher })}
                    />
                </div>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-border bg-card px-4 py-3">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                    {saving ? (
                        <>
                            <Loader2 className="size-3 animate-spin" /> Menyimpan perubahan...
                        </>
                    ) : (
                        <>
                            <Check className="size-3 text-emerald-600" />
                            {savedAt ? `Tersimpan otomatis · ${savedAt}` : 'Semua perubahan tersimpan otomatis.'}
                        </>
                    )}
                </span>
                <span className="text-[9.5px] text-muted-foreground">Tidak perlu menekan tombol simpan.</span>
            </div>
        </>
    );
}

function SettingRow({
    icon: Icon,
    title,
    description,
    badge,
    checked,
    onToggle,
}: {
    icon?: typeof Contrast;
    title: string;
    description: string;
    badge?: string;
    checked: boolean;
    onToggle: () => void;
}) {
    return (
        <div className="flex items-start justify-between gap-4 border-t border-border py-3">
            <div className="flex items-start gap-2.5">
                {Icon && (
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-secondary text-foreground/70">
                        <Icon className="size-3.5" />
                    </span>
                )}
                <div>
                    <p className="text-[11.5px] font-semibold">
                        {title}
                        {badge && <span className="ml-1.5 rounded border border-border px-1 py-0.5 text-[9px] font-normal text-muted-foreground">{badge}</span>}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">{description}</p>
                </div>
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={title}
                onClick={onToggle}
                className={cn('relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition', checked ? 'bg-violet' : 'bg-border')}
            >
                <span className={cn('absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-all', checked ? 'left-[18px]' : 'left-0.5')} />
            </button>
        </div>
    );
}
