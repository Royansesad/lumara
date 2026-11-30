import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const tints = {
    peach: 'bg-peach',
    lavender: 'bg-violet-soft',
    mint: 'bg-mint',
    sky: 'bg-sky',
    rose: 'bg-rose',
    sand: 'bg-sand',
    plain: 'bg-card',
} as const;

export function StatCard({
    label,
    value,
    note,
    icon: Icon,
    tint = 'plain',
    action,
    className,
    dark = false,
}: {
    label: string;
    value: ReactNode;
    note?: string;
    icon?: LucideIcon;
    tint?: keyof typeof tints;
    action?: ReactNode;
    className?: string;
    dark?: boolean;
}) {
    return (
        <div
            className={cn(
                'flex flex-col justify-between gap-3 rounded-[16px] border border-transparent p-4',
                dark ? 'bg-gradient-to-br from-[#1c1c24] to-[#2a2440] text-white' : tints[tint],
                !dark && tint === 'plain' && 'border-border',
                className,
            )}
        >
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className={cn('truncate text-[10.5px] font-medium', dark ? 'text-white/60' : 'text-foreground/60')}>{label}</p>
                    <p className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.03em]">{value}</p>
                </div>
                {Icon && (
                    <span className={cn('grid size-7 shrink-0 place-items-center rounded-full', dark ? 'bg-white/10 text-white/70' : 'bg-white/70 text-foreground/60')}>
                        <Icon className="size-3.5" />
                    </span>
                )}
            </div>
            {(note || action) && (
                <div className={cn('flex items-center justify-between gap-2 text-[9.5px]', dark ? 'text-white/50' : 'text-foreground/50')}>
                    <span className="truncate">{note}</span>
                    {action}
                </div>
            )}
        </div>
    );
}
