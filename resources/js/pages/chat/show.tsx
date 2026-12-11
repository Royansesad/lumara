import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUp, ChevronDown, ChevronUp, Copy, Download, Menu, MoreVertical, PanelLeft, Plus, Search, Share2, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AttachmentChips, AttachmentPicker } from '@/components/lumara/attachment-picker';
import { Markdown } from '@/components/lumara/markdown';
import { api, streamChat } from '@/lib/api';
import { type Attachment, buildPrompt } from '@/lib/attachments';
import { copyText } from '@/lib/clipboard';
import { highlightCode, htmlDocument, isHtmlArtifact, splitContent } from '@/lib/code-blocks';
import { cn } from '@/lib/utils';
import type { ChatMessage, ConversationDetail, ConversationSummary, ModelOption, WorkspaceSummary } from '@/types/lumara';

type Props = {
    conversation: ConversationDetail;
    conversations: ConversationSummary[];
    modes: Record<string, { label: string; hint: string }>;
    catalog: ModelOption[];
    defaultModel: string;
    providerReady: boolean;
    showUsage: boolean;
};

function groupConversations(items: ConversationSummary[]) {
    const now = Date.now();
    const groups: { label: string; items: ConversationSummary[] }[] = [
        { label: 'Hari ini', items: [] },
        { label: '7 hari terakhir', items: [] },
        { label: 'Lebih lama', items: [] },
    ];

    items.forEach((item) => {
        const stamp = item.updated_at ? new Date(item.updated_at).getTime() : now;
        const days = (now - stamp) / 86_400_000;

        if (days < 1) {
            groups[0].items.push(item);
        } else if (days < 7) {
            groups[1].items.push(item);
        } else {
            groups[2].items.push(item);
        }
    });

    return groups.filter((group) => group.items.length > 0);
}

