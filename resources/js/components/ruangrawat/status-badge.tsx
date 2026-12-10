import { cn } from '@/lib/utils';
import type { ReportStatus } from '@/types/ruangrawat';

export const REPORT_STATUS_META: Record<
    ReportStatus,
    { label: string; bg: string; text: string; dot: string }
> = {
    menunggu: {
        label: 'Menunggu',
        bg: '#fff7ed',
        text: '#c2410c',
        dot: '#ea580c',
    },
    ditugaskan: {
        label: 'Ditugaskan',
        bg: '#eff6ff',
        text: '#1d4ed8',
        dot: '#2563eb',
    },
    dalam_perbaikan: {
        label: 'Dalam Perbaikan',
        bg: '#fef3c7',
        text: '#92400e',
        dot: '#d97706',
    },
    tertunda: {
        label: 'Tertunda',
        bg: '#f3e8ff',
        text: '#6b21a8',
        dot: '#9333ea',
    },
    menunggu_konfirmasi: {
        label: 'Menunggu Konfirmasi',
        bg: '#e0f2fe',
        text: '#0369a1',
        dot: '#0284c7',
    },
    selesai: {
        label: 'Selesai',
        bg: '#e4f6ee',
        text: '#1b8a5a',
        dot: '#22c55e',
    },
    ditolak: {
        label: 'Ditolak',
        bg: '#fee2e2',
        text: '#b91c1c',
        dot: '#dc2626',
    },
    dibatalkan: {
        label: 'Dibatalkan',
        bg: '#f1f5f9',
        text: '#475569',
        dot: '#64748b',
    },
};

export function StatusBadge({
    status,
    className,
}: {
    status: ReportStatus;
    className?: string;
}) {
    const meta = REPORT_STATUS_META[status];

    return (
        <span
            style={{ backgroundColor: meta.bg, color: meta.text }}
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap',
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
