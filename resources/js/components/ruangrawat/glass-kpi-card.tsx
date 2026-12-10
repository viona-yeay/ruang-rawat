import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type GlassKpiCardProps = {
    label: string;
    value: number | string;
    unit?: string;
    icon: ReactNode;
    delta?: string;
    deltaTone?: 'positive' | 'danger' | 'neutral';
    sparkline?: number[];
    className?: string;
};

export function GlassKpiCard({
    label,
    value,
    unit,
    icon,
    delta,
    deltaTone = 'neutral',
    sparkline,
    className,
}: GlassKpiCardProps) {
    const deltaClasses = {
        positive:
            'border border-[#86efac]/25 bg-[#4ade80]/[0.18] text-[#dcfce7]',
        danger: 'bg-[#d86161] text-white shadow-xs',
        neutral: 'border border-white/20 bg-white/[0.14] text-white/95',
    }[deltaTone];

    const bars =
        sparkline && sparkline.length > 0
            ? sparkline
            : [28, 42, 34, 52, 46, 62, 58, 74, 68, 88, 100];

    const maxBar = Math.max(...bars, 1);

    return (
        <article
            className={cn(
                'flex items-stretch justify-between rounded-[18px] border border-white/[0.22] bg-white/[0.16] px-4 py-3.5 backdrop-blur-md',
                className,
            )}
        >
            <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-white/[0.16] bg-white/[0.14] text-white/95">
                    {icon}
                </div>
                <div className="flex min-w-0 flex-col justify-between">
                    <span className="truncate text-[11.5px] font-normal text-white/90">
                        {label}
                    </span>
                    <div className="mt-2 flex items-baseline gap-1.5">
                        <span className="text-[26px] leading-none font-light tracking-[-0.02em] text-white tabular-nums">
                            {value}
                        </span>
                        {unit ? (
                            <span className="text-[11px] font-normal text-white/80">
                                {unit}
                            </span>
                        ) : null}
                    </div>
                </div>
            </div>

            <div className="flex shrink-0 flex-col items-end justify-between gap-2">
                {delta ? (
                    <span
                        className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium whitespace-nowrap',
                            deltaClasses,
                        )}
                    >
                        <span>{delta}</span>
                    </span>
                ) : (
                    <span className="h-4" aria-hidden="true" />
                )}

                <div
                    className="flex h-6 items-end gap-[3px]"
                    aria-hidden="true"
                >
                    {bars.map((barValue, index) => {
                        const heightPct = Math.max(
                            18,
                            Math.round((barValue / maxBar) * 100),
                        );
                        const opacityClass =
                            index >= bars.length - 2
                                ? 'bg-white'
                                : index >= bars.length - 5
                                  ? 'bg-white/75'
                                  : 'bg-white/40';

                        return (
                            <span
                                key={`${index}-${barValue}`}
                                style={{ height: `${heightPct}%` }}
                                className={cn(
                                    'w-[2.5px] rounded-full',
                                    opacityClass,
                                )}
                            />
                        );
                    })}
                </div>
            </div>
        </article>
    );
}