function timeLabel(value: string | null): string {
    if (!value) {
        return 'baru saja';
    }

    return new Date(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.') + ' WIB';
}

export default function ChatShow({ conversation, conversations, catalog, defaultModel, providerReady, showUsage, modes }: Props) {
    const page = usePage<{ workspace: WorkspaceSummary; auth: { user: { name: string } } }>();
    const userName = page.props.auth.user.name;
    const [messages, setMessages] = useState<ChatMessage[]>(conversation.messages);
    const [prompt, setPrompt] = useState('');
    const [streaming, setStreaming] = useState(false);
    const [status, setStatus] = useState(conversation.status);
    const [contextNotice, setContextNotice] = useState<string | null>(null);
    const [model, setModel] = useState(conversation.model_slug ?? defaultModel);
    const [mode, setMode] = useState(conversation.mode);
    const [search, setSearch] = useState('');
    const [panel, setPanel] = useState<'code' | 'preview'>('code');
    const [attachments, setAttachments] = useState<Attachment[]>([]);
    const [artifactIndex, setArtifactIndex] = useState<number | null>(null);
    const [artifactOpen, setArtifactOpen] = useState(true);
    const [mobileNav, setMobileNav] = useState(false);
    const [mobileArtifacts, setMobileArtifacts] = useState(false);
    const [shareToken, setShareToken] = useState(conversation.share_token);
    const scrollRef = useRef<HTMLDivElement>(null);
    const autoStarted = useRef(false);

    const workspace = page.props.workspace;
    const targets = useMemo(() => Object.entries(modes).map(([key, value]) => ({ key, label: value.label })), [modes]);
    const lastMessage = messages[messages.length - 1];
    const groups = useMemo(() => groupConversations(conversations.filter((item) => item.title.toLowerCase().includes(search.toLowerCase()))), [conversations, search]);
    const artifacts = useMemo(() => collectArtifacts(messages), [messages]);
    const activeIndex = artifacts.length === 0 ? 0 : Math.min(artifactIndex ?? artifacts.length - 1, artifacts.length - 1);
    const activeArtifact = artifacts[activeIndex] ?? null;

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, [messages]);

    const send = async (text?: string) => {
        if (streaming) {
            return;
        }

        const typed = (text ?? prompt).trim();
        const outgoing = text === undefined ? attachments : [];
        const content = buildPrompt(typed, outgoing);

        if (content === '' && messages.length === 0) {
            return;
        }

        if (content !== '') {
            setMessages((current) => [
                ...current,
                { id: Date.now(), role: 'user', content, tokens: null, model_slug: model, created_at: new Date().toISOString() },
            ]);
        }

        setPrompt('');
        setAttachments([]);
        setStreaming(true);

        let assistant = '';

        try {
            await streamChat(`/chat/${conversation.uuid}/stream`, { message: content || undefined, model }, {
            onDelta: (delta) => {
                assistant += delta;
                setMessages((current) => {
                    const next = [...current];
                    const tail = next[next.length - 1];

                    if (tail && tail.role === 'assistant' && tail.id === 0) {
                        next[next.length - 1] = { ...tail, content: assistant };
                    } else {
                        next.push({ id: 0, role: 'assistant', content: assistant, tokens: null, model_slug: model, created_at: new Date().toISOString() });
                    }

                    return next;
                });
            },
            onFallback: ({ message, model: nextModel }) => {
                toast.info(`${message} Beralih ke ${nextModel}.`);
                setModel(nextModel);
                setMessages((current) => current.map((item) => (item.id === 0 ? { ...item, model_slug: nextModel } : item)));
            },
            onDone: (payload) => {
                if (assistant === '') {
                    toast.error('Provider tidak mengirim jawaban. Coba lagi atau pilih model lain.');
                    setStatus('error');
                    setMessages((current) => current.filter((item) => item.id !== 0));

                    return;
                }

                setStatus('selesai');

                if (payload.model) {
                    setModel(payload.model);
                }

                const notes: string[] = [];

                if ((payload.dropped ?? 0) > 0) {
                    notes.push(`${payload.dropped} pesan lama tidak dikirim ke model`);
                }

                if ((payload.truncated ?? 0) > 0) {
                    notes.push(`${payload.truncated} pesan panjang dipotong bagian tengahnya`);
                }

                setContextNotice(notes.length > 0 ? `Konteks disesuaikan: ${notes.join('; ')}.` : null);

                setMessages((current) => current.map((message) => (message.id === 0 ? { ...message, id: Date.now(), model_slug: payload.model ?? message.model_slug } : message)));
            },
            onError: (message, partial) => {
                toast.error(message);
                setStatus('error');

                if (partial) {
                    setMessages((current) => current.map((item) => (item.id === 0 ? { ...item, id: Date.now() } : item)));
                } else {
                    setMessages((current) => current.filter((item) => item.id !== 0));
                }
            },
            });
        } catch {
            toast.error('Koneksi streaming terputus. Muat ulang halaman untuk melihat jawaban yang tersimpan.');
            setStatus('error');
            setMessages((current) => current.map((message) => (message.id === 0 ? { ...message, id: Date.now() } : message)));
        } finally {
            setStreaming(false);
        }
    };

    useEffect(() => {
        if (autoStarted.current || streaming) {
            return;
        }

        if (lastMessage?.role === 'user' && conversation.status !== 'selesai' && providerReady) {
            autoStarted.current = true;
            void send('');
        }
    }, [conversation.status, lastMessage, providerReady, streaming]);

    const share = async () => {
        try {
            const result = await api.post<{ token: string }>(`/chat/${conversation.uuid}/bagikan`, {});
            setShareToken(result.token);
            const copied = await copyText(`${window.location.origin}/bagikan/${result.token}`);

            if (copied) {
                toast.success('Tautan baca-saja disalin ke clipboard.');
            } else {
                toast.error('Tautan berhasil dibuat, tetapi gagal disalin otomatis.');
            }
        } catch {
            toast.error('Gagal membuat tautan bagikan.');
        }
    };

    const revokeShare = async () => {
        try {
            await api.del(`/chat/${conversation.uuid}/bagikan`);
            setShareToken(null);
            toast.success('Tautan bagikan dicabut.');
        } catch {
            toast.error('Gagal mencabut tautan bagikan.');
        }
    };

    const switchMode = (nextMode: string) => {
        setMode(nextMode);
        void api.patch(`/chat/${conversation.uuid}`, { mode: nextMode });
    };

    const memoryPercent = Math.min(99, Math.max(6, Math.round(((workspace?.tokens_used ?? 0) / Math.max(1, workspace?.token_limit ?? 1)) * 100)));

    return (
        <>
            <Head title={conversation.title} />
            <div className="-mx-4 -mb-12 -mt-6 flex h-[calc(100vh-72px)] min-h-[520px] overflow-hidden lg:-mx-9 lg:-mt-7">
                {mobileNav && <button type="button" aria-label="Tutup daftar percakapan" onClick={() => setMobileNav(false)} className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm xl:hidden" />}

                <aside
                    className={cn(
                        'min-h-0 w-[268px] shrink-0 flex-col overflow-hidden border-r border-border bg-card px-3 py-3',
                        mobileNav ? 'fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-[320px]' : 'hidden xl:flex',
                    )}
                >
                    <div className="mb-2 flex items-center justify-between xl:hidden">
                        <p className="text-[11px] font-semibold">Percakapan</p>
                        <button type="button" onClick={() => setMobileNav(false)} aria-label="Tutup" className="grid size-7 place-items-center rounded-lg border border-border">
                            <X className="size-3.5" />
                        </button>
                    </div>
                    <Link href="/chat" onClick={() => setMobileNav(false)} className="inline-flex items-center justify-between rounded-xl bg-ink px-3.5 py-2.5 text-[12px] font-medium text-white dark:bg-white dark:text-ink">
                        <span className="inline-flex items-center gap-2"><Plus className="size-3.5" />Percakapan Baru</span>
                        <Sparkles className="size-3.5 text-violet-soft" />
                    </Link>
                    <div className="relative mt-2.5">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Cari percakapan..."
                            className="h-9 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-[11.5px] outline-none focus:border-violet/40"
                        />
                    </div>

                    <div className="lumara-scroll mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5">
                        {groups.map((group) => (
                            <div key={group.label}>
                                <p className="px-1 text-[8.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80">{group.label}</p>
                                <div className="mt-1 space-y-0.5">
                                    {group.items.map((item) => {
                                        const active = item.uuid === conversation.uuid;

                                        return (
                                            <Link
                                                key={item.uuid}
                                                href={`/chat/${item.uuid}`}
                                                onClick={() => setMobileNav(false)}
                                                className={cn(
                                                    'group flex items-center gap-2 rounded-lg px-2 py-2 text-[11.5px] transition',
                                                    active ? 'bg-card font-medium text-foreground shadow-[0_8px_24px_-18px_rgba(17,17,19,0.6)] ring-1 ring-border' : 'text-foreground/65 hover:bg-secondary/60',
                                                )}
                                            >
                                                {active && <span className="size-1.5 shrink-0 rounded-full bg-violet" />}
                                                <span className="min-w-0 flex-1 truncate">{item.title}</span>
                                                <MoreVertical className="size-3 shrink-0 text-muted-foreground/60 opacity-0 transition group-hover:opacity-100" />
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-3 rounded-xl border border-border bg-background px-3 py-2.5">
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 font-medium text-foreground/70">
                                <span className="grid size-3.5 place-items-center rounded-sm bg-violet/15 text-[7px] text-accent-foreground">▤</span>
                                Kapasitas Memori
                            </span>
                            <span className="font-semibold text-foreground">{memoryPercent}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                            <div className="h-full rounded-full bg-violet" style={{ width: `${memoryPercent}%` }} />
                        </div>
                        <p className="mt-1.5 text-[9.5px] text-muted-foreground">
                            {Math.round((workspace?.tokens_used ?? 0) / 1000)}KB/{Math.round((workspace?.token_limit ?? 0) / 1000)}KB terpakai pada sesi ini.
                        </p>
                    </div>
                </aside>

                <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2 px-4 pb-1 pt-4">
                        <div className="flex min-w-0 items-center gap-1.5">
                            <button type="button" onClick={() => setMobileNav(true)} aria-label="Daftar percakapan" className="grid size-8 place-items-center rounded-lg border border-border bg-card xl:hidden">
                                <Menu className="size-3.5" />
                            </button>
                            <button type="button" onClick={() => setMobileArtifacts(true)} aria-label="Panel artefak" className="grid size-8 place-items-center rounded-lg border border-border bg-card xl:hidden">
                                <PanelLeft className="size-3.5" />
                            </button>

                            <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-1.5">
                                <span className="grid size-6 place-items-center rounded-md bg-violet-soft"><Sparkles className="size-3 text-accent-foreground" /></span>
                                <div className="leading-tight">
                                    <p className="text-[9.5px] font-semibold">Assistant</p>
                                    <p className="text-[8.5px] text-muted-foreground">v2.6 · <span className="font-medium text-emerald-600">Online</span></p>
                                </div>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                            <div className="hidden items-center gap-0.5 rounded-lg bg-secondary/70 p-0.5 text-[9px] sm:flex">
                                <span className="rounded-md bg-card px-1.5 py-1 font-medium shadow-sm">Sesi Aktif</span>
                                <span className="cursor-default px-1.5 py-1 text-muted-foreground/70">Menulis...</span>
                                <span className="cursor-default px-1.5 py-1 text-muted-foreground/70">Error Respons</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => void (shareToken ? revokeShare() : share())}
                                className={cn(
                                    'grid size-8 place-items-center rounded-lg border transition',
                                    shareToken ? 'border-violet/40 bg-violet-soft text-accent-foreground' : 'border-border hover:bg-secondary/60',
                                )}
                                aria-label={shareToken ? 'Cabut tautan bagikan' : 'Bagikan percakapan'}
                                title={shareToken ? 'Cabut tautan bagikan' : 'Buat tautan baca-saja'}
                            >
                                <Share2 className="size-3.5" />
                            </button>

                            <button
                                type="button"
                                onClick={() => setArtifactOpen((current) => !current)}
                                className={cn(
                                    'hidden items-center gap-1 rounded-lg border px-2 py-1.5 text-[10px] font-medium transition xl:inline-flex',
                                    artifactOpen ? 'border-violet/40 bg-violet-soft text-accent-foreground' : 'border-border hover:bg-secondary/60',
                                )}
                                aria-pressed={artifactOpen}
                            >
                                <PanelLeft className="size-3.5" />
                                Panel Artefak
                                {artifacts.length > 0 && <span className="rounded-full bg-card px-1.5 text-[9px]">{artifacts.length}</span>}
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 px-4 pb-2 pt-2">
                        <span className="text-[8px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Tujuan</span>
                        {targets.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => switchMode(item.key)}
                                className={cn(
                                    'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] transition',
                                    mode === item.key ? 'bg-ink font-medium text-white dark:bg-white dark:text-ink' : 'border border-border text-foreground/70 hover:text-foreground',
                                )}
                            >
                                {item.key === 'pemrograman' && <span className="font-mono text-[9px]">&lt;&gt;</span>}
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <div ref={scrollRef} className="lumara-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-6 lg:px-7">
                        {messages.length === 0 && (
                            <div className="mx-auto max-w-sm py-10 text-center">
                                <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-violet-soft"><Sparkles className="size-4 text-accent-foreground" /></span>
                                <p className="mt-3 text-[13px] font-medium">Mulai sesi baru</p>
                                <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">Tulis instruksi pertama Anda di bawah. Lumara menjawab dengan streaming langsung dari provider pilihan Anda.</p>
                            </div>
                        )}

                        {messages.map((message) => (
                            <div key={message.id} className={cn(message.role === 'user' ? 'flex justify-end' : 'flex gap-2.5')}>
                                {message.role !== 'user' && (
                                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-violet-soft">
                                        <Sparkles className="size-3.5 text-accent-foreground" />
                                    </span>
                                )}

                                {message.role === 'user' ? (
                                    <div className="max-w-[86%] rounded-[16px] border border-border bg-card px-4 py-3 shadow-[0_10px_30px_-26px_rgba(17,17,19,0.6)]">
                                        <div className="flex items-center justify-between gap-6 text-[10px]">
                                            <span className="font-semibold">{userName}</span>
                                            <span className="text-muted-foreground">{timeLabel(message.created_at)}</span>
                                        </div>
                                        <div className="mt-1.5 space-y-2.5">
                                            {splitContent(message.content).map((part, index) =>
                                                part.type === 'code' ? (
                                                    <CodeCard key={index} language={part.language} code={part.content} />
                                                ) : (
                                                    <Markdown key={index} content={part.content} className="leading-6" />
                                                ),
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="min-w-0 max-w-[92%]">
                                        <p className="text-[11px]">
                                            <span className="font-semibold">Lumara AI</span>
                                            <span className="ml-1.5 text-muted-foreground">{message.model_slug ?? model} · {timeLabel(message.created_at)}</span>
                                            {showUsage && (message.tokens !== null || message.latency_ms) && (
                                                <span className="ml-1.5 text-muted-foreground">
                                                    · {[
                                                        message.latency_ms ? `${(message.latency_ms / 1000).toFixed(1).replace('.', ',')} dtk` : null,
                                                        message.tokens ? `${formatTokens(message.tokens)} token` : null,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </span>
                                            )}
                                        </p>
                                        <div className="mt-2 space-y-3">
                                            {splitContent(message.content).map((part, index) =>
                                                part.type === 'code' ? (
                                                    <CodeCard key={index} language={part.language} code={part.content} live={message.id === 0} />
                                                ) : (
                                                    <Markdown key={index} content={part.content} className="text-foreground/90" />
                                                ),
                                            )}
                                            {message.id === 0 && <span className="inline-block size-2 animate-pulse rounded-full bg-violet" />}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    {!streaming && status !== 'selesai' && lastMessage?.role === 'assistant' && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-border bg-amber-50/70 px-4 py-2 text-[10.5px] text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                            <span>Jawaban terakhir tersimpan sebagian.</span>
                            <button
                                type="button"
                                onClick={() => void send('Lanjutkan jawaban dari bagian terakhir. Jangan ulangi teks yang sudah ditulis.')}
                                className="rounded-full bg-amber-600 px-2.5 py-1 text-[10px] font-medium text-white transition hover:bg-amber-700"
                            >
                                Lanjutkan jawaban
                            </button>
                        </div>
                    )}

                    {!streaming && status === 'error' && lastMessage?.role === 'user' && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-border bg-amber-50/70 px-4 py-2 text-[10.5px] text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                            <span>Jawaban gagal dimuat dari provider.</span>
                            <button
                                type="button"
                                onClick={() => void send('')}
                                className="rounded-full bg-amber-600 px-2.5 py-1 text-[10px] font-medium text-white transition hover:bg-amber-700"
                            >
                                Coba lagi
                            </button>
                        </div>
                    )}

                    {contextNotice && (
                        <p className="border-t border-border px-4 py-1.5 text-[9.5px] text-muted-foreground">{contextNotice}</p>
                    )}

                    <div className="bg-background px-3 pb-3 pt-2">
                        <div className="rounded-[18px] border border-border bg-card p-2.5 shadow-[0_18px_44px_-30px_rgba(17,17,19,0.45)]">
                            <textarea
                                value={prompt}
                                onChange={(event) => setPrompt(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey || !event.shiftKey)) {
                                        event.preventDefault();
                                        void send();
                                    }
                                }}
                                rows={2}
                                placeholder={`Ketik pesan atau instruksi kode... (Tekan ⌘+Enter untuk kirim)`}
                                className="max-h-32 w-full resize-none bg-transparent px-2 py-1 text-[13px] leading-6 outline-none placeholder:text-muted-foreground/60"
                            />
                            <AttachmentChips attachments={attachments} onRemove={(name) => setAttachments((current) => current.filter((item) => item.name !== name))} />
                            <div className="flex flex-wrap items-center gap-1.5">
                                <AttachmentPicker attachments={attachments} onChange={setAttachments} buttonClassName="size-8" />
                                <label className="relative inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1.5 text-[10.5px] font-medium">
                                    <Sparkles className="size-3 text-violet" />
                                    <span className="truncate">{model}</span>
                                    <ChevronDown className="size-3 text-muted-foreground" />
                                    <select
                                        value={model}
                                        onChange={(event) => setModel(event.target.value)}
                                        className="absolute inset-0 cursor-pointer opacity-0"
                                        aria-label="Pilih model"
                                    >
                                        {catalog.filter((item) => item.kind === 'chat').map((item) => (
                                            <option key={item.id} value={item.id}>{item.label}</option>
                                        ))}
                                        {catalog.filter((item) => item.kind === 'chat').length === 0 && <option value={model}>{model}</option>}
                                    </select>
                                </label>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1.5 text-[10.5px] text-foreground/70">
                                    <span className="size-1.5 rounded-full bg-emerald-500" />
                                    Optimasi Linter
                                </span>

                                <div className="ml-auto flex items-center gap-2">
                                    <span className="text-right text-[9.5px] leading-tight text-muted-foreground">
                                        <span className="block font-semibold text-foreground/80">{formatTokens(workspace?.tokens_used ?? 0)}</span>
                                        <span className="block">/ {formatTokens(workspace?.token_limit ?? 0)} token</span>
                                    </span>
                                    <button
                                        type="button"
                                        disabled={streaming || prompt.trim() === ''}
                                        onClick={() => void send()}
                                        className="grid size-9 place-items-center rounded-full bg-ink text-white transition hover:bg-ink/90 disabled:opacity-40 dark:bg-white dark:text-ink"
                                        aria-label="Kirim pesan"
                                    >
                                        {streaming ? <span className="size-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <ArrowUp className="size-4" />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {artifactOpen && mobileArtifacts && <button type="button" aria-label="Tutup panel artefak" onClick={() => setMobileArtifacts(false)} className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm xl:hidden" />}

                {artifactOpen && (
                    <aside
                        className={cn(
                            'min-h-0 w-[380px] shrink-0 flex-col overflow-hidden border-l border-border bg-card',
                            mobileArtifacts ? 'fixed inset-y-0 right-0 z-50 flex w-[92%] max-w-[380px]' : 'hidden xl:flex',
                        )}
                    >
                        <div className="flex items-center justify-between gap-1 border-b border-border px-3 py-2.5">
                            <div className="flex items-center gap-0.5 rounded-lg bg-secondary/70 p-0.5">
                                <button
                                    type="button"
                                    onClick={() => setPanel('code')}
                                    className={cn('rounded-md px-2 py-1 text-[10.5px] transition', panel === 'code' ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground')}
                                >
                                    Kode {activeArtifact ? `(.${extFor(activeArtifact.language)})` : ''}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPanel('preview')}
                                    className={cn('rounded-md px-2 py-1 text-[10.5px] transition', panel === 'preview' ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground')}
                                >
                                    Pratinjau / Dokumen
                                </button>
                            </div>
                            <div className="flex items-center gap-1 text-muted-foreground/70">
                                <button
                                    type="button"
                                    className="grid size-6 place-items-center rounded-md hover:bg-secondary"
                                    aria-label="Salin"
                                    onClick={() => {
                                        if (!activeArtifact) {
                                            return;
                                        }

                                        void copyText(activeArtifact.code).then((copied) => {
                                            if (copied) {
                                                toast.success('Kode disalin ke clipboard.');
                                            } else {
                                                toast.error('Gagal menyalin kode ke clipboard.');
                                            }
                                        });
                                    }}
                                >
                                    <Copy className="size-3.5" />
                                </button>
                                <button
                                    type="button"
                                    className="grid size-6 place-items-center rounded-md hover:bg-secondary"
                                    aria-label="Unduh"
                                    disabled={activeArtifact === null}
                                    onClick={() => activeArtifact && downloadText(activeArtifact.fileName, activeArtifact.code)}
                                >
                                    <Download className="size-3.5" />
                                </button>
                                <button
                                    type="button"
                                    className="grid size-6 place-items-center rounded-md hover:bg-secondary"
                                    aria-label="Tutup"
                                    onClick={() => {
                                        setArtifactOpen(false);
                                        setMobileArtifacts(false);
                                    }}
                                >
                                    <X className="size-3.5" />
                                </button>
                            </div>
                        </div>

                        {artifacts.length > 1 && (
                            <div className="lumara-scroll flex shrink-0 gap-1 overflow-x-auto border-b border-border px-2 py-1.5">
                                {artifacts.map((artifact, index) => (
                                    <button
                                        key={`${artifact.fileName}-${index}`}
                                        type="button"
                                        onClick={() => setArtifactIndex(index)}
                                        className={cn(
                                            'shrink-0 rounded-md px-2 py-1 font-mono text-[9.5px] transition',
                                            index === activeIndex ? 'bg-secondary font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        {artifact.fileName}
                                    </button>
                                ))}
                            </div>
                        )}

                        {activeArtifact === null ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 text-center">
                                <span className="grid size-9 place-items-center rounded-xl bg-secondary"><PanelLeft className="size-4 text-muted-foreground" /></span>
                                <p className="text-[11px] text-muted-foreground">Blok kode dari jawaban Lumara muncul di panel ini.</p>
                            </div>
                        ) : (
                            <div className="flex min-h-0 flex-1 flex-col">
                                <div className="flex items-start gap-2 border-b border-border px-4 py-3">
                                    <span className="mt-0.5 grid size-6 place-items-center rounded-md bg-violet-soft text-[9px] text-accent-foreground">▤</span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-[11px] font-semibold">{activeArtifact.fileName}</p>
                                        <p className="text-[9.5px] text-muted-foreground">Blok {activeIndex + 1} dari {artifacts.length} · Diperbarui baru saja</p>
                                    </div>
                                    <span className="pill shrink-0 bg-violet-soft px-2 py-0.5 text-[9px] text-accent-foreground">{activeArtifact.label}</span>
                                </div>

                                {panel === 'code' ? (
                                    <pre className="lumara-scroll min-h-0 flex-1 overflow-auto px-3 py-3 font-mono text-[10.5px] leading-[1.85]">
                                        {activeArtifact.code.split('\n').map((line, index) => (
                                            <div key={index} className="flex gap-3">
                                                <span className="w-5 shrink-0 select-none text-right text-muted-foreground/40">{index + 1}</span>
                                                <span className="whitespace-pre text-foreground/80">{line || ' '}</span>
                                            </div>
                                        ))}
                                    </pre>
                                ) : isHtmlArtifact(activeArtifact) ? (
                                    <iframe
                                        key={`${activeArtifact.fileName}-${activeIndex}`}
                                        title={`Pratinjau ${activeArtifact.fileName}`}
                                        sandbox="allow-scripts"
                                        srcDoc={htmlDocument(activeArtifact.code)}
                                        className="min-h-0 w-full flex-1 border-0 bg-white"
                                    />
                                ) : (
                                    <div className="lumara-scroll flex-1 overflow-y-auto px-4 py-4 text-[11.5px] leading-6 text-foreground/80">
                                        <p className="font-medium text-foreground">Ringkasan jawaban</p>
                                        <p className="mt-1.5 whitespace-pre-wrap">{lastMessage?.role === 'assistant' ? stripCode(lastMessage.content).slice(0, 1400) : 'Belum ada dokumen pada sesi ini.'}</p>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 text-[9.5px] text-muted-foreground">
                            <span>{activeArtifact ? `${activeArtifact.code.split('\n').length} baris` : 'Tidak ada berkas'}</span>
                            <span>UTF-8 · {activeArtifact?.label ?? 'Teks biasa'}</span>
                        </div>
                    </aside>
                )}
            </div>
        </>
    );
}

const COLLAPSE_LINE_LIMIT = 16;

function CodeCard({ language, code, live = false }: { language: string; code: string; live?: boolean }) {
    const [copied, setCopied] = useState(false);
    const [expanded, setExpanded] = useState(false);
    // Saat streaming, sorotan ditunda agar highlight.js tidak berjalan tiap token.
    const highlighted = useMemo(() => (live ? null : highlightCode(code, language)), [code, language, live]);
    const lineCount = code.split('\n').length;
    const collapsible = lineCount > COLLAPSE_LINE_LIMIT || code.length > 1200;
    const collapsed = collapsible && !expanded;

    const copy = async () => {
        const copied = await copyText(code);

        if (!copied) {
            toast.error('Gagal menyalin kode ke clipboard.');

            return;
        }

        setCopied(true);
        toast.success('Kode disalin ke clipboard.');
        window.setTimeout(() => setCopied(false), 1600);
    };

    return (
        <div className="lumara-code relative overflow-hidden rounded-[14px] bg-[#111114] text-[#e8e8ee]">
            <div className="flex items-center gap-2 px-3 py-2">
                <span className="size-2 rounded-full bg-[#ff5f57]" />
                <span className="size-2 rounded-full bg-[#febc2e]" />
                <span className="size-2 rounded-full bg-[#28c840]" />
                <span className="ml-1 font-mono text-[10px] text-white/45">{fileNameFor(language)}</span>
                <button
                    type="button"
                    onClick={() => void copy()}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2 py-1 text-[9.5px] text-white/80 transition hover:bg-white/15"
                >
                    <Copy className="size-3" />
                    {copied ? 'Tersalin' : 'Salin Kode'}
                </button>
            </div>
            <div className={cn('relative', collapsed && 'max-h-[240px] overflow-hidden')}>
                <pre className="lumara-scroll overflow-x-auto px-4 pb-4 pt-2 font-mono text-[11px] leading-[1.75] text-white/85">
                    {highlighted === null ? (
                        <code>{code}</code>
                    ) : (
                        <code dangerouslySetInnerHTML={{ __html: highlighted }} />
                    )}
                </pre>
                {collapsed && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#111114] to-transparent" />}
            </div>
            {collapsible && (
                <button
                    type="button"
                    onClick={() => setExpanded((current) => !current)}
                    className="flex w-full items-center justify-center gap-1.5 border-t border-white/10 bg-white/[0.04] py-1.5 text-[9.5px] text-white/70 transition hover:bg-white/10"
                >
                    {expanded ? (
                        <>
                            <ChevronUp className="size-3" /> Ringkas kode
                        </>
                    ) : (
                        <>
                            <ChevronDown className="size-3" /> Tampilkan semua {lineCount} baris
                        </>
                    )}
                </button>
            )}
        </div>
    );
}

function stripCode(content: string): string {
    return content.replace(/```[\s\S]*?```/g, '');
}

function collectArtifacts(messages: ChatMessage[]): { language: string; label: string; fileName: string; code: string }[] {
    return messages
        .filter((message) => message.role === 'assistant')
        .flatMap((message) => splitContent(message.content).filter((part) => part.type === 'code'))
        .map((part) => ({
            language: part.language,
            label: languageLabel(part.language),
            fileName: fileNameFor(part.language),
            code: part.content,
        }));
}

const languageMap: Record<string, { label: string; file: string }> = {
    php: { label: 'PHP 8.4', file: 'snippet.php' },
    python: { label: 'Python 3.11', file: 'main.py' },
    py: { label: 'Python 3.11', file: 'main.py' },
    javascript: { label: 'Node 22', file: 'index.js' },
    js: { label: 'Node 22', file: 'index.js' },
    typescript: { label: 'TypeScript 5', file: 'index.ts' },
    ts: { label: 'TypeScript 5', file: 'index.ts' },
    tsx: { label: 'React 19', file: 'component.tsx' },
    jsx: { label: 'React 19', file: 'component.jsx' },
    html: { label: 'HTML5', file: 'index.html' },
    htm: { label: 'HTML5', file: 'index.html' },
    css: { label: 'CSS', file: 'styles.css' },
    scss: { label: 'SCSS', file: 'styles.scss' },
    json: { label: 'JSON', file: 'data.json' },
    markdown: { label: 'Markdown', file: 'catatan.md' },
    md: { label: 'Markdown', file: 'catatan.md' },
    xml: { label: 'XML', file: 'dokumen.xml' },
    yaml: { label: 'YAML', file: 'konfigurasi.yaml' },
    yml: { label: 'YAML', file: 'konfigurasi.yaml' },
    sql: { label: 'PostgreSQL', file: 'query.sql' },
    bash: { label: 'Bash', file: 'script.sh' },
    sh: { label: 'Bash', file: 'script.sh' },
    vue: { label: 'Vue 3', file: 'component.vue' },
    svelte: { label: 'Svelte 5', file: 'component.svelte' },
    go: { label: 'Go', file: 'main.go' },
    rust: { label: 'Rust', file: 'main.rs' },
    java: { label: 'Java', file: 'Main.java' },
    ruby: { label: 'Ruby', file: 'main.rb' },
    csharp: { label: 'C#', file: 'Program.cs' },
};

function languageLabel(language: string): string {
    return languageMap[language]?.label ?? (language === 'kode' ? 'Teks biasa' : language.toUpperCase());
}

function fileNameFor(language: string): string {
    return languageMap[language]?.file ?? 'snippet.txt';
}

function extFor(language: string): string {
    const file = fileNameFor(language);
    return file.split('.').pop() ?? 'txt';
}

function downloadText(fileName: string, text: string): void {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
}

function formatTokens(value: number): string {
    return new Intl.NumberFormat('id-ID').format(value);
}
