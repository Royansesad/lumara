import { cn } from '@/lib/utils';

export function LumaraMark({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                'inline-flex size-9 shrink-0 items-center justify-center rounded-[13px] bg-ink text-white dark:bg-white dark:text-ink',
                className,
            )}
        >
            <svg viewBox="0 0 24 24" fill="none" className="size-[18px]">
                <path d="M13.4 2.6l1.5 4.4 4.4 1.5-4.4 1.5-1.5 4.4-1.5-4.4L7.5 8.5l4.4-1.5 1.5-4.4Z" fill="currentColor" />
                <path d="M7 13.2l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1 1-2.8Z" fill="currentColor" opacity="0.7" />
                <circle cx="17.6" cy="17.4" r="1.6" fill="currentColor" opacity="0.55" />
            </svg>
        </span>
    );
}

export function LumaraLogo({ subtitle = 'Control Center' }: { subtitle?: string }) {
    return (
        <div className="flex items-center gap-2.5">
            <LumaraMark />
            <div className="leading-tight">
                <p className="text-[17px] font-semibold tracking-tight">Lumara</p>
                <p className="text-[10px] font-medium text-muted-foreground">{subtitle}</p>
            </div>
        </div>
    );
}
