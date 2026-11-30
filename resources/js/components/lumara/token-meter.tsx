import { cn } from '@/lib/utils';
import { compactNumber } from '@/lib/format';

export function TokenMeter({
    used,
    limit,
    percent,
    compact = false,
    className,
}: {
    used: number;
    limit: number;
    percent: number;
    compact?: boolean;
    className?: string;
}) {
    return (
        <div className={cn('w-full', className)}>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>{compact ? 'Kapasitas sesi' : 'Kuota token bulan ini'}</span>
                <span className="font-medium text-foreground">{Math.min(100, percent)}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                    className={cn('h-full rounded-full transition-all', percent > 85 ? 'bg-rose' : 'bg-violet')}
                    style={{ width: `${Math.min(100, percent)}%` }}
                />
            </div>
            {!compact && (
                <p className="mt-1.5 text-[10px] text-muted-foreground">
                    {compactNumber(used)} dari {compactNumber(limit)} token terpakai
                </p>
            )}
        </div>
    );
}
