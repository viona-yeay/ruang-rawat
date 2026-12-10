import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type ModalDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
    maxWidthClass?: string;
};

export function ModalDialog({
    open,
    onOpenChange,
    title,
    description,
    children,
    footer,
    maxWidthClass = 'sm:max-w-lg',
}: ModalDialogProps) {
    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0d242c]/55 backdrop-blur-xs data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
                <DialogPrimitive.Content
                    {...(!description ? { 'aria-describedby': undefined } : {})}
                    className={cn(
                        'fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[22px] border border-white/85 bg-white p-6 text-[#17252c] shadow-[0_20px_50px_rgba(12,35,42,0.22)] focus:outline-none',
                        maxWidthClass,
                    )}
                >
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <DialogPrimitive.Title className="text-[17px] leading-snug font-medium text-[#17252c]">
                                {title}
                            </DialogPrimitive.Title>
                            {description ? (
                                <DialogPrimitive.Description className="mt-1 text-[13px] text-[#566b72]">
                                    {description}
                                </DialogPrimitive.Description>
                            ) : null}
                        </div>

                        <DialogPrimitive.Close
                            aria-label="Tutup dialog"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f1f5f6] text-[#475d64] transition-colors hover:bg-[#e5ecef] focus-visible:ring-2 focus-visible:ring-[#17878f]"
                        >
                            <X aria-hidden="true" className="h-4 w-4" />
                        </DialogPrimitive.Close>
                    </div>

                    <div className="mt-4">{children}</div>

                    {footer ? (
                        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            {footer}
                        </div>
                    ) : null}
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}
