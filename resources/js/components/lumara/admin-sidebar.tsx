import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    BookOpen,
    Bot,
    CreditCard,
    Gauge,
    LifeBuoy,
    Plug,
    Plus,
    Settings2,
    ShieldCheck,
    Users,
    Workflow,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { LumaraMark } from '@/components/lumara/logo';
import { cn } from '@/lib/utils';
import type { WorkspaceSummary } from '@/types/lumara';

type Item = { label: string; href: string; icon: LucideIcon; badge?: string };

const groups: { label: string; items: Item[] }[] = [
    {
        label: 'Lumara',
        items: [
            { label: 'Dashboard', href: '/admin', icon: Gauge },
            { label: 'Model AI', href: '/admin/model', icon: Bot },
            { label: 'Permintaan & Biaya', href: '/admin/permintaan', icon: Activity },
            { label: 'Pengguna & Paket', href: '/admin/pengguna', icon: Users },
            { label: 'Penagihan', href: '/admin/penagihan', icon: CreditCard },
        ],
    },
    {
        label: 'Produk & Alat',
        items: [
            { label: 'Moderasi Prompt', href: '/admin/moderasi', icon: ShieldCheck },
            { label: 'Otomasi', href: '/admin/otomasi', icon: Workflow },
            { label: 'API Developer', href: '/admin/api-developer', icon: Plug },
        ],
    },
    {
        label: 'Lainnya',
        items: [
            { label: 'Dokumentasi', href: '/admin/dokumentasi', icon: BookOpen },
            { label: 'Bantuan Admin', href: '/admin/bantuan', icon: LifeBuoy },
        ],
    },
];

export function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
    const page = usePage<{ workspace: WorkspaceSummary | null }>();
    const workspace = page.props.workspace;
    const current = page.url;
    const percent = workspace?.percent ?? 0;

    const isActive = (href: string) => (href === '/admin' ? current === '/admin' : current.startsWith(href));

    return (
        <aside className="flex h-full w-[228px] shrink-0 flex-col border-r border-border bg-[#f8f8fa] px-3 py-4 dark:bg-[#101014]">
            <Link href="/admin" onClick={onNavigate} className="flex items-center gap-2 px-1">
                <LumaraMark className="size-7 rounded-[10px]" />
                <div className="leading-tight">
                    <p className="text-[13px] font-semibold tracking-tight">Lumara</p>
                    <p className="text-[8px] font-medium text-muted-foreground">Control Center</p>
                </div>
            </Link>

            <Link
                href="/chat"
                onClick={onNavigate}
                className="mt-4 flex items-center justify-center gap-1.5 rounded-xl bg-ink px-3 py-2 text-[11px] font-medium text-white transition hover:bg-ink/90 dark:bg-white dark:text-ink"
            >
                <Plus className="size-3.5" />
                Tindakan Baru
            </Link>

            <nav className="lumara-scroll mt-4 flex-1 space-y-4 overflow-y-auto pb-3">
                {groups.map((group) => (
                    <div key={group.label}>
                        <p className="px-2 text-[8px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">{group.label}</p>
                        <div className="mt-1 space-y-0.5">
                            {group.items.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={onNavigate}
                                    className={cn(
                                        'flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] transition',
                                        isActive(item.href) ? 'bg-card font-medium text-foreground shadow-[0_4px_14px_-10px_rgba(17,17,19,0.5)] ring-1 ring-border' : 'text-foreground/65 hover:bg-card/70 hover:text-foreground',
                                    )}
                                >
                                    <item.icon className="size-3.5" />
                                    <span className="truncate">{item.label}</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                ))}
            </nav>

            <div className="space-y-2">
                <Link
                    href="/admin/pengaturan"
                    onClick={onNavigate}
                    className={cn(
                        'flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] transition',
                        isActive('/admin/pengaturan') ? 'bg-card font-medium ring-1 ring-border' : 'text-foreground/65 hover:text-foreground',
                    )}
                >
                    <Settings2 className="size-3.5" />
                    Pengaturan & Peran
                </Link>

                <div className="rounded-xl border border-border bg-card p-2.5">
                    <div className="flex items-center justify-between text-[9px] font-medium">
                        <span className="truncate">{workspace?.plan.name ?? 'Enterprise'}</span>
                        <span className="text-accent-foreground">{percent}%</span>
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full rounded-full bg-violet" style={{ width: `${Math.min(100, percent)}%` }} />
                    </div>
                    <p className="mt-1.5 text-[8px] leading-3 text-muted-foreground">
                        {workspace ? `${Math.round(workspace.tokens_used / 1000)}rb / ${Math.round(workspace.token_limit / 1000)}rb token` : '816rb / 1.2jt token'}
                    </p>
                </div>

                <Link href="/dashboard" onClick={onNavigate} className="flex items-center justify-center rounded-lg border border-border bg-card py-1.5 text-[9.5px] text-muted-foreground transition hover:text-foreground">
                    Kembali ke workspace
                </Link>
            </div>
        </aside>
    );
}
