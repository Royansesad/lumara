import { Head, Link, router } from '@inertiajs/react';
import { MessageSquarePlus, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Composer } from '@/components/lumara/composer';
import { PageHeader } from '@/components/lumara/page-header';
import { SectionCard } from '@/components/lumara/section-card';
import { api } from '@/lib/api';
import type { ConversationSummary, ModelOption } from '@/types/lumara';

export default function ChatIndex({
    conversations,
    providerReady,
    prompts,
    catalog,
    defaultModel,
}: {
    conversations: ConversationSummary[];
    providerReady: boolean;
    prompts: { id: number; title: string; body: string; mode: string }[];
    catalog: ModelOption[];
    defaultModel: string;
    modes: Record<string, { label: string; hint: string }>;
}) {
    const [busy, setBusy] = useState(false);

    const create = async (prompt: string, mode = 'menulis', model?: string) => {
        setBusy(true);

        try {
            const result = await api.post<{ uuid: string }>('/chat', { prompt, mode, model });
            router.visit(`/chat/${result.uuid}`);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal memulai percakapan.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <Head title="Percakapan" />
            <div className="space-y-4">
                <PageHeader
                    eyebrow={<><Sparkles className="size-3.5" />Studio percakapan</>}
                    title="Ngobrol dengan model pilihan Anda"
                    description="Setiap percakapan menyimpan konteks, model, dan biaya tokennya sendiri."
                />

                {!providerReady && (
                    <div className="rounded-[14px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-900">
                        Provider AI belum terhubung.{' '}
                        <Link href="/settings/provider" className="font-semibold underline">Hubungkan sekarang</Link>{' '}
                        agar jawaban bisa di-stream langsung.
                    </div>
                )}

                <Composer
                    busy={busy}
                    autoFocus
                    models={catalog}
                    defaultModel={defaultModel}
                    onSubmit={(prompt, mode, model) => void create(prompt, mode, model)}
                />

                <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
                    <SectionCard title="Percakapan terakhir" description="Lanjutkan dari titik terakhir.">
                        <div className="divide-y divide-border/60">
                            {conversations.length === 0 && (
                                <p className="py-8 text-center text-xs text-muted-foreground">Belum ada percakapan.</p>
                            )}
                            {conversations.map((conversation) => (
                                <Link key={conversation.uuid} href={`/chat/${conversation.uuid}`} className="flex items-center justify-between gap-3 rounded-lg px-1 py-2.5 transition hover:bg-secondary/50">
                                    <div className="min-w-0">
                                        <p className="truncate text-[13px] font-medium">{conversation.title}</p>
                                        <p className="text-[11px] text-muted-foreground">{conversation.mode} · {conversation.tokens} token</p>
                                    </div>
                                    <MessageSquarePlus className="size-4 shrink-0 text-muted-foreground" />
                                </Link>
                            ))}
                        </div>
                    </SectionCard>

                    <SectionCard title="Pustaka prompt" description="Mulai cepat dengan template populer.">
                        <div className="space-y-2">
                            {prompts.map((prompt) => (
                                <button
                                    key={prompt.id}
                                    type="button"
                                    onClick={() => void create(prompt.body, prompt.mode)}
                                    className="w-full rounded-xl bg-secondary/60 px-3 py-2.5 text-left text-[12px] transition hover:bg-secondary"
                                >
                                    <span className="block font-medium">{prompt.title}</span>
                                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{prompt.body}</span>
                                </button>
                            ))}
                        </div>
                    </SectionCard>
                </div>
            </div>
        </>
    );
}
