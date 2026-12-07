import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, ChevronRight, ClipboardCopy, Clock, Mail, MessageSquare, Phone, Terminal, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { copyText } from '@/lib/clipboard';
import { cn } from '@/lib/utils';

type Attachment = { id: number; name: string; size: number; url: string };
type Reply = { id: number; body: string; user: string; created_at: string | null; attachments: Attachment[] };

type Ticket = {
    id: number;
    reference: string;
    category: string;
    subject: string;
    body: string;
    status: string;
    priority: string;
    user: string;
    created_at: string | null;
    replies: Reply[];
};

type Props = {
    tickets: Ticket[];
    status: { ready: boolean; label: string; detail: string };
    open_count: number;
    priorities: string[];
};

const priorityTone: Record<string, string> = {
    rendah: 'bg-[#f1f0f4] text-[#6d6d78]',
    normal: 'bg-[#e6e9fd] text-[#5b6bd8]',
    tinggi: 'bg-[#fdf3dd] text-[#b07818]',
    kritis: 'bg-[#fdeaea] text-[#c2413a]',
};

const faqs = [
    {
        question: 'Bagaimana cara menaikkan batas kuota token bulanan?',
        answer: 'Buka Pengguna & Paket, pilih akun yang ingin dinaikkan, lalu ubah paket langganannya. Perubahan berlaku seketika.',
    },
    {
        question: 'Berapa lama batas waktu penyelesaian insiden kritis (P1)?',
        answer: 'Tim platform menanggapi insiden P1 dalam 30 menit dan memberikan pembaruan setiap 2 jam sampai layanan pulih.',
    },
    {
        question: 'Bagaimana cara menambahkan IP Whitelist untuk inferensi?',
        answer: 'Kirimkan daftar IP melalui tiket kategori Infrastruktur. Tim gateway akan menambahkan konfigurasi whitelist pada kluster terkait.',
    },
    {
        question: 'Apakah data prompt kami digunakan untuk melatih model umum?',
        answer: 'Tidak. Prompt pelanggan hanya diproses untuk kebutuhan inferensi dan tidak disertakan dalam pelatihan model.',
    },
];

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

const categories = ['Prioritas Tinggi', 'Infrastruktur', 'Finansial & Tagihan', 'Konsultasi Dedicated SLA'];

