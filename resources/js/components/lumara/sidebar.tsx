import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    Clock,
    Folder,
    LayoutGrid,
    LogOut,
    Palette,
    PanelLeft,
    Sparkles,
    Star,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { LumaraLogo } from '@/components/lumara/logo';
import { cn } from '@/lib/utils';
import type { LumaraUser, WorkspaceSummary } from '@/types/lumara';

type NavEntry = { label: string; href: string; icon: LucideIcon };

const createItems: NavEntry[] = [
    { label: 'Teks ke gambar', href: '/buat/teks-ke-gambar', icon: Sparkles },
    { label: 'Sketsa ke gambar', href: '/buat/sketsa-ke-gambar', icon: Palette },
];

const mainItems: NavEntry[] = [
    { label: 'Beranda', href: '/dashboard', icon: LayoutGrid },
    { label: 'Proyek', href: '/proyek', icon: Folder },
    { label: 'Galeri', href: '/galeri', icon: LayoutGrid },
    { label: 'Favorit', href: '/favorit', icon: Star },
    { label: 'Riwayat', href: '/riwayat', icon: Clock },
];

export function LumaraSidebar({ onNavigate }: { onNavigate?: () => void }) {
    const page = usePage<{ auth: { user: LumaraUser }; workspace: WorkspaceSummary | null }>();
    const user = page.props.auth.user;
    const workspace = page.props.workspace;
    const currentUrl = page.url;

    const isActive = (href: string) => currentUrl === href || currentUrl.startsWith(`${href}/`);

    return (
        <aside className="flex h-full w-[272px] shrink-0 flex-col border-r border-border bg-sidebar px-4 py-5">
            <Link href="/dashboard" onClick={onNavigate} className="px-1">
                <LumaraLogo />
            </Link>

            <div className="relative mt-4 rounded-xl border border-border bg-card px-3.5 py-3">
                <p className="text-[12px] font-semibold">Welcome Back, {user.name.split(' ')[0]}</p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                    Login terakhir: {user.last_seen_at ?? 'hari ini'}
                </p>
                <span className="absolute right-3.5 top-3.5 size-2 rounded-full bg-emerald-500" />
            </div>

            <nav className="lumara-scroll mt-5 flex-1 overflow-y-auto pb-3">
                <GroupLabel>Buat</GroupLabel>
                <div className="mt-1.5 space-y-0.5">
                    {createItems.map((item) => (
                        <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={onNavigate} />
                    ))}
                </div>

                <GroupLabel className="mt-5">Utama</GroupLabel>
                <div className="mt-1.5 space-y-0.5">
                    {mainItems.map((item) => (
                        <NavLink key={item.href} item={item} active={isActive(item.href)} onNavigate={onNavigate} />
                    ))}
                </div>
            </nav>

            <div className="space-y-2.5">
                <Link
                    href="/settings/langganan"
                    onClick={onNavigate}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-gradient-to-br from-violet-soft/70 via-card to-card px-3 py-2.5"
                >
                    <span className="min-w-0">
                        <span className="block truncate text-[11px] font-semibold">Tingkatkan ke Pro</span>
                        <span className="block truncate text-[10px] text-muted-foreground">Akses model kilat</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-violet px-2.5 py-1 text-[10px] font-semibold text-white">Upgrade</span>
                </Link>

                <div className="flex items-center justify-between px-1">
                    <button
                        type="button"
                        onClick={() => router.post('/logout')}
                        className="inline-flex items-center gap-2 py-1 text-[11.5px] text-muted-foreground transition hover:text-foreground"
                    >
                        <LogOut className="size-3.5" />
                        Keluar Sesi
                    </button>
                    <button
                        type="button"
                        onClick={() => router.visit('/chat')}
                        className="grid size-7 place-items-center rounded-lg border border-border text-muted-foreground transition hover:text-foreground"
                        aria-label="Buka percakapan"
                        title="Buka percakapan"
                    >
                        <PanelLeft className="size-3.5" />
                    </button>
                </div>
            </div>
        </aside>
    );
}

function GroupLabel({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <p className={cn('px-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80', className)}>
            {children}
        </p>
    );
}

function NavLink({ item, active, onNavigate }: { item: NavEntry; active: boolean; onNavigate?: () => void }) {
    const Icon = item.icon;

    return (
        <Link
            href={item.href}
            onClick={onNavigate}
            className={cn(
                'flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium transition',
                active
                    ? 'bg-ink text-white shadow-sm dark:bg-white dark:text-ink'
                    : 'text-foreground/75 hover:bg-secondary hover:text-foreground',
            )}
        >
            <Icon className="size-[15px]" />
            {item.label}
            {active && item.href === '/proyek' && <ArrowUpRight className="ml-auto size-3 opacity-60" />}
        </Link>
    );
}
