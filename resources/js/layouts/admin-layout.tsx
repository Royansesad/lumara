import { Link, router, usePage } from '@inertiajs/react';
import { Bell, Menu, Moon, Search, Settings, Sun } from 'lucide-react';
import { useState } from 'react';
import type { PropsWithChildren } from 'react';
import { AdminSidebar } from '@/components/lumara/admin-sidebar';
import { LumaraMark } from '@/components/lumara/logo';
import { useAppearance } from '@/hooks/use-appearance';
import type { LumaraUser } from '@/types/lumara';

export default function AdminLayout({ children }: PropsWithChildren) {
    const page = usePage<{ auth: { user: LumaraUser } }>();
    const user = page.props.auth.user;
    const { appearance, updateAppearance } = useAppearance();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [search, setSearch] = useState('');

    return (
        <div className="admin-shell h-dvh overflow-hidden bg-[#ececee] p-2 lg:p-3 dark:bg-[#08080a]">
            <div className="mx-auto flex h-full max-w-[1560px] overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_30px_80px_-60px_rgba(17,17,19,0.5)]">
                <div className="hidden lg:block">
                    <AdminSidebar />
                </div>

                <div className="flex min-w-0 flex-1 flex-col">
                    <header className="flex h-[62px] shrink-0 items-center gap-3 border-b border-border px-4 lg:px-6">
                        <button type="button" onClick={() => setMobileOpen(true)} className="grid size-9 place-items-center rounded-xl border border-border lg:hidden" aria-label="Buka menu">
                            <Menu className="size-4" />
                        </button>
                        <Link href="/admin" className="lg:hidden"><LumaraMark className="size-8" /></Link>

                        <div className="hidden flex-1 justify-center md:flex">
                            <form
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    const term = search.trim();

                                    if (term !== '') {
                                        router.get('/admin/permintaan', { q: term });
                                    }
                                }}
                                className="relative w-full max-w-[420px]"
                            >
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Cari model, permintaan, atau dokumen..."
                                    className="h-9 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-[11.5px] outline-none focus:border-violet/40"
                                />
                            </form>
                        </div>

                        <div className="ml-auto flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => updateAppearance(appearance === 'dark' ? 'light' : 'dark')}
                                className="grid size-9 place-items-center rounded-full border border-border bg-card text-foreground/70"
                                aria-label="Ganti tema"
                            >
                                {appearance === 'dark' ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
                            </button>
                            <Link href="/admin/permintaan" className="relative grid size-9 place-items-center rounded-full border border-border bg-card text-foreground/70" aria-label="Aktivitas">
                                <Bell className="size-3.5" />
                                <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-amber-400 ring-2 ring-card" />
                            </Link>
                            <Link href="/admin/pengaturan" className="grid size-9 place-items-center rounded-full border border-border bg-card text-foreground/70" aria-label="Pengaturan">
                                <Settings className="size-3.5" />
                            </Link>
                            <span className="ml-1 grid size-8 place-items-center rounded-full bg-violet-soft text-[10px] font-semibold text-accent-foreground">{user.initials}</span>
                        </div>
                    </header>

                    <main scroll-region="" className="min-h-0 flex-1 overflow-y-auto px-4 py-5 lg:px-7 lg:py-6">
                        {children}
                    </main>
                </div>
            </div>

            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <button type="button" aria-label="Tutup menu" className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
                    <div className="relative h-full w-[228px]">
                        <AdminSidebar onNavigate={() => setMobileOpen(false)} />
                    </div>
                </div>
            )}
        </div>
    );
}
