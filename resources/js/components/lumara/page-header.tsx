import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function PageHeader({
    eyebrow,
    title,
    description,
    actions,
    className,
}: {
    eyebrow?: ReactNode;
    title: string;
    description?: string;
    actions?: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
            <div className="min-w-0">
                {eyebrow && (
                    <div className="mb-1 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        <span className="size-1.5 rounded-full bg-violet" />
                        {eyebrow}
                    </div>
                )}
                <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] lg:text-[36px]">{title}</h1>
                {description && <p className="mt-1.5 max-w-xl text-[12px] leading-6 text-muted-foreground">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}
