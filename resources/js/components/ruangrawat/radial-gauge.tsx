import { cn } from '@/lib/utils';

type RadialGaugeProps = {
    percentage: number;
    caption: string;
    ariaLabel: string;
    className?: string;
};

const TICK_COUNT = 36;
const FILLED_COLORS = [
    '#22a4aa',
    '#21a1a7',
    '#1f9da3',
    '#1e999f',
    '#1d959b',
    '#1b9197',
    '#1a8d93',
    '#19888f',
    '#18848b',
    '#178087',
    '#167b83',
    '#16767f',
    '#15717a',
    '#156c76',
    '#166671',
    '#16606b',
    '#165a66',
    '#165662',
];

export function RadialGauge({
    percentage,
    caption,
    ariaLabel,
    className,
}: RadialGaugeProps) {
    const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
    const filledTicks = Math.round((clamped / 100) * TICK_COUNT);

    return (
        <div
            className={cn(
                'relative mx-auto my-3 flex w-full max-w-[270px] flex-col items-center',
                className,
            )}
        >
            <svg
                viewBox="0 0 260 136"
                className="w-full overflow-visible"
                role="img"
                aria-label={ariaLabel}
            >
                <g strokeWidth="4.4" strokeLinecap="round">
                    {Array.from({ length: TICK_COUNT }, (_, index) => {
                        const angle = (index / (TICK_COUNT - 1)) * 180;
                        const isFilled = index < filledTicks;
                        const colorIndex = Math.min(
                            FILLED_COLORS.length - 1,
                            Math.floor(
                                (index / Math.max(TICK_COUNT - 1, 1)) *
                                    FILLED_COLORS.length,
                            ),
                        );
                        const stroke = isFilled
                            ? FILLED_COLORS[colorIndex]
                            : '#e2e8ea';

                        return (
                            <line
                                key={index}
                                x1="22"
                                y1="126"
                                x2="46"
                                y2="126"
                                stroke={stroke}
                                transform={`rotate(${angle.toFixed(2)} 130 126)`}
                            />
                        );
                    })}
                </g>
            </svg>

            <div className="-mt-[54px] flex flex-col items-center text-center">
                <span className="text-[36px] leading-none font-normal tracking-[-0.02em] text-[#17252c] tabular-nums">
                    {clamped}%
                </span>
                <span className="mt-1.5 text-[11.5px] font-normal text-[#566b72]">
                    {caption}
                </span>
            </div>
        </div>
    );
}
