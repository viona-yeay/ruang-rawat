import { cn } from '@/lib/utils';
import type { FacilityCondition } from '@/types/ruangrawat';

export const FACILITY_CONDITION_META: Record<
    FacilityCondition,
    { label: string; bg: string; text: string; dot: string }
> = {
    normal: {
        label: 'Normal',
        bg: '#e4f6ee',
        text: '#1b8a5a',
        dot: '#22c55e',
    },
    rusak: {
        label: 'Rusak',
        bg: '#fee2e2',
        text: '#b91c1c',
        dot: '#dc2626',
    },
    dalam_perbaikan: {
        label: 'Dalam Perbaikan',
        bg: '#fef3c7',
        text: '#92400e',
        dot: '#d97706',
    },
};

export function FacilityConditionBadge({
    condition,
    className,
}: {
    condition: FacilityCondition;
    className?: string;
}) {
    const meta =
        FACILITY_CONDITION_META[condition] ?? FACILITY_CONDITION_META.normal;

    return (
        <span
            style={{ backgroundColor: meta.bg, color: meta.text }}
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
                className,
            )}
        >
            <span
                aria-hidden="true"
                style={{ backgroundColor: meta.dot }}
                className="h-1.5 w-1.5 shrink-0 rounded-full"
            />
            <span>{meta.label}</span>
        </span>
    );
}
