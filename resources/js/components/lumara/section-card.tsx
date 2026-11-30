import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function SectionCard({
    title,
    description,
    action,
    children,
    className,
    bodyClassName,
}: {
    title?: string;
    description?: string;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
    bodyClassName?: string;
}) {
    return (
        <section className={cn('overflow-hidden rounded-[16px] border border-border bg-card', className)}>
            {(title || action) && (
                <header className="flex flex-wrap items-start justify-between gap-3 px-4 pb-1 pt-4">
                    <div className="min-w-0">
                        {title && <h2 className="text-[12.5px] font-semibold tracking-tight">{title}</h2>}
                        {description && <p className="mt-0.5 text-[10px] text-muted-foreground">{description}</p>}
                    </div>
                    {action}
                </header>
            )}
            <div className={cn('px-4 pb-4 pt-2.5', bodyClassName)}>{children}</div>
        </section>
    );
}
