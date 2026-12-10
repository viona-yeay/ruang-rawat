import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type DarkSpotlightCardProps = {
    title?: string;
    subtitle?: string;
    icon?: ReactNode;
    badge?: ReactNode;
    className?: string;
    children: ReactNode;
};

export function DarkSpotlightCard({
    title,
    subtitle,
    icon,
    badge,
    className,
    children,
}: DarkSpotlightCardProps) {
    const hasHeader = Boolean(title || subtitle || icon || badge);

    return (
        <article
            className={cn(
                'dark-spotlight-card flex flex-col justify-between p-5',
                className,
            )}
        >
            {hasHeader ? (
                <div className="mb-4 flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                        {icon ? (
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-white/[0.12] bg-white/[0.10] text-white/95">
                                {icon}
                            </span>
                        ) : null}
                        <div className="min-w-0">
                            {title ? (
                                <h2 className="truncate text-[15px] leading-tight font-medium text-white">
                                    {title}
                                </h2>
                            ) : null}
                            {subtitle ? (
                                <p className="mt-0.5 truncate text-[11px] font-normal text-white/75">
                                    {subtitle}
                                </p>
                            ) : null}
                        </div>
                    </div>

                    {badge ? <div className="shrink-0">{badge}</div> : null}
                </div>
            ) : null}

            <div className="flex flex-1 flex-col justify-between">
                {children}
            </div>
        </article>
    );
}
