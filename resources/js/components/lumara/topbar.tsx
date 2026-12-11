import { Link, router, usePage } from '@inertiajs/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, ChevronDown, Menu, Search, Settings, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { LumaraMark } from '@/components/lumara/logo';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import type { LumaraUser } from '@/types/lumara';

type NotificationPayload = {
    notifications: { id: string; title: string; body: string; created_at: string | null; read_at: string | null }[];
    unread: number;
};

export function LumaraTopbar({ onOpenMenu }: { onOpenMenu?: () => void }) {
    const page = usePage<{ auth: { user: LumaraUser }; unreadNotifications: number }>();
    const user = page.props.auth.user;
    const [open, setOpen] = useState(false);
    const [marking, setMarking] = useState(false);
    const searchRef = useRef<HTMLInputElement>(null);
    const unread = page.props.unreadNotifications ?? 0;
    const queryClient = useQueryClient();

    const markAllRead = async () => {
        setMarking(true);

        try {
            await api.post('/api/notifikasi/read', {});
            await queryClient.invalidateQueries({ queryKey: ['notifications'] });
            router.reload({ only: ['unreadNotifications'] });
        } catch {
            toast.error('Gagal menandai notifikasi sebagai dibaca.');
        } finally {
            setMarking(false);
        }
    };

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') {
                return;
            }

            if (document.documentElement.dataset.quickLauncher !== 'true') {
                return;
            }

            event.preventDefault();
            searchRef.current?.focus();
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const notifications = useQuery({
        queryKey: ['notifications'],
        queryFn: () => api.get<NotificationPayload>('/api/notifikasi'),
        enabled: open,
    });

    return (
        <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur lg:px-7">
            <button
                type="button"
                onClick={onOpenMenu}
                className="grid size-10 place-items-center rounded-xl border border-border bg-card lg:hidden"
                aria-label="Buka menu"
            >
                <Menu className="size-4" />
            </button>

            <Link href="/dashboard" className="lg:hidden">
                <LumaraMark className="size-9" />
            </Link>

            <form
                className="hidden flex-1 md:block"
                onSubmit={(event) => {
                    event.preventDefault();
                    const value = new FormData(event.currentTarget).get('q')?.toString() ?? '';
                    window.location.href = `/riwayat?q=${encodeURIComponent(value)}`;
                }}
            >
                <div className="relative max-w-[440px]">
                    <Sparkles className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-violet/70" />
                    <input
                        ref={searchRef}
                        name="q"
                        placeholder="Cari proyek, prompt, atau aset... (⌘K)"
                        className="h-10 w-full rounded-xl border border-border bg-card pl-11 pr-14 text-[12.5px] outline-none transition focus:border-violet/40 focus:ring-2 focus:ring-violet/10"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-border bg-secondary/60 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        ⌘K
                    </span>
                </div>
            </form>

            <div className="ml-auto flex items-center gap-2">
                <DropdownMenu open={open} onOpenChange={setOpen}>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            className="relative grid size-10 place-items-center rounded-full border border-border bg-card text-foreground/70 transition hover:text-foreground"
                            aria-label="Notifikasi"
                        >
                            <Bell className="size-4" />
                            {unread > 0 && (
                                <span className="absolute -right-0.5 -top-0.5 grid min-w-[16px] place-items-center rounded-full bg-rose px-1 text-[9px] font-semibold text-destructive">
                                    {unread}
                                </span>
                            )}
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-80 rounded-2xl p-2">
                        <DropdownMenuLabel className="px-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                            Notifikasi
                        </DropdownMenuLabel>
                        {unread > 0 && (
                            <DropdownMenuItem
                                disabled={marking}
                                onSelect={() => void markAllRead()}
                                className="justify-center rounded-xl text-[11px] font-medium text-accent-foreground"
                            >
                                {marking ? 'Menandai...' : 'Tandai semua dibaca'}
                            </DropdownMenuItem>
                        )}
                        {(notifications.data?.notifications ?? []).length === 0 && (
                            <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                                {notifications.isLoading ? 'Memuat...' : 'Belum ada notifikasi baru.'}
                            </p>
                        )}
                        {(notifications.data?.notifications ?? []).map((item) => (
                            <DropdownMenuItem key={item.id} className="flex flex-col items-start gap-1 rounded-xl px-2 py-2">
                                <span className="text-[12.5px] font-medium">{item.title}</span>
                                <span className="text-[11px] text-muted-foreground">{item.body}</span>
                                <span className="text-[10px] text-muted-foreground/70">{item.created_at}</span>
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>

                <Link
                    href="/settings/preferensi"
                    className="grid size-10 place-items-center rounded-full border border-border bg-card text-foreground/70 transition hover:text-foreground"
                    aria-label="Pengaturan"
                >
                    <Settings className="size-4" />
                </Link>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button type="button" className="flex items-center gap-2 rounded-full pl-1 transition hover:opacity-90">
                            <span className="grid size-9 place-items-center rounded-full bg-violet-soft text-[11px] font-semibold text-accent-foreground">
                                {user.initials}
                            </span>
                            <span className="hidden text-left leading-tight sm:block">
                                <span className="block text-[12px] font-semibold">{user.name}</span>
                                <span className="block text-[10px] text-muted-foreground">{user.headline ?? 'Kreator Pro'}</span>
                            </span>
                            <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56 rounded-2xl">
                        <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                            <Link href="/settings/profile">Profil saya</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link href="/settings/provider">Provider AI</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link href="/settings/langganan">Langganan & tagihan</Link>
                        </DropdownMenuItem>
                        {user.role === 'admin' && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link href="/admin">Lumara Control</Link>
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
