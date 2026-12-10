import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type BentoCardProps = {
    title?: string;
    subtitle?: string;
    icon?: ReactNode;
    headerRight?: ReactNode;
    footer?: ReactNode;
    className?: string;
    children: ReactNode;
};

export function BentoCard({
    title,
    subtitle,
    icon,
    headerRight,
    footer,
    className,
    children,
}: BentoCardProps) {
    const hasHeader = Boolean(title || subtitle || icon || headerRight);

    return (
        <article
            className={cn(
                'bento-card flex flex-col justify-between p-5 text-[#17252c]',
                className,
            )}
        >
            <div>
                {hasHeader ? (
                    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                            {icon ? (
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#eaf6f6] text-[#1a7e86]">
                                    {icon}
                                </span>
                            ) : null}
                            <div className="min-w-0">
                                {title ? (
                                    <h2 className="truncate text-[15px] leading-tight font-medium text-[#1a2c33]">
                                        {title}
                                    </h2>
                                ) : null}
                                {subtitle ? (
                                    <p className="mt-0.5 truncate text-[11px] font-normal text-[#566b72]">
                                        {subtitle}
                                    </p>
                                ) : null}
                            </div>
                        </div>

                        {headerRight ? (
                            <div className="shrink-0">{headerRight}</div>
                        ) : null}
                    </div>
                ) : null}

                {children}
            </div>

            {footer ? <div className="mt-4">{footer}</div> : null}
        </article>
    );
}
