import { Head } from '@inertiajs/react';
import { LifeBuoy, Plus, Send } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

type Attachment = { id: number; name: string; size: number; url: string };
type Reply = { id: number; body: string; user: string; created_at: string | null; attachments: Attachment[] };

type Ticket = {
    id: number;
    reference: string;
    category: string;
    subject: string;
    status: string;
    priority: string;
    created_at: string | null;
    replies: Reply[];
};

type Props = { tickets: Ticket[]; priorities: string[] };

const categories = ['Prioritas Tinggi', 'Infrastruktur', 'Finansial & Tagihan', 'Konsultasi Dedicated SLA'];

const statusTone: Record<string, string> = {
    terbuka: 'bg-[#fdf3dd] text-[#b07818]',
    diproses: 'bg-[#efe9fd] text-[#5b3fc9]',
    selesai: 'bg-[#e3f4ea] text-[#2f9e63]',
};

const statusLabel: Record<string, string> = {
    terbuka: 'Terbuka',
    diproses: 'Diproses',
    selesai: 'Selesai',
};

export default function Support({ tickets, priorities }: Props) {
    const [items, setItems] = useState(tickets);
    const [activeId, setActiveId] = useState<number | null>(tickets[0]?.id ?? null);
    const [category, setCategory] = useState(categories[0]);
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [priority, setPriority] = useState('normal');
    const [file, setFile] = useState<File | null>(null);
    const [replyBody, setReplyBody] = useState('');
    const [replyFile, setReplyFile] = useState<File | null>(null);
    const [busy, setBusy] = useState(false);

    const active = items.find((ticket) => ticket.id === activeId) ?? null;

    const createTicket = async () => {
        setBusy(true);

        try {
            const form = new FormData();
            form.append('category', category);
            form.append('subject', subject);
            form.append('body', body);
            form.append('priority', priority);

            if (file) {
                form.append('attachment', file);
            }

            const result = await api.postForm<{ ticket: Ticket }>('/bantuan', form);
            setItems((current) => [result.ticket, ...current]);
            setActiveId(result.ticket.id);
            setSubject('');
            setBody('');
            setFile(null);
            toast.success(`Tiket ${result.ticket.reference} dibuat.`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal membuat tiket.');
        } finally {
            setBusy(false);
        }
    };

    const sendReply = async () => {
        if (!active) {
            return;
        }

        setBusy(true);

        try {
            const form = new FormData();
            form.append('body', replyBody);

            if (replyFile) {
                form.append('attachment', replyFile);
            }

            const result = await api.postForm<{ reply: Reply }>(`/bantuan/${active.id}/balasan`, form);
            setItems((current) => current.map((ticket) => (ticket.id === active.id ? { ...ticket, replies: [...ticket.replies, result.reply] } : ticket)));
            setReplyBody('');
            setReplyFile(null);
            toast.success('Balasan terkirim.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal mengirim balasan.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Head title="Bantuan" />

            <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
                <div>
                    <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                        <LifeBuoy className="size-3.5" /> Pusat Bantuan
                    </p>
                    <h1 className="mt-1.5 text-[28px] font-semibold tracking-[-0.03em]">Tiket Dukungan</h1>
                    <p className="mt-1 text-[12px] text-muted-foreground">Buat tiket baru dan balas percakapan dengan tim platform.</p>
                </div>

                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Buat tiket baru</h2>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <label className="text-[10px] font-medium">
                                Kategori
                                <select
                                    value={category}
                                    onChange={(event) => setCategory(event.target.value)}
                                    className="mt-1 h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] font-normal outline-none"
                                >
                                    {categories.map((item) => (
                                        <option key={item} value={item}>
                                            {item}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="text-[10px] font-medium">
                                Prioritas
                                <select
                                    value={priority}
                                    onChange={(event) => setPriority(event.target.value)}
                                    className="mt-1 h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] font-normal capitalize outline-none"
                                >
                                    {priorities.map((item) => (
                                        <option key={item} value={item}>
                                            {item}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>
                        <label className="mt-3 block text-[10px] font-medium">
                            Subjek
                            <input
                                value={subject}
                                onChange={(event) => setSubject(event.target.value)}
                                placeholder="Ringkas masalah Anda"
                                className="mt-1 h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] font-normal outline-none"
                            />
                        </label>
                        <label className="mt-3 block text-[10px] font-medium">
                            Detail
                            <textarea
                                value={body}
                                onChange={(event) => setBody(event.target.value)}
                                rows={4}
                                placeholder="Ceritakan kronologi, endpoint, dan dampaknya"
                                className="mt-1 w-full rounded-[8px] border border-border bg-card px-3 py-2 text-[11px] font-normal outline-none"
                            />
                        </label>
                        <label className="mt-3 block text-[10px] font-medium">
                            Lampiran (opsional, maks 10 MB)
                            <input type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="mt-1 w-full text-[10px] font-normal" />
                        </label>
                        <button
                            type="button"
                            disabled={busy || subject.trim() === '' || body.trim().length < 10}
                            onClick={() => void createTicket()}
                            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[11px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                        >
                            <Plus className="size-3.5" /> Kirim tiket
                        </button>
                    </div>

                    <div>
                        <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Tiket saya</h2>
                        <div className="mt-3 divide-y divide-border/70 rounded-[12px] border border-border">
                            {items.map((ticket) => (
                                <button
                                    key={ticket.id}
                                    type="button"
                                    onClick={() => setActiveId(ticket.id)}
                                    className={cn('flex w-full flex-col gap-1 px-3.5 py-3 text-left hover:bg-secondary/30', active?.id === ticket.id && 'bg-secondary/40')}
                                >
                                    <span className="flex items-center gap-2 text-[8.5px] text-muted-foreground">
                                        <span className="font-mono">{ticket.reference}</span>
                                        <span>·</span>
                                        <span>{ticket.category}</span>
                                    </span>
                                    <span className="text-[11.5px] font-medium leading-tight">{ticket.subject}</span>
                                    <span className="flex items-center gap-2 text-[8.5px] text-muted-foreground">
                                        <span className={cn('rounded-full px-1.5 py-0.5', statusTone[ticket.status] ?? 'bg-secondary')}>
                                            {statusLabel[ticket.status] ?? ticket.status}
                                        </span>
                                        <span className="capitalize">{ticket.priority}</span>
                                        <span>· {ticket.replies.length} pesan</span>
                                    </span>
                                </button>
                            ))}
                            {items.length === 0 && <p className="px-4 py-8 text-center text-[11px] text-muted-foreground">Belum ada tiket.</p>}
                        </div>
                    </div>
                </div>

                {active && (
                    <div className="rounded-[16px] border border-border bg-card p-5">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[14px] font-semibold">{active.subject}</p>
                            <span className={cn('rounded-full px-2 py-0.5 text-[8.5px] font-medium', statusTone[active.status] ?? 'bg-secondary')}>
                                {statusLabel[active.status] ?? active.status}
                            </span>
                            <span className="text-[9px] text-muted-foreground">
                                {active.reference} · {active.created_at}
                            </span>
                        </div>

                        <div className="mt-3 max-h-[45vh] space-y-2 overflow-y-auto">
                            {active.replies.map((reply) => (
                                <div key={reply.id} className="rounded-[10px] bg-secondary/50 p-3">
                                    <p className="text-[8.5px] text-muted-foreground">
                                        {reply.user} · {reply.created_at}
                                    </p>
                                    <p className="mt-1 whitespace-pre-line text-[11px] leading-5">{reply.body}</p>
                                    {reply.attachments.map((attachment) => (
                                        <a key={attachment.id} href={attachment.url} className="mt-1 inline-flex items-center gap-1 text-[9px] font-medium text-[#5b3fc9]">
                                            Lampiran: {attachment.name} ({Math.max(1, Math.round(attachment.size / 1024))} KB)
                                        </a>
                                    ))}
                                </div>
                            ))}
                        </div>

                        <div className="mt-3 space-y-2 rounded-[10px] border border-border p-3">
                            <textarea
                                value={replyBody}
                                onChange={(event) => setReplyBody(event.target.value)}
                                rows={3}
                                placeholder="Tulis balasan..."
                                className="w-full rounded-[8px] border border-border bg-card px-3 py-2 text-[10.5px] outline-none"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                                <input type="file" onChange={(event) => setReplyFile(event.target.files?.[0] ?? null)} className="max-w-[220px] text-[9.5px]" />
                                <button
                                    type="button"
                                    disabled={busy || replyBody.trim().length < 2}
                                    onClick={() => void sendReply()}
                                    className="ml-auto inline-flex items-center gap-1 rounded-full bg-ink px-4 py-1.5 text-[10px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                                >
                                    <Send className="size-3" /> Kirim
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
