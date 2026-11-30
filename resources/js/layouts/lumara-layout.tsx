import { useState } from 'react';
import type { PropsWithChildren } from 'react';
import { LumaraSidebar } from '@/components/lumara/sidebar';
import { LumaraTopbar } from '@/components/lumara/topbar';

export default function LumaraLayout({ children }: PropsWithChildren) {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="min-h-screen bg-background text-foreground">
            <div className="fixed inset-y-0 left-0 z-40 hidden lg:block">
                <LumaraSidebar />
            </div>

            <div className="lg:pl-[272px]">
                <LumaraTopbar onOpenMenu={() => setMobileOpen(true)} />
                <main className="mx-auto w-full max-w-[1400px] px-4 pb-12 pt-6 lg:px-9 lg:pt-7">
                    {children}
                </main>
            </div>

            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <button
                        type="button"
                        aria-label="Tutup menu"
                        className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
                        onClick={() => setMobileOpen(false)}
                    />
                    <div className="relative h-full w-[272px]">
                        <LumaraSidebar onNavigate={() => setMobileOpen(false)} />
                    </div>
                </div>
            )}
        </div>
    );
}
