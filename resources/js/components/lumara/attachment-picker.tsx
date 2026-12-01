import { Paperclip, Plus, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { type Attachment, formatSize, isSupportedFile, readAttachment } from '@/lib/attachments';
import { cn } from '@/lib/utils';

type PickerProps = {
    attachments: Attachment[];
    onChange: (attachments: Attachment[]) => void;
    buttonClassName?: string;
    iconClassName?: string;
};

export function AttachmentPicker({ attachments, onChange, buttonClassName, iconClassName = 'size-3.5' }: PickerProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [reading, setReading] = useState(false);

    const handleFiles = async (files: FileList | null) => {
        if (!files || files.length === 0) {
            return;
        }

        setReading(true);

        try {
            const accepted: Attachment[] = [];

            for (const file of Array.from(files)) {
                if (!isSupportedFile(file)) {
                    toast.error(`${file.name} bukan berkas teks atau kode yang didukung.`);
                    continue;
                }

                accepted.push(await readAttachment(file));
            }

            if (accepted.length > 0) {
                const known = new Set(attachments.map((attachment) => `${attachment.name}:${attachment.size}`));
                const fresh = accepted.filter((attachment) => !known.has(`${attachment.name}:${attachment.size}`));

                onChange([...attachments, ...fresh]);
            }
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Berkas gagal dibaca. Coba berkas lain.');
        } finally {
            setReading(false);

            if (inputRef.current) {
                inputRef.current.value = '';
            }
        }
    };

    return (
        <>
            <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className={cn(
                    'grid place-items-center rounded-full bg-secondary text-foreground/60 transition hover:text-foreground',
                    buttonClassName,
                )}
                aria-label="Lampirkan berkas"
                title="Lampirkan berkas teks atau kode"
            >
                {reading ? <span className="size-3.5 animate-spin rounded-full border-2 border-foreground/30 border-t-foreground/80" /> : <Plus className={iconClassName} />}
            </button>
            <input
                ref={inputRef}
                type="file"
                multiple
                hidden
                accept=".txt,.md,.mdx,.csv,.tsv,.json,.xml,.yaml,.yml,.html,.htm,.css,.scss,.js,.mjs,.cjs,.jsx,.ts,.tsx,.php,.py,.rb,.go,.rs,.java,.kt,.swift,.c,.h,.cpp,.hpp,.cs,.sql,.sh,.bash,.zsh,.env,.ini,.toml,.log,.vue,.svelte,.astro,.twig,.docx,.pdf,text/*,application/json"
                onChange={(event) => void handleFiles(event.target.files)}
            />
        </>
    );
}

export function AttachmentChips({ attachments, onRemove }: { attachments: Attachment[]; onRemove: (name: string) => void }) {
    if (attachments.length === 0) {
        return null;
    }

    return (
        <div className="mb-2 flex flex-wrap gap-1.5 px-1">
            {attachments.map((attachment) => (
                <span
                    key={`${attachment.name}:${attachment.size}`}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-2 py-1 text-[10px] text-foreground/75"
                >
                    <Paperclip className="size-3 shrink-0 text-muted-foreground" />
                    <span className="truncate">{attachment.name}</span>
                    <span className="shrink-0 text-muted-foreground">
                        {formatSize(attachment.size)}
                        {attachment.truncated ? ' · dipotong' : ''}
                    </span>
                    <button
                        type="button"
                        onClick={() => onRemove(attachment.name)}
                        className="grid size-3.5 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/10 hover:text-foreground"
                        aria-label={`Hapus lampiran ${attachment.name}`}
                    >
                        <X className="size-2.5" />
                    </button>
                </span>
            ))}
        </div>
    );
}