export default function AdminHelp({ tickets, status, open_count, priorities }: Props) {
    const [items, setItems] = useState(tickets);
    const [openFaq, setOpenFaq] = useState(0);
    const [banner, setBanner] = useState(true);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [active, setActive] = useState<Ticket | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [createCategory, setCreateCategory] = useState(categories[0]);
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [schedule, setSchedule] = useState('');
    const [busy, setBusy] = useState(false);
    const [createPriority, setCreatePriority] = useState('normal');
    const [createFile, setCreateFile] = useState<File | null>(null);
    const [replyBody, setReplyBody] = useState('');
    const [replyFile, setReplyFile] = useState<File | null>(null);
    const [sendingReply, setSendingReply] = useState(false);

    const visible = historyOpen ? items : items.filter((ticket) => ticket.status !== 'selesai');
    const activeCount = items.filter((ticket) => ticket.status !== 'selesai').length;

    const openCreate = (category: string, scheduled = false) => {
        setCreateCategory(category);
        setSubject(scheduled ? 'Konsultasi SLA dengan Solution Architect' : '');
        setBody('');
        setSchedule('');
        setCreatePriority(category === 'Prioritas Tinggi' ? 'tinggi' : 'normal');
        setCreateFile(null);
        setCreateOpen(true);
    };

    const createTicket = async () => {
        setBusy(true);

        try {
            const payloadBody = createCategory === 'Konsultasi Dedicated SLA' && schedule !== '' ? `${body}\n\nJadwal yang diinginkan: ${schedule}` : body;
            const form = new FormData();
            form.append('category', createCategory);
            form.append('subject', subject);
            form.append('body', payloadBody);
            form.append('priority', createPriority);

            if (createFile) {
                form.append('attachment', createFile);
            }

            const result = await api.postForm<{ ticket: Ticket }>('/admin/bantuan', form);
            setItems((current) => [result.ticket, ...current]);
            setCreateOpen(false);
            setSubject('');
            setBody('');
            setSchedule('');
            setCreateFile(null);
            toast.success(`Tiket ${result.ticket.reference} dibuat.`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal membuat tiket.');
        } finally {
            setBusy(false);
        }
    };

    const updateStatus = async (ticket: Ticket, next: string) => {
        try {
            await api.patch(`/admin/bantuan/${ticket.id}`, { status: next });
            setItems((current) => current.map((item) => (item.id === ticket.id ? { ...item, status: next } : item)));
            setActive((current) => (current && current.id === ticket.id ? { ...current, status: next } : current));
            toast.success(`Tiket ${ticket.reference} diperbarui.`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memperbarui tiket.');
        }
    };

    const updatePriority = async (ticket: Ticket, next: string) => {
        try {
            await api.patch(`/admin/bantuan/${ticket.id}`, { priority: next });
            setItems((current) => current.map((item) => (item.id === ticket.id ? { ...item, priority: next } : item)));
            setActive((current) => (current && current.id === ticket.id ? { ...current, priority: next } : current));
            toast.success(`Prioritas ${ticket.reference} diperbarui.`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memperbarui prioritas.');
        }
    };

    const sendReply = async () => {
        if (!active) {
            return;
        }

        setSendingReply(true);

        try {
            const form = new FormData();
            form.append('body', replyBody);

            if (replyFile) {
                form.append('attachment', replyFile);
            }

            const result = await api.postForm<{ reply: Reply }>(`/admin/bantuan/${active.id}/balasan`, form);
            setItems((current) => current.map((item) => (item.id === active.id ? { ...item, replies: [...item.replies, result.reply] } : item)));
            setActive((current) => (current ? { ...current, replies: [...current.replies, result.reply] } : current));
            setReplyBody('');
            setReplyFile(null);
            toast.success('Balasan terkirim.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal mengirim balasan.');
        } finally {
            setSendingReply(false);
        }
    };

    return (
        <>
            <Head title="Bantuan Admin" />

            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Lumara Control / Dukungan Enterprise</p>
                        <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.03em]">Bantuan Admin</h1>
                        <p className="mt-1 text-[12px] text-muted-foreground">Hubungi tim kami atau pantau tiket Anda</p>
                    </div>
                    <span
                        className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9.5px]',
                            status.ready ? 'bg-[#e9f7ef] text-[#2f9e63]' : 'bg-[#fdeaea] text-[#c2413a]',
                        )}
                    >
                        <span className={cn('size-1.5 rounded-full', status.ready ? 'bg-[#4cb47e]' : 'bg-[#e8553f]')} />
                        {status.label} · {status.detail}
                    </span>
                </div>

                {banner && !status.ready && (
                    <div className="flex flex-wrap items-center gap-3 rounded-[10px] bg-[#f7f6f9] px-4 py-2.5 text-[10px] text-[#4b4b56]">
                        <Clock className="size-3.5 shrink-0" />
                        <span className="min-w-0 flex-1">{status.detail}. Periksa worker antrean atau buka tiket untuk investigasi menyeluruh.</span>
                        <button type="button" onClick={() => router.reload()} className="font-medium">
                            Coba lagi
                        </button>
                        <button type="button" onClick={() => setBanner(false)} aria-label="Tutup">
                            <X className="size-3.5 text-muted-foreground" />
                        </button>
                    </div>
                )}

                <div className="grid gap-4 md:grid-cols-3">
                    {[
                        { icon: MessageSquare, title: 'Chat Dukungan Langsung', body: 'Waktu respon rata-rata < 3 menit. Tersedia 24/7 untuk akun Enterprise.', action: 'Mulai chat', primary: true, onClick: () => openCreate('Prioritas Tinggi') },
                        { icon: Mail, title: 'Tiket Email Resmi', body: 'Kirim lampiran log audit dan investigasi mendalam ke enterprise@lumara.ai.', action: 'Kirim email', href: 'mailto:enterprise@lumara.ai' },
                        { icon: Phone, title: 'Konsultasi Dedicated SLA', body: 'Jadwalkan panggilan teknis 1-on-1 dengan Solution Architect Lumara.', action: 'Pilih jadwal', onClick: () => openCreate('Konsultasi Dedicated SLA', true) },
                    ].map((channel) => (
                        <div key={channel.title}>
                            <span className="grid size-9 place-items-center rounded-full bg-[#14141a] text-white dark:bg-white dark:text-ink">
                                <channel.icon className="size-4" />
                            </span>
                            <p className="mt-3 text-[14px] font-semibold tracking-[-0.02em]">{channel.title}</p>
                            <p className="mt-1 text-[10.5px] leading-5 text-muted-foreground">{channel.body}</p>
                            {channel.href ? (
                                <a
                                    href={channel.href}
                                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-[10.5px] font-medium"
                                >
                                    {channel.action}
                                    <CalendarDays className="size-3" />
                                </a>
                            ) : (
                                <button
                                    type="button"
                                    onClick={channel.onClick}
                                    className={cn(
                                        'mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[10.5px] font-medium',
                                        channel.primary ? 'bg-ink text-white dark:bg-white dark:text-ink' : 'border border-border bg-card',
                                    )}
                                >
                                    {channel.action}
                                    {channel.primary ? <ArrowRight className="size-3" /> : <CalendarDays className="size-3" />}
                                </button>
                            )}
                        </div>
                    ))}
                </div>

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Tiket Aktif</h2>
                                <span className="rounded-full bg-secondary px-2 py-0.5 text-[8.5px] text-muted-foreground">{open_count} Berjalan</span>
                            </div>
                            <button type="button" onClick={() => setHistoryOpen((value) => !value)} className="inline-flex items-center gap-1 text-[9.5px] text-[#5b3fc9]">
                                {historyOpen ? 'Sembunyikan riwayat' : 'Lihat semua riwayat'}
                                <ArrowRight className="size-3" />
                            </button>
                        </div>

                        <div className="mt-3 divide-y divide-border/70 rounded-[12px] border border-border">
                            {visible.map((ticket) => (
                                <button key={ticket.id} type="button" onClick={() => setActive(ticket)} className="flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-secondary/30">
                                    <div className="min-w-0 flex-1">
                                        <p className="flex flex-wrap items-center gap-2 text-[8.5px] text-muted-foreground">
                                            <span className="font-mono">{ticket.reference}</span>
                                            <span>·</span>
                                            <span>{ticket.category}</span>
                                        </p>
                                        <p className="mt-1 text-[12px] font-medium leading-tight">{ticket.subject}</p>
                                        <p className="mt-1 flex items-center gap-1 text-[8.5px] text-muted-foreground">
                                            <Clock className="size-2.5" />
                                            {ticket.user} · {ticket.created_at} · {ticket.replies.length} pesan
                                        </p>
                                    </div>
                                    <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[8.5px] font-medium capitalize', priorityTone[ticket.priority] ?? 'bg-secondary text-muted-foreground')}>
                                        {ticket.priority}
                                    </span>
                                    <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[8.5px] font-medium', statusTone[ticket.status])}>{statusLabel[ticket.status] ?? ticket.status}</span>
                                    <ChevronRight className="mt-1 size-3.5 shrink-0 text-muted-foreground" />
                                </button>
                            ))}
                            {visible.length === 0 && <p className="px-4 py-8 text-center text-[11px] text-muted-foreground">Tidak ada tiket aktif. Mulai chat atau buat tiket baru.</p>}
                        </div>

                        <div className="mt-4 flex items-center gap-3 rounded-[12px] bg-[#f4f2f6] p-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#14141a] text-[9px] font-semibold text-white">SK</span>
                            <div className="min-w-0 flex-1 leading-tight">
                                <p className="text-[11px] font-medium">Sarah Kirana</p>
                                <p className="text-[9.5px] text-muted-foreground">Account Technical Partner · Lumara Jakarta</p>
                            </div>
                            <a href="mailto:sarah.kirana@lumara.ai" className="rounded-full bg-white px-3 py-1.5 text-[9.5px] font-medium">
                                Hubungi Personal
                            </a>
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between">
                            <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Pertanyaan Umum</h2>
                            <Link href="/admin/dokumentasi" className="text-[9.5px] text-[#5b3fc9]">
                                Dokumentasi Lengkap
                            </Link>
                        </div>

                        <div className="mt-3 divide-y divide-border/70">
                            {faqs.map((faq, index) => (
                                <div key={faq.question} className="py-2.5">
                                    <button type="button" onClick={() => setOpenFaq(openFaq === index ? -1 : index)} className="flex w-full items-start justify-between gap-2 text-left">
                                        <span className="text-[10.5px] font-medium leading-4">{faq.question}</span>
                                        <ChevronDown className={cn('mt-0.5 size-3 shrink-0 text-muted-foreground transition', openFaq === index && 'rotate-180')} />
                                    </button>
                                    {openFaq === index && <p className="mt-1.5 text-[9.5px] leading-4 text-muted-foreground">{faq.answer}</p>}
                                </div>
                            ))}
                        </div>

                        <div className="mt-3 rounded-[12px] bg-[#f7f6f9] p-3.5">
                            <p className="flex items-center gap-1.5 text-[10px] font-semibold">
                                <Terminal className="size-3.5 text-[#5b3fc9]" />
                                CLI Diagnostic Tool
                            </p>
                            <p className="mt-1 text-[9px] leading-4 text-muted-foreground">Jalankan uji kontektivitas dan periksa latency langsung dari terminal Anda:</p>
                            <div className="mt-2 flex items-center gap-2 rounded-[8px] bg-[#14141a] px-3 py-2">
                                <code className="min-w-0 flex-1 truncate font-mono text-[9px] text-white/80">npx @lumara/doctor --check-cluster</code>
                                <button
                                    type="button"
                                    onClick={() => {
                                        void copyText('npx @lumara/doctor --check-cluster').then((copied) => {
                                            if (copied) {
                                                toast.success('Perintah disalin.');
                                            } else {
                                                toast.error('Gagal menyalin perintah.');
                                            }
                                        });
                                    }}
                                    aria-label="Salin perintah"
                                >
                                    <ClipboardCopy className="size-3 text-white/60" />
                                </button>
                            </div>
                        </div>

                        <a
                            href="/up"
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border py-2 text-[9.5px] font-medium"
                        >
                            Buka pusat status layanan
                            <ArrowUpRight className="size-3" />
                        </a>
                    </div>
                </div>
            </div>

            {createOpen && (
                <Modal title="Buat tiket dukungan" onClose={() => setCreateOpen(false)}>
                    <div className="space-y-3">
                        <label className="block text-[10px] font-medium">
                            Kategori
                            <select
                                value={createCategory}
                                onChange={(event) => setCreateCategory(event.target.value)}
                                className="mt-1 h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] font-normal outline-none"
                            >
                                {categories.map((category) => (
                                    <option key={category} value={category}>
                                        {category}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="block text-[10px] font-medium">
                            Subjek
                            <input
                                value={subject}
                                onChange={(event) => setSubject(event.target.value)}
                                placeholder="Ringkas masalah Anda"
                                className="mt-1 h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] font-normal outline-none"
                            />
                        </label>
                        <label className="block text-[10px] font-medium">
                            Prioritas
                            <select
                                value={createPriority}
                                onChange={(event) => setCreatePriority(event.target.value)}
                                className="mt-1 h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] font-normal capitalize outline-none"
                            >
                                {priorities.map((priority) => (
                                    <option key={priority} value={priority}>
                                        {priority}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="block text-[10px] font-medium">
                            Detail
                            <textarea
                                value={body}
                                onChange={(event) => setBody(event.target.value)}
                                placeholder="Ceritakan kronologi, endpoint, dan dampaknya"
                                rows={4}
                                className="mt-1 w-full rounded-[8px] border border-border bg-card px-3 py-2 text-[11px] font-normal outline-none"
                            />
                        </label>
                        <label className="block text-[10px] font-medium">
                            Lampiran (opsional, maks 10 MB)
                            <input
                                type="file"
                                onChange={(event) => setCreateFile(event.target.files?.[0] ?? null)}
                                className="mt-1 w-full text-[10px] font-normal"
                            />
                        </label>
                        {createCategory === 'Konsultasi Dedicated SLA' && (
                            <label className="block text-[10px] font-medium">
                                Jadwal yang diinginkan
                                <input
                                    type="datetime-local"
                                    value={schedule}
                                    onChange={(event) => setSchedule(event.target.value)}
                                    className="mt-1 h-9 w-full rounded-[8px] border border-border bg-card px-3 text-[11px] font-normal outline-none"
                                />
                            </label>
                        )}
                        <button
                            type="button"
                            disabled={busy || subject.trim() === '' || body.trim().length < 10}
                            onClick={() => void createTicket()}
                            className="w-full rounded-full bg-ink py-2.5 text-[11.5px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                        >
                            {busy ? 'Mengirim...' : 'Kirim tiket'}
                        </button>
                    </div>
                </Modal>
            )}

            {active && (
                <Modal title={`${active.reference} · ${active.category}`} onClose={() => setActive(null)}>
                    <p className="text-[12px] font-semibold leading-tight">{active.subject}</p>
                    <p className="mt-1 text-[9.5px] text-muted-foreground">
                        {active.user} · {active.created_at}
                    </p>
                    <div className="mt-3 max-h-[38vh] space-y-2 overflow-y-auto">
                        {active.replies.map((reply) => (
                            <div key={reply.id} className="rounded-[8px] bg-secondary/60 p-3">
                                <p className="text-[8.5px] text-muted-foreground">
                                    {reply.user} · {reply.created_at}
                                </p>
                                <p className="mt-1 whitespace-pre-line text-[10.5px] leading-5 text-[#4b4b56]">{reply.body}</p>
                                {reply.attachments.map((file) => (
                                    <a key={file.id} href={file.url} className="mt-1 inline-flex items-center gap-1 text-[9px] font-medium text-[#5b3fc9]">
                                        Lampiran: {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
                                    </a>
                                ))}
                            </div>
                        ))}
                        {active.replies.length === 0 && <p className="text-[10px] text-muted-foreground">Belum ada pesan pada tiket ini.</p>}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className={cn('rounded-full px-2 py-0.5 text-[8.5px] font-medium', statusTone[active.status])}>{statusLabel[active.status] ?? active.status}</span>
                        <select
                            value={active.priority}
                            onChange={(event) => void updatePriority(active, event.target.value)}
                            className="h-6 rounded-full border border-border bg-card px-2 text-[9px] capitalize outline-none"
                        >
                            {priorities.map((priority) => (
                                <option key={priority} value={priority}>
                                    {priority}
                                </option>
                            ))}
                        </select>
                        <div className="ml-auto flex gap-2">
                            {active.status !== 'selesai' && (
                                <button type="button" onClick={() => void updateStatus(active, 'selesai')} className="rounded-full bg-[#e3f4ea] px-3 py-1.5 text-[10px] font-medium text-[#2f9e63]">
                                    Tandai selesai
                                </button>
                            )}
                            {active.status === 'terbuka' && (
                                <button type="button" onClick={() => void updateStatus(active, 'diproses')} className="rounded-full bg-[#efe9fd] px-3 py-1.5 text-[10px] font-medium text-[#5b3fc9]">
                                    Proses
                                </button>
                            )}
                            {active.status === 'selesai' && (
                                <button type="button" onClick={() => void updateStatus(active, 'terbuka')} className="rounded-full border border-border px-3 py-1.5 text-[10px] font-medium">
                                    Buka kembali
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="mt-3 space-y-2 rounded-[10px] border border-border p-3">
                        <textarea
                            value={replyBody}
                            onChange={(event) => setReplyBody(event.target.value)}
                            rows={3}
                            placeholder="Tulis balasan untuk tiket ini..."
                            className="w-full rounded-[8px] border border-border bg-card px-3 py-2 text-[10.5px] outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="file"
                                onChange={(event) => setReplyFile(event.target.files?.[0] ?? null)}
                                className="max-w-[200px] text-[9.5px]"
                            />
                            <button
                                type="button"
                                disabled={sendingReply || replyBody.trim().length < 2}
                                onClick={() => void sendReply()}
                                className="ml-auto rounded-full bg-ink px-4 py-1.5 text-[10px] font-medium text-white disabled:opacity-50 dark:bg-white dark:text-ink"
                            >
                                {sendingReply ? 'Mengirim...' : 'Kirim balasan'}
                            </button>
                        </div>
                    </div>
                </Modal>
            )}
        </>
    );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
    return (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={onClose}>
            <div className="w-full max-w-md rounded-[18px] bg-card p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
                <div className="flex items-start justify-between gap-3">
                    <p className="text-[13px] font-semibold">{title}</p>
                    <button type="button" onClick={onClose} aria-label="Tutup">
                        <X className="size-3.5 text-muted-foreground" />
                    </button>
                </div>
                <div className="mt-4">{children}</div>
            </div>
        </div>
    );
}
