import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import { EmptyState } from '@/components/lumara/empty-state';
import { PageHeader } from '@/components/lumara/page-header';
import { SectionCard } from '@/components/lumara/section-card';
import type { ProjectRecord } from '@/types/lumara';

export default function ProjectShow({
    project,
    conversations,
}: {
    project: ProjectRecord;
    conversations: { uuid: string; title: string; mode: string; updated_at: string | null }[];
}) {
    return (
        <>
            <Head title={project.name} />
            <div className="space-y-4">
                <p className="text-[10.5px] text-muted-foreground">
                    <Link href="/proyek" className="hover:text-foreground">Proyek</Link>
                    <span className="mx-1 text-border">›</span>
                    <span className="text-foreground/80">{project.name}</span>
                </p>

                <Link href="/proyek" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-[10.5px] text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="size-3" />
                    Semua proyek
                </Link>

                <PageHeader
                    eyebrow={<span className="pill bg-mint text-emerald-700">{project.status}</span>}
                    title={project.name}
                    description={project.description ?? 'Belum ada deskripsi proyek.'}
                />

                <div className="grid gap-2.5 sm:grid-cols-3">
                    <div className="rounded-[16px] bg-violet-soft p-4"><p className="text-[10.5px] font-medium text-foreground/60">Percakapan</p><p className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.03em]">{project.conversations_count}</p></div>
                    <div className="rounded-[16px] bg-sky p-4"><p className="text-[10.5px] font-medium text-foreground/60">Aset visual</p><p className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.03em]">{project.generations_count}</p></div>
                    <div className="rounded-[16px] bg-peach p-4"><p className="text-[10.5px] font-medium text-foreground/60">Kategori</p><p className="mt-2 text-[13px] font-medium">{project.category ?? 'Umum'}</p></div>
                </div>

                <SectionCard title="Percakapan dalam proyek" description="Konteks proyek otomatis dipakai saat melanjutkan percakapan.">
                    {conversations.length === 0 ? (
                        <EmptyState icon={MessageSquare} title="Belum ada percakapan" description="Mulai percakapan baru dari halaman chat." />
                    ) : (
                        <div className="divide-y divide-border/60">
                            {conversations.map((conversation) => (
                                <Link key={conversation.uuid} href={`/chat/${conversation.uuid}`} className="flex items-center justify-between gap-3 rounded-lg px-1 py-2.5 transition hover:bg-secondary/50">
                                    <div className="min-w-0">
                                        <p className="truncate text-[13px] font-medium">{conversation.title}</p>
                                        <p className="text-[11px] text-muted-foreground">{conversation.mode} · {conversation.updated_at ?? '-'}</p>
                                    </div>
                                    <MessageSquare className="size-4 text-muted-foreground" />
                                </Link>
                            ))}
                        </div>
                    )}
                </SectionCard>
            </div>
        </>
    );
}
