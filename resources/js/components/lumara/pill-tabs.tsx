import { cn } from '@/lib/utils';

export function PillTabs({
    items,
    value,
    onChange,
    className,
}: {
    items: { value: string; label: string; count?: number }[];
    value: string;
    onChange: (value: string) => void;
    className?: string;
}) {
    return (
        <div className={cn('flex flex-wrap items-center gap-2', className)}>
            {items.map((item) => (
                <button
                    key={item.value}
                    type="button"
                    onClick={() => onChange(item.value)}
                    className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition',
                        value === item.value
                            ? 'border-transparent bg-ink text-white dark:bg-white dark:text-ink'
                            : 'border-border/70 bg-card text-foreground/70 hover:text-foreground',
                    )}
                >
                    {item.label}
                    {typeof item.count === 'number' && (
                        <span
                            className={cn(
                                'rounded-full px-1.5 text-[10px]',
                                value === item.value ? 'bg-white/20' : 'bg-secondary',
                            )}
                        >
                            {item.count}
                        </span>
                    )}
                </button>
            ))}
        </div>
    );
}
