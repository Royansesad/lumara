import { cn } from '@/lib/utils';

export function QuotaGauge({
    percent,
    label,
    sublabel,
    className,
}: {
    percent: number;
    label?: string;
    sublabel?: string;
    className?: string;
}) {
    const bars = 28;
    const active = Math.round((Math.min(100, percent) / 100) * bars);

    return (
        <div className={cn('flex flex-col items-center gap-3', className)}>
            <div className="flex items-end gap-[3px]" aria-hidden>
                {Array.from({ length: bars }).map((_, index) => {
                    const height = 18 + Math.sin((index / bars) * Math.PI) * 34;

                    return (
                        <span
                            key={index}
                            style={{ height }}
                            className={cn(
                                'w-[6px] rounded-full',
                                index < active ? 'bg-violet' : 'bg-secondary',
                            )}
                        />
                    );
                })}
            </div>
            <div className="text-center">
                <p className="text-[34px] font-semibold leading-none tracking-[-0.03em]">
                    {Math.min(100, Math.round(percent))}
                    <span className="text-base font-medium text-muted-foreground">%</span>
                </p>
                {label && <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>}
            </div>
            {sublabel && <p className="text-center text-[11px] text-muted-foreground">{sublabel}</p>}
        </div>
    );
}
