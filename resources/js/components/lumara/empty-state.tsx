import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({
    icon: Icon,
    title,
    description,
    action,
}: {
    icon?: LucideIcon;
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[1.4rem] border border-dashed border-border/80 bg-card/60 px-6 py-12 text-center">
            {Icon && (
                <span className="grid size-11 place-items-center rounded-full bg-secondary">
                    <Icon className="size-4 text-muted-foreground" />
                </span>
            )}
            <div>
                <p className="text-sm font-medium">{title}</p>
                {description && <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>}
            </div>
            {action}
        </div>
    );
}
