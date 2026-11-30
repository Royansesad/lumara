import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    ChevronRight,
    Clock,
    Code2,
    GraduationCap,
    Mail,
    Palette,
    PenLine,
    Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Composer } from '@/components/lumara/composer';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ModelOption } from '@/types/lumara';
import { usePage } from '@inertiajs/react';

type Mode = {
    key: string;
    title: string;
    description: string;
    chip: string;
    icon: LucideIcon;
    tint: string;
    accent: string;
};

const modes: Mode[] = [
    {
        key: 'menulis',
        title: 'Menulis & Redaksi',
        description: 'Buat draf artikel, salinan iklan, dan rangkuman...',
        chip: '12 template',
        icon: PenLine,
        tint: 'bg-violet-soft',
        accent: 'text-accent-foreground',
    },
    {
        key: 'pemrograman',
        title: 'Pemrograman & Logika',
        description: 'Debug skrip, buat arsitektur data, dan generate fungsi.',
        chip: 'Multi-bahasa',
        icon: Code2,
        tint: 'bg-sky',
        accent: 'text-[#3b62c9]',
    },
    {
        key: 'edukasi',
        title: 'Edukasi & Belajar',
        description: 'Pahami konsep rumit, buat kuis, dan rencana studi.',
        chip: 'Tutor adaptif',
        icon: GraduationCap,
        tint: 'bg-mint',
        accent: 'text-emerald-700',
    },
    {
        key: 'gambar',
        title: 'Kreasi Gambar',
        description: 'Visualisasikan konsep via prompt teks dan sketsa...',
        chip: 'Studio visual',
        icon: Palette,
        tint: 'bg-peach',
        accent: 'text-amber-700',
    },
];

type RecentConversation = {
    uuid: string;
    title: string;
    mode: string;
    status: string;
    model_slug: string | null;
    updated_at: string | null;
};

type PromptTemplateItem = { id: number; title: string; body: string; mode: string };

const modeLabels: Record<string, string> = {
    menulis: 'Menulis',
    pemrograman: 'Pemrograman',
    edukasi: 'Edukasi',
    gambar: 'Kreasi Gambar',
};

function greeting(): string {
    const hour = new Date().getHours();

    if (hour < 11) {
        return 'Selamat pagi';
    }

    if (hour < 15) {
        return 'Selamat siang';
    }

    if (hour < 19) {
        return 'Selamat sore';
    }

    return 'Selamat malam';
}

