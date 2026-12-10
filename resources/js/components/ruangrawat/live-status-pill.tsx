import { useEffect, useState } from 'react';
import { useEchoConnectionState } from '@/lib/echo';
import { cn } from '@/lib/utils';

function formatJakartaTimestamp(date: Date): string {
    const datePart = new Intl.DateTimeFormat('id-ID', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
    }).format(date);

    const timePart = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Asia/Jakarta',
    }).format(date);

    return `${datePart} · ${timePart} WIB`;
}

export function LiveStatusPill({ className }: { className?: string }) {
    const connectionState = useEchoConnectionState();
    const [timestamp, setTimestamp] = useState(() =>
        formatJakartaTimestamp(new Date()),
    );

    useEffect(() => {
        const timer = window.setInterval(() => {
            setTimestamp(formatJakartaTimestamp(new Date()));
        }, 30_000);

        return () => window.clearInterval(timer);
    }, []);

    const statusVisual = {
        connected: {
            dotClass: 'bg-[#4ade80]',
            label: 'Live · Terhubung',
        },
        connecting: {
            dotClass: 'bg-[#fbbf24]',
            label: 'Menyambung ulang...',
        },
        disconnected: {
            dotClass: 'bg-[#94a3b8]',
            label: 'Live · Terputus',
        },
    }[connectionState];

    return (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                'inline-flex items-center gap-2 rounded-full border border-white/[0.15] bg-white/[0.12] px-3 py-1 text-[11px] font-normal text-white/95 backdrop-blur-sm',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    statusVisual.dotClass,
                )}
            />
            <span>{statusVisual.label}</span>
            <span aria-hidden="true" className="text-white/50">
                ·
            </span>
            <span className="tabular-nums">{timestamp}</span>
        </div>
    );
}
