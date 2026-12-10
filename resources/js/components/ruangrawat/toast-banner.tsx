import { usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { SharedPageProps } from '@/types/ruangrawat';

export function ToastBanner({
    className,
    success,
    error,
}: {
    className?: string;
    success?: string | null;
    error?: string | null;
}) {
    const { flash } = usePage<SharedPageProps>().props;
    const [dismissedKey, setDismissedKey] = useState<string | null>(null);

    const resolvedSuccess = success ?? flash.success ?? null;
    const resolvedError = error ?? flash.error ?? null;

    const message = resolvedError ?? resolvedSuccess;
    const isError = Boolean(resolvedError);
    const key = message ? `${isError ? 'err' : 'ok'}:${message}` : null;

    if (!message || !key || dismissedKey === key) {
        return null;
    }

    return (
        <div
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            className={cn(
                'mb-4 flex items-center justify-between gap-3 rounded-[16px] border px-4 py-3 text-[13px] shadow-[0_8px_24px_rgba(20,52,60,0.08)]',
                isError
                    ? 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]'
                    : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]',
                className,
            )}
        >
            <div className="flex min-w-0 items-center gap-2.5">
                {isError ? (
                    <AlertCircle
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[#dc2626]"
                    />
                ) : (
                    <CheckCircle2
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-[#16a34a]"
                    />
                )}
                <p className="font-medium break-words">{message}</p>
            </div>
            <button
                type="button"
                onClick={() => setDismissedKey(key)}
                aria-label="Tutup pemberitahuan"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#17878f]"
            >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
        </div>
    );
}
