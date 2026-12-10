import { cn } from '@/lib/utils';
import type { ReportPriority } from '@/types/ruangrawat';

const PRIORITY_META: Record<
    ReportPriority,
    { label: string; classes: string }
> = {
    rendah: {
        label: 'Rendah',
        classes: 'bg-[#f1f5f9] text-[#475569]',
    },
    sedang: {
        label: 'Sedang',
        classes: 'bg-[#fef3c7] text-[#92400e]',
    },
    tinggi: {
        label: 'Tinggi',
        classes: 'bg-[#fee2e2] text-[#b91c1c]',
    },
};

export function PriorityBadge({
    priority,
    className,
}: {
    priority: ReportPriority;
    className?: string;
}) {
    const meta = PRIORITY_META[priority];

    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap',
                meta.classes,
                className,
            )}
        >
            Prioritas {meta.label}
        </span>
    );
}
