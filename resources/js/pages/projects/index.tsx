import { Head, Link } from '@inertiajs/react';
import { ChevronDown, FolderPlus, LayoutGrid, List, MessageSquare, MoreVertical, Search, Sparkles, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ProjectRecord } from '@/types/lumara';

const statusTint: Record<string, string> = {
    active: 'bg-mint text-emerald-700',
    waiting: 'bg-peach text-amber-700',
    archived: 'bg-secondary text-muted-foreground',
};

const statusLabel: Record<string, string> = {
    active: 'Aktif',
    waiting: 'Menunggu',
    archived: 'Diarsipkan',
};

const projectTints = ['bg-violet-soft', 'bg-mint', 'bg-peach', 'bg-sky'];

export default function ProjectsIndex({ projects }: { projects: ProjectRecord[] }) {
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');
    const [dense, setDense] = useState(false);
    const [creating, setCreating] = useState(false);

    const counts = {
        all: projects.length,
        active: projects.filter((project) => project.status === 'active').length,
        waiting: projects.filter((project) => project.status === 'waiting').length,
        archived: projects.filter((project) => project.status === 'archived').length,
    };

    const visible = useMemo(
        () =>
            projects.filter((project) => {
                const matchStatus = filter === 'all' || project.status === filter;
                const matchQuery = query === '' || project.name.toLowerCase().includes(query.toLowerCase());

                return matchStatus && matchQuery;
            }),
        [filter, projects, query],
    );

    const createProject = async () => {
        const name = window.prompt('Nama proyek baru');

        if (!name) {
            return;
        }

        setCreating(true);

        try {
            await api.post('/proyek', { name });
            toast.success('Proyek dibuat.');
            window.location.reload();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Gagal membuat proyek.');
        } finally {
            setCreating(false);
        }
    };

    return (
        <>
            <Head title="Proyek" />
            <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-[30px] font-semibold tracking-[-0.035em] lg:text-[36px]">Proyek</h1>
                            <span className="rounded-full bg-violet-soft px-2.5 py-1 text-[10px] font-medium text-accent-foreground">{counts.all} Ruang Kerja</span>
                        </div>
                        <p className="mt-1.5 max-w-md text-[12.5px] leading-6 text-muted-foreground">
                            Kelola, kelompokkan ide, chat AI, dan aset gambar dalam satu ruang kerja terstruktur.
                        </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    placeholder="Cari proyek..."
                                    className="h-9 w-52 rounded-xl border border-border bg-card pl-9 pr-11 text-[11px] outline-none focus:border-violet/40"
                                />
                                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border px-1 text-[9px] text-muted-foreground">⌘K</span>
                            </div>
                            <div className="flex items-center gap-0.5 rounded-lg border border-border bg-card p-0.5">
                                <button type="button" onClick={() => setDense(false)} className={cn('grid size-7 place-items-center rounded-md', !dense && 'bg-secondary')} aria-label="Grid">
                                    <LayoutGrid className="size-3.5" />
                                </button>
                                <button type="button" onClick={() => setDense(true)} className={cn('grid size-7 place-items-center rounded-md', dense && 'bg-secondary')} aria-label="List">
                                    <List className="size-3.5" />
                                </button>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => void createProject()}
                            disabled={creating}
                            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[12px] font-medium text-white transition hover:bg-ink/90 disabled:opacity-50 dark:bg-white dark:text-ink"
                        >
                            <FolderPlus className="size-3.5" />
                            Proyek baru
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { key: 'all', label: 'Semua Proyek', count: counts.all },
                            { key: 'active', label: 'Aktif', count: counts.active },
                            { key: 'waiting', label: 'Menunggu', count: counts.waiting },
                            { key: 'archived', label: 'Diarsipkan', count: counts.archived },
                        ].map((option, index) => (
                            <button
                                key={option.key}
                                type="button"
                                onClick={() => setFilter(option.key)}
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] transition',
                                    filter === option.key ? 'bg-ink font-medium text-white dark:bg-white dark:text-ink' : 'bg-card text-foreground/70 ring-1 ring-border hover:text-foreground',
                                )}
                            >
                                {option.label}
                                {index > 0 && <span className={cn('rounded px-1 text-[9px]', filter === option.key ? 'bg-white/15' : 'bg-secondary')}>{option.count}</span>}
                                {index === 0 && <span className={cn('text-[9px]', filter === option.key ? 'text-white/60' : 'text-muted-foreground')}>{option.count}</span>}
                            </button>
                        ))}
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-1.5 text-[10.5px] ring-1 ring-border">
                            <span className="text-muted-foreground">Urutkan:</span>
                            Terakhir diperbarui
                            <ChevronDown className="size-3 text-muted-foreground" />
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-card px-2.5 py-1.5 text-[10.5px] ring-1 ring-border">
                            <span className="text-muted-foreground">Kategori:</span>
                            Semua
                            <ChevronDown className="size-3 text-muted-foreground" />
                        </span>
                    </div>
                </div>

                {visible.length === 0 ? (
                    <div className="flex min-h-[280px] flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-border bg-card/60 text-center">
                        <span className="grid size-11 place-items-center rounded-xl bg-secondary"><Sparkles className="size-4 text-muted-foreground" /></span>
                        <p className="text-[12.5px] font-medium">Belum ada proyek pada filter ini</p>
                        <p className="max-w-xs text-[11px] text-muted-foreground">Ubah filter atau buat ruang kerja baru untuk mengelompokkan percakapan dan aset.</p>
                    </div>
                ) : (
                    <div className={cn('gap-3', dense ? 'flex flex-col' : 'grid md:grid-cols-2 xl:grid-cols-3')}>
                        {visible.map((project, index) => (
                            <Link
                                key={project.id}
                                href={`/proyek/${project.id}`}
                                className={cn(
                                    'group rounded-[18px] border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-40px_rgba(17,17,19,0.6)]',
                                    dense && 'flex items-center gap-4',
                                )}
                            >
                                <div className={cn('flex items-start gap-3', dense && 'flex-1')}>
                                    <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', projectTints[index % 4])}>
                                        <Sparkles className="size-4 text-foreground/60" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-[14px] font-semibold leading-snug">{project.name}</p>
                                        <p className="mt-0.5 text-[10px] text-muted-foreground">{project.category ?? 'Umum'}</p>
                                    </div>
                                    <span className={cn('ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-medium', statusTint[project.status] ?? statusTint.active)}>
                                        <span className={cn('size-1 rounded-full', project.status === 'waiting' ? 'bg-amber-500' : project.status === 'archived' ? 'bg-muted-foreground' : 'bg-emerald-500')} />
                                        {statusLabel[project.status] ?? project.status}
                                    </span>
                                </div>

                                <p className={cn('mt-2.5 text-[11.5px] leading-relaxed text-muted-foreground', dense ? 'hidden' : 'line-clamp-2')}>
                                    {project.description ?? 'Belum ada deskripsi untuk ruang kerja ini.'}
                                </p>

                                {!dense && (
                                    <div className="mt-3 flex gap-1.5">
                                        {[0, 1].map((slot) => (
                                            <div key={slot} className="h-14 flex-1 rounded-lg bg-gradient-to-br from-secondary via-sand to-violet-soft/70" />
                                        ))}
                                        <div className="grid h-14 flex-1 place-items-center rounded-lg border border-dashed border-border bg-background text-[9px] text-muted-foreground">
                                            {project.conversations_count > 0 ? `${project.conversations_count} chat` : 'Kosong'}
                                        </div>
                                    </div>
                                )}

                                <div className={cn('mt-3 flex items-center gap-3 border-t border-border pt-2.5 text-[9.5px] text-muted-foreground', dense && 'mt-0 border-0 pt-0')}>
                                    <span className="inline-flex items-center gap-1"><MessageSquare className="size-3" />{project.conversations_count}</span>
                                    <span className="inline-flex items-center gap-1"><Sparkles className="size-3" />{project.generations_count}</span>
                                    <span>{project.updated_at ?? 'baru saja'}</span>
                                    <MoreVertical className="ml-auto size-3.5" />
                                </div>
                            </Link>
                        ))}
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex items-center gap-2 text-[10.5px] font-medium">
                        <List className="size-3.5 text-muted-foreground" />
                        Pratinjau Status Ruang Kerja
                        <span className="rounded bg-secondary px-1.5 py-0.5 text-[9px] text-muted-foreground">Simulasi UI</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        {['Normal', 'Skeleton Loading', 'State Kosong'].map((option, index) => (
                            <button
                                key={option}
                                type="button"
                                onClick={() => toast.info(`Pratinjau ${option} tersedia pada versi berikutnya.`)}
                                className={cn('rounded-full px-2.5 py-1 text-[10px]', index === 0 ? 'bg-ink font-medium text-white dark:bg-white dark:text-ink' : 'bg-card text-muted-foreground ring-1 ring-border')}
                            >
                                {option}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-[18px] bg-gradient-to-r from-violet-soft via-card to-sky/60 px-4 py-3.5">
                    <span className="grid size-9 place-items-center rounded-xl bg-violet text-white">
                        <Zap className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-semibold">Tips Efisiensi Lumara AI</p>
                        <p className="text-[10.5px] leading-5 text-muted-foreground">
                            Tautkan sesi chat langsung ke dalam kanvas gambar melalui menu proyek untuk menjaga konteks prompt tetap utuh.
                        </p>
                    </div>
                    <button type="button" className="rounded-full bg-card px-3 py-1.5 text-[10.5px] font-medium ring-1 ring-border">
                        Pelajari Pintasan
                    </button>
                </div>
            </div>
        </>
    );
}
