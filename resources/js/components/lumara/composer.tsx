import { Link } from '@inertiajs/react';
import { ArrowUp, BookOpen, ChevronDown, Mic, Sparkles, Wand2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { AttachmentChips, AttachmentPicker } from '@/components/lumara/attachment-picker';
import { type Attachment, buildPrompt } from '@/lib/attachments';
import { cn } from '@/lib/utils';
import type { ModelOption } from '@/types/lumara';

type PromptItem = { id: number; title: string; body: string; mode: string };

export function Composer({
    placeholder = "Contoh: 'Jelaskan komputasi kuantum dengan bahasa sederhana'",
    busy = false,
    autoFocus = false,
    prompts = [],
    modelLabel = 'Assistant v2.6',
    models = [],
    defaultModel = '',
    onSubmit,
    className,
}: {
    placeholder?: string;
    busy?: boolean;
    autoFocus?: boolean;
    prompts?: PromptItem[];
    modelLabel?: string;
    models?: ModelOption[];
    defaultModel?: string;
    onSubmit: (prompt: string, mode?: string, model?: string) => void;
    className?: string;
}) {
    const [value, setValue] = useState('');
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [attachments, setAttachments] = useState<Attachment[]>([]);
    const [model, setModel] = useState(defaultModel);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const chatModels = models.filter((item) => item.kind === 'chat');
    const selectedModelLabel = chatModels.find((item) => item.id === model)?.label ?? model;

    const submit = (text?: string, mode?: string) => {
        const prompt = buildPrompt((text ?? value).trim(), attachments);

        if (prompt === '' || busy) {
            return;
        }

        onSubmit(prompt, mode, model || undefined);
        setValue('');
        setAttachments([]);
        setLibraryOpen(false);
    };

    return (
        <div className={cn('surface relative rounded-[22px] p-4 shadow-[0_24px_70px_-52px_rgba(17,17,19,0.45)]', className)}>
            <div className="flex items-center justify-between gap-3 px-1">
                <Link
                    href="/settings/langganan"
                    className="inline-flex items-center gap-1.5 rounded-full bg-violet-soft px-2.5 py-1 text-[11px] font-medium text-accent-foreground transition hover:bg-violet-soft/70"
                >
                    <Sparkles className="size-3" />
                    Buka lebih banyak dengan Paket Pro
                </Link>
                <span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:inline-flex">
                    <span className="size-1.5 rounded-full bg-muted-foreground/50" />
                    Didukung {modelLabel}
                </span>
            </div>

            <div className="mt-3 px-1">
                <AttachmentChips attachments={attachments} onRemove={(name) => setAttachments((current) => current.filter((item) => item.name !== name))} />
            </div>

            <div className="mt-1 flex items-start gap-3 px-1">
                <div className="mt-1">
                    <AttachmentPicker
                        attachments={attachments}
                        onChange={setAttachments}
                        buttonClassName="size-9 shrink-0"
                        iconClassName="size-4"
                    />
                </div>
                <textarea
                    ref={textareaRef}
                    value={value}
                    autoFocus={autoFocus}
                    rows={2}
                    placeholder={placeholder}
                    onChange={(event) => {
                        setValue(event.target.value);
                        event.target.style.height = 'auto';
                        event.target.style.height = `${Math.min(200, event.target.scrollHeight)}px`;
                    }}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            submit();
                        }
                    }}
                    className="max-h-[200px] min-h-[56px] w-full resize-none bg-transparent py-1 text-[15px] leading-7 outline-none placeholder:text-muted-foreground/60"
                />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2 px-1">
                <button
                    type="button"
                    onClick={() => setLibraryOpen((current) => !current)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[11.5px] font-medium text-white transition hover:bg-ink/90 dark:bg-white dark:text-ink"
                >
                    <BookOpen className="size-3.5" />
                    Pustaka Prompt
                </button>
                <button
                    type="button"
                    onClick={() => {
                        const pick = prompts[Math.floor(Math.random() * Math.max(1, prompts.length))];
                        setValue(pick?.body ?? 'Beri saya tiga ide kreatif untuk konten minggu ini.');
                        textareaRef.current?.focus();
                    }}
                    className="rounded-full bg-secondary px-3.5 py-2 text-[11.5px] text-foreground/70 transition hover:text-foreground"
                >
                    Acak
                </button>
                <button
                    type="button"
                    onClick={() => setValue((current) => (current.trim() === '' ? 'Buat visual sinematik ' : `${current} — gaya sinematik, pencahayaan lembut, komposisi dramatis`))}
                    className="rounded-full bg-secondary px-3.5 py-2 text-[11.5px] text-foreground/70 transition hover:text-foreground"
                >
                    Sinematik
                </button>

                <label className="relative inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-2 text-[11.5px] font-medium">
                    <Sparkles className="size-3 shrink-0 text-violet" />
                    <span className="max-w-[150px] truncate">{selectedModelLabel || 'Pilih model'}</span>
                    <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
                    <select
                        value={model}
                        onChange={(event) => setModel(event.target.value)}
                        className="absolute inset-0 cursor-pointer opacity-0"
                        aria-label="Pilih model"
                    >
                        {chatModels.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.label}
                            </option>
                        ))}
                        {chatModels.length === 0 && model !== '' && <option value={model}>{model}</option>}
                    </select>
                </label>

                <div className="ml-auto flex items-center gap-2">
                    <button
                        type="button"
                        className="grid size-9 place-items-center rounded-full bg-secondary text-foreground/60 transition hover:text-foreground"
                        aria-label="Input suara"
                    >
                        <Mic className="size-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => submit()}
                        disabled={busy || value.trim() === ''}
                        className="grid size-10 place-items-center rounded-full bg-ink text-white transition hover:bg-ink/90 disabled:opacity-40 dark:bg-white dark:text-ink"
                        aria-label="Kirim"
                    >
                        {busy ? (
                            <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        ) : (
                            <ArrowUp className="size-4" />
                        )}
                    </button>
                </div>
            </div>

            {libraryOpen && (
                <div className="absolute inset-x-4 bottom-[74px] z-20 rounded-2xl border border-border bg-card p-2 shadow-xl">
                    <p className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        <Wand2 className="size-3" />
                        Template populer
                    </p>
                    <div className="max-h-56 overflow-y-auto">
                        {prompts.length === 0 && <p className="px-2 py-3 text-[11.5px] text-muted-foreground">Belum ada template.</p>}
                        {prompts.map((prompt) => (
                            <button
                                key={prompt.id}
                                type="button"
                                onClick={() => submit(prompt.body, prompt.mode)}
                                className="block w-full rounded-xl px-2 py-2 text-left transition hover:bg-secondary"
                            >
                                <span className="block text-[12px] font-medium">{prompt.title}</span>
                                <span className="block truncate text-[11px] text-muted-foreground">{prompt.body}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
