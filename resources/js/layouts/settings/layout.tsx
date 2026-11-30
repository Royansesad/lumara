import { Link, usePage } from '@inertiajs/react';
import { Bell, CreditCard, KeyRound, Palette, ShieldCheck, UserRound } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { cn } from '@/lib/utils';
import type { WorkspaceSummary } from '@/types/lumara';

const items = [
    { title: 'Profil', href: '/settings/profile', icon: UserRound },
    { title: 'Preferensi & Tampilan', href: '/settings/preferensi', icon: Palette },
    { title: 'Keamanan & Autentikasi', href: '/settings/keamanan', icon: ShieldCheck, badge: '2FA' },
    { title: 'Notifikasi & Email', href: '/settings/notifikasi', icon: Bell },
    { title: 'Provider AI', href: '/settings/provider', icon: KeyRound },
    { title: 'Langganan & Tagihan', href: '/settings/langganan', icon: CreditCard, badge: 'PRO' },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const page = usePage<{ url: string; workspace: WorkspaceSummary | null }>();
    const url = page.url;
    const workspace = page.props.workspace;
    const percent = workspace?.percent ?? 0;

    return (
        <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-[252px_minmax(0,1fr)]">
                <aside className="space-y-3">
                    <nav className="rounded-[16px] border border-border bg-card p-2" aria-label="Pengaturan">
                        {items.map((item) => {
                            const active = url.startsWith(item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={cn(
                                        'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[11.5px] transition',
                                        active ? 'bg-ink font-medium text-white shadow-sm dark:bg-white dark:text-ink' : 'text-foreground/70 hover:bg-secondary/70 hover:text-foreground',
                                    )}
                                >
                                    <item.icon className="size-3.5" />
                                    {item.title}
                                    {item.badge && (
                                        <span className={cn('ml-auto rounded-full px-1.5 py-0.5 text-[8px] font-semibold', active ? 'bg-white/15 text-white' : 'bg-violet-soft text-accent-foreground')}>
                                            {item.badge}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="rounded-[16px] border border-border bg-card p-3.5">
                        <div className="flex items-center justify-between">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Kuota AI</p>
                            <span className="text-[10px] font-semibold text-accent-foreground">{percent}%</span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                            <div className="h-full rounded-full bg-violet" style={{ width: `${Math.min(100, percent)}%` }} />
                        </div>
                        <p className="mt-2 text-[9.5px] leading-4 text-muted-foreground">
                            Reset otomatis pada {workspace?.plan.renews_at ?? 'awal bulan berikutnya'}.
                        </p>
                        <Link href="/settings/langganan" className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-secondary py-1.5 text-[10px] font-medium">
                            Top Up Kuota
                        </Link>
                    </div>

                    <div className="flex items-start gap-2 rounded-[16px] border border-border bg-card p-3">
                        <span className="mt-0.5 grid size-6 place-items-center rounded-lg bg-mint"><ShieldCheck className="size-3 text-emerald-700" /></span>
                        <p className="text-[9.5px] leading-4 text-muted-foreground">
                            <span className="block font-medium text-foreground">Sesi Enkripsi Aktif</span>
                            Data akun dan kunci API dienkripsi dengan APP_KEY Laravel.
                        </p>
                    </div>
                </aside>

                <div className="min-w-0 space-y-4">{children}</div>
            </div>
        </div>
    );
}
