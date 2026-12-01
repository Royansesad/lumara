export type Accent = 'violet' | 'emerald' | 'amber' | 'sky' | 'rose';
export type Density = 'comfortable' | 'compact';
export type EditorFont = 'geist' | 'mono' | 'serif';

export type VisualPreferences = {
    accent: Accent;
    density: Density;
    editor_font: EditorFont;
    reduce_motion: boolean;
    high_contrast: boolean;
    quick_launcher: boolean;
};

export const ACCENT_OPTIONS: { value: Accent; label: string; swatch: string }[] = [
    { value: 'violet', label: 'Violet', swatch: '#7c5cff' },
    { value: 'emerald', label: 'Emerald', swatch: '#10b981' },
    { value: 'amber', label: 'Amber', swatch: '#f59e0b' },
    { value: 'sky', label: 'Sky', swatch: '#3b82f6' },
    { value: 'rose', label: 'Rose', swatch: '#ec4899' },
];

const STORAGE_KEY = 'lumara:visual-preferences';
const ACCENTS = new Set<string>(ACCENT_OPTIONS.map((option) => option.value));
const DENSITIES = new Set<string>(['comfortable', 'compact']);
const EDITOR_FONTS = new Set<string>(['geist', 'mono', 'serif']);

const meta = (name: string): string => {
    if (typeof document === 'undefined') {
        return '';
    }

    return document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content ?? '';
};

const isAccent = (value: string): value is Accent => ACCENTS.has(value);
const isDensity = (value: string): value is Density => DENSITIES.has(value);
const isEditorFont = (value: string): value is EditorFont => EDITOR_FONTS.has(value);

/**
 * Nilai tersimpan menang; kalau belum ada, pakai meta dari server
 * (`user_preferences`) agar tema tidak berkedip ke default.
 */
export function readVisualPreferences(): VisualPreferences {
    const serverAccent = meta('accent');
    const serverDensity = meta('density');
    const serverFont = meta('editor-font');

    const fallback: VisualPreferences = {
        accent: isAccent(serverAccent) ? serverAccent : 'violet',
        density: isDensity(serverDensity) ? serverDensity : 'comfortable',
        editor_font: isEditorFont(serverFont) ? serverFont : 'geist',
        reduce_motion: meta('reduce-motion') === 'true',
        high_contrast: meta('high-contrast') === 'true',
        quick_launcher: meta('quick-launcher') !== 'false',
    };

    if (typeof window === 'undefined') {
        return fallback;
    }

    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);

        if (raw === null) {
            return fallback;
        }

        const stored = JSON.parse(raw) as Partial<VisualPreferences>;

        return {
            accent: typeof stored.accent === 'string' && isAccent(stored.accent) ? stored.accent : fallback.accent,
            density: typeof stored.density === 'string' && isDensity(stored.density) ? stored.density : fallback.density,
            editor_font: typeof stored.editor_font === 'string' && isEditorFont(stored.editor_font) ? stored.editor_font : fallback.editor_font,
            reduce_motion: typeof stored.reduce_motion === 'boolean' ? stored.reduce_motion : fallback.reduce_motion,
            high_contrast: typeof stored.high_contrast === 'boolean' ? stored.high_contrast : fallback.high_contrast,
            quick_launcher: typeof stored.quick_launcher === 'boolean' ? stored.quick_launcher : fallback.quick_launcher,
        };
    } catch {
        return fallback;
    }
}

export function applyVisualPreferences(preferences: VisualPreferences): void {
    if (typeof document === 'undefined') {
        return;
    }

    const root = document.documentElement;
    root.dataset.accent = preferences.accent;
    root.dataset.density = preferences.density;
    root.dataset.editorFont = preferences.editor_font;
    root.dataset.reduceMotion = preferences.reduce_motion ? 'true' : 'false';
    root.dataset.contrast = preferences.high_contrast ? 'high' : 'normal';
    root.dataset.quickLauncher = preferences.quick_launcher ? 'true' : 'false';

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
}

export function initializeVisualPreferences(): void {
    applyVisualPreferences(readVisualPreferences());
}