export default function Dashboard({
    recentConversations,
    prompts,
    providerReady,
    catalog,
    defaultModel,
}: {
    summary: unknown;
    providerReady: boolean;
    recentConversations: RecentConversation[];
    projects: { id: number; name: string; status: string; category: string | null }[];
    prompts: PromptTemplateItem[];
    catalog: ModelOption[];
    defaultModel: string;
}) {
    const page = usePage<{ auth: { user: { name: string } } }>();
    const firstName = page.props.auth.user.name.split(' ')[0];
    const [busy, setBusy] = useState(false);

    const startChat = async (prompt: string, mode = 'menulis', model?: string) => {
        if (busy) {
            return;
        }

        setBusy(true);

        try {
            const result = await api.post<{ uuid: string }>('/chat', { prompt, mode, model });
            router.visit(`/chat/${result.uuid}`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memulai percakapan.');
            setBusy(false);
        }
    };

    return (
        <>
            <Head title="Beranda" />
            <div className="space-y-6">
                <div className="flex justify-center">
                    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-[11px] text-foreground/70">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        Pembaruan v2.6 aktif · Model Lumara Omni siap digunakan
                    </span>
                </div>

                <div className="mx-auto max-w-[760px] text-center">
                    <h1 className="text-[32px] font-semibold tracking-[-0.03em] text-foreground/90 lg:text-[40px]">
                        {greeting()}, {firstName}
                    </h1>
                    <p className="mt-2 text-[14px] text-muted-foreground">Tulis ide, kelola tugas, dan tetap fokus. Semua di satu tempat.</p>
                </div>

                {!providerReady && (
                    <div className="mx-auto flex max-w-[820px] flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12px] text-amber-900">
                        <span>Provider AI belum terhubung — chat akan gagal sampai kunci API ditambahkan.</span>
                        <Link href="/settings/provider" className="font-semibold underline">Hubungkan provider</Link>
                    </div>
                )}

                <Composer
                    className="mx-auto max-w-[820px]"
                    busy={busy}
                    prompts={prompts}
                    models={catalog}
                    defaultModel={defaultModel}
                    onSubmit={(prompt, mode, model) => void startChat(prompt, mode ?? 'menulis', model)}
                />

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {modes.map((mode) => (
                        <button
                            key={mode.key}
                            type="button"
                            onClick={() => router.visit(`/chat?mode=${mode.key}`)}
                            className="group relative overflow-hidden rounded-[20px] border border-border bg-card p-4 text-left transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-30px_rgba(17,17,19,0.4)]"
                        >
                            <mode.icon
                                className={cn('absolute -right-3 -top-2 size-20 rotate-6 opacity-[0.06]', mode.accent)}
                                strokeWidth={1}
                            />
                            <span className={cn('grid size-9 place-items-center rounded-xl', mode.tint)}>
                                <mode.icon className={cn('size-4', mode.accent)} />
                            </span>
                            <p className="mt-3 text-[15px] font-semibold leading-snug tracking-[-0.01em]">{mode.title}</p>
                            <p className="mt-1 min-h-[34px] text-[11.5px] leading-relaxed text-muted-foreground">{mode.description}</p>
                            <span className="mt-2 inline-flex rounded-full bg-secondary px-2 py-0.5 text-[9.5px] text-muted-foreground">
                                {mode.chip}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
                    <section>
                        <div className="mb-2.5 flex items-center justify-between">
                            <h2 className="flex items-center gap-2 text-[18px] font-semibold tracking-[-0.02em]">
                                <Clock className="size-4 text-foreground/60" />
                                Aktivitas Terakhir
                            </h2>
                            <Link href="/chat" className="text-[12px] font-medium text-accent-foreground hover:underline">Lihat Semua</Link>
                        </div>

                        <div className="space-y-2">
                            {recentConversations.length === 0 && (
                                <div className="rounded-[18px] border border-dashed border-border bg-card/60 px-4 py-8 text-center text-[12px] text-muted-foreground">
                                    Belum ada aktivitas. Mulai percakapan pertama Anda di atas.
                                </div>
                            )}
                            {recentConversations.map((conversation, index) => (
                                <Link key={conversation.uuid} href={`/chat/${conversation.uuid}`} className="flex items-center gap-3 rounded-[18px] border border-border bg-card px-4 py-3 transition hover:border-foreground/15">
                                    <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', index % 3 === 0 ? 'bg-violet-soft' : index % 3 === 1 ? 'bg-sky' : 'bg-peach')}>
                                        {index % 3 === 0 ? <PenLine className="size-4 text-accent-foreground" /> : index % 3 === 1 ? <Code2 className="size-4 text-[#3b62c9]" /> : <Palette className="size-4 text-amber-700" />}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-[13px] font-medium">{conversation.title}</span>
                                        <span className="block truncate text-[10.5px] text-muted-foreground">
                                            {conversation.model_slug ?? 'Model Lumara Flash'} · {modeLabels[conversation.mode] ?? conversation.mode} · {conversation.updated_at ?? 'baru saja'}
                                        </span>
                                    </span>
                                    <span className={cn('pill shrink-0 px-2 py-0.5 text-[9.5px]', conversation.status === 'draft' ? 'bg-secondary text-muted-foreground' : conversation.mode === 'gambar' ? 'bg-peach text-amber-700' : 'bg-sky text-[#3b62c9]')}>
                                        {conversation.status === 'draft' ? 'Draft' : conversation.mode === 'gambar' ? '4 Variasi' : 'Selesai'}
                                    </span>
                                    <ChevronRight className="size-4 shrink-0 text-muted-foreground/70" />
                                </Link>
                            ))}
                        </div>
                    </section>

                    <section className="rounded-[20px] border border-border bg-card p-5">
                        <div className="flex items-center justify-between">
                            <span className="rounded-full bg-violet-soft px-2.5 py-1 text-[10.5px] font-medium text-accent-foreground">Panduan Memulai</span>
                            <span className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
                                <span className="size-1.5 rounded-full bg-muted-foreground/40" />
                                Mode Normal
                            </span>
                        </div>
                        <h3 className="mt-3 text-[20px] font-semibold tracking-[-0.02em]">Mulai percakapan pertama Anda</h3>
                        <p className="mt-1.5 text-[12.5px] leading-6 text-muted-foreground">
                            Lumara dapat mengekstrak berkas PDF, menulis kode clean-architecture, atau merancang aset kampanye terjadu.
                        </p>

                        <div className="mt-4 space-y-2">
                            {prompts.slice(0, 2).map((prompt, index) => (
                                <button key={prompt.id} type="button" onClick={() => void startChat(prompt.body, prompt.mode)} className="flex w-full items-center gap-2 rounded-xl bg-secondary/70 px-3 py-2.5 text-left transition hover:bg-secondary">
                                    <span className="grid size-6 shrink-0 place-items-center rounded-md bg-card">
                                        {index === 0 ? <Mail className="size-3 text-[#3b62c9]" /> : <Code2 className="size-3 text-accent-foreground" />}
                                    </span>
                                    <span className="min-w-0 flex-1 truncate text-[11.5px] text-foreground/80">{prompt.title}</span>
                                    <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
                                </button>
                            ))}
                        </div>

                        <button type="button" onClick={() => void startChat(prompts[0]?.body ?? 'Beri saya tiga ide konten untuk minggu ini.', prompts[0]?.mode ?? 'menulis')} className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 text-[12.5px] font-medium text-white transition hover:bg-ink/90 dark:bg-white dark:text-ink">
                            Coba Prompt Populer
                            <Sparkles className="size-3.5" />
                        </button>
                    </section>
                </div>

                <div className="flex justify-center pt-2">
                    <Link href="/chat" className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground hover:text-foreground">
                        Buka semua percakapan
                        <ArrowRight className="size-3.5" />
                    </Link>
                </div>
            </div>
        </>
    );
}
