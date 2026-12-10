import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
    ChevronLeft,
    ChevronRight,
    Clock3,
    ImageOff,
    UserRound,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ReportPhotoItem, ReportPhotoType } from '@/types/ruangrawat';

const PHOTO_TYPE_BADGES: Record<
    ReportPhotoType,
    { label: string; classes: string }
> = {
    before: {
        label: 'Foto Kerusakan',
        classes: 'bg-[#fff7ed] text-[#c2410c]',
    },
    inspection: {
        label: 'Foto Inspeksi',
        classes: 'bg-[#e0f2fe] text-[#0369a1]',
    },
    after: {
        label: 'Foto Bukti Selesai',
        classes: 'bg-[#e4f6ee] text-[#1b8a5a]',
    },
};

type PhotoLightboxModalProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    photos: ReportPhotoItem[];
    activeIndex: number;
    onSelectIndex: (index: number) => void;
};

export function PhotoLightboxModal({
    open,
    onOpenChange,
    photos,
    activeIndex,
    onSelectIndex,
}: PhotoLightboxModalProps) {
    const [brokenPhotoIds, setBrokenPhotoIds] = useState<
        Record<number, boolean>
    >({});

    const total = photos.length;
    const safeIndex =
        total > 0 ? Math.min(Math.max(activeIndex, 0), total - 1) : 0;
    const activePhoto = total > 0 ? photos[safeIndex] : null;

    useEffect(() => {
        if (!open || total <= 1) {
            return;
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                onSelectIndex((safeIndex - 1 + total) % total);
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                onSelectIndex((safeIndex + 1) % total);
            }
        }

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, total, safeIndex, onSelectIndex]);

    function handlePrevious() {
        if (total <= 1) {
            return;
        }

        onSelectIndex((safeIndex - 1 + total) % total);
    }

    function handleNext() {
        if (total <= 1) {
            return;
        }

        onSelectIndex((safeIndex + 1) % total);
    }

    const typeMeta = activePhoto
        ? PHOTO_TYPE_BADGES[activePhoto.type]
        : PHOTO_TYPE_BADGES.before;
    const isBroken = activePhoto
        ? Boolean(brokenPhotoIds[activePhoto.id])
        : false;

    return (
        <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
            <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0b1f26]/80 backdrop-blur-xs data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
                <DialogPrimitive.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[22px] border border-white/20 bg-[#10262e] text-white shadow-[0_24px_60px_rgba(7,22,27,0.48)] focus:outline-none">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
                        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                            <span
                                className={cn(
                                    'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
                                    typeMeta.classes,
                                )}
                            >
                                {activePhoto?.type_label ?? typeMeta.label}
                            </span>

                            <DialogPrimitive.Title className="truncate text-[14px] font-medium text-white">
                                {activePhoto?.original_name ||
                                    'Pratinjau Foto Laporan'}
                            </DialogPrimitive.Title>

                            {total > 0 ? (
                                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/90 tabular-nums">
                                    {safeIndex + 1} / {total}
                                </span>
                            ) : null}
                        </div>

                        <DialogPrimitive.Close
                            aria-label="Tutup pratinjau foto"
                            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                        >
                            <X aria-hidden="true" className="h-5 w-5" />
                        </DialogPrimitive.Close>
                    </div>

                    <DialogPrimitive.Description className="sr-only">
                        Pratinjau foto ukuran penuh. Gunakan tombol panah kiri
                        dan kanan untuk berpindah foto atau tekan Escape untuk
                        menutup.
                    </DialogPrimitive.Description>

                    <div className="relative flex min-h-[260px] flex-1 items-center justify-center overflow-hidden bg-[#0a191f] p-3 sm:min-h-[380px] sm:p-5">
                        {activePhoto ? (
                            isBroken ? (
                                <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center text-white/80">
                                    <ImageOff
                                        aria-hidden="true"
                                        className="h-9 w-9 text-white/60"
                                    />
                                    <p className="text-[13.5px] font-medium text-white">
                                        Pratinjau gambar tidak dapat dimuat
                                    </p>
                                    <p className="text-[12px] text-white/70">
                                        {activePhoto.original_name ??
                                            'Lampiran foto laporan'}
                                    </p>
                                </div>
                            ) : (
                                <img
                                    key={activePhoto.id}
                                    src={activePhoto.url}
                                    alt={
                                        activePhoto.original_name ||
                                        `${activePhoto.type_label} laporan`
                                    }
                                    width={1200}
                                    height={800}
                                    onError={() =>
                                        setBrokenPhotoIds((prev) => ({
                                            ...prev,
                                            [activePhoto.id]: true,
                                        }))
                                    }
                                    className="max-h-[58dvh] w-auto max-w-full rounded-[14px] object-contain shadow-lg"
                                />
                            )
                        ) : null}

                        {total > 1 ? (
                            <>
                                <button
                                    type="button"
                                    onClick={handlePrevious}
                                    aria-label="Foto sebelumnya"
                                    className="absolute top-1/2 left-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#10262e]/85 text-white shadow-md backdrop-blur-xs transition-colors hover:bg-[#176c74] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                                >
                                    <ChevronLeft
                                        aria-hidden="true"
                                        className="h-5 w-5"
                                    />
                                </button>
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    aria-label="Foto berikutnya"
                                    className="absolute top-1/2 right-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#10262e]/85 text-white shadow-md backdrop-blur-xs transition-colors hover:bg-[#176c74] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                                >
                                    <ChevronRight
                                        aria-hidden="true"
                                        className="h-5 w-5"
                                    />
                                </button>
                            </>
                        ) : null}
                    </div>

                    <div className="border-t border-white/10 bg-[#10262e] px-4 py-3.5 sm:px-5">
                        {activePhoto ? (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-white/85">
                                    <span className="inline-flex items-center gap-1.5">
                                        <UserRound
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5 text-[#5eead4]"
                                        />
                                        <span>
                                            Diunggah oleh{' '}
                                            <strong className="font-medium text-white">
                                                {activePhoto.uploader_name}
                                            </strong>
                                        </span>
                                    </span>
                                    {activePhoto.created_at_label ? (
                                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                                            <Clock3
                                                aria-hidden="true"
                                                className="h-3.5 w-3.5 text-[#5eead4]"
                                            />
                                            <span>
                                                {activePhoto.created_at_label}
                                            </span>
                                        </span>
                                    ) : null}
                                </div>

                                {total > 1 ? (
                                    <div className="flex items-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={handlePrevious}
                                            className="min-h-[44px] rounded-full border-white/20 bg-white/10 px-4 text-[12.5px] font-medium text-white hover:bg-white/20 hover:text-white"
                                        >
                                            <ChevronLeft
                                                aria-hidden="true"
                                                className="h-4 w-4"
                                            />
                                            <span>Sebelumnya</span>
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={handleNext}
                                            className="min-h-[44px] rounded-full border-white/20 bg-white/10 px-4 text-[12.5px] font-medium text-white hover:bg-white/20 hover:text-white"
                                        >
                                            <span>Berikutnya</span>
                                            <ChevronRight
                                                aria-hidden="true"
                                                className="h-4 w-4"
                                            />
                                        </Button>
                                    </div>
                                ) : null}
                            </div>
                        ) : null}

                        {total > 1 ? (
                            <div
                                role="region"
                                aria-label="Daftar thumbnail foto"
                                className="mt-3 flex items-center gap-2 overflow-x-auto pb-1"
                            >
                                {photos.map((photo, index) => {
                                    const isActive = index === safeIndex;

                                    return (
                                        <button
                                            key={photo.id}
                                            type="button"
                                            onClick={() => onSelectIndex(index)}
                                            aria-label={`Tampilkan ${photo.original_name ?? photo.type_label} (${index + 1} dari ${total})`}
                                            aria-current={
                                                isActive ? 'true' : undefined
                                            }
                                            className={cn(
                                                'h-12 w-12 shrink-0 overflow-hidden rounded-[10px] border-2 transition-all focus-visible:ring-2 focus-visible:ring-[#5eead4] focus-visible:outline-none',
                                                isActive
                                                    ? 'border-[#5eead4] opacity-100'
                                                    : 'border-white/15 opacity-60 hover:opacity-95',
                                            )}
                                        >
                                            <img
                                                src={photo.url}
                                                alt=""
                                                width={48}
                                                height={48}
                                                className="h-full w-full object-cover"
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        ) : null}
                    </div>
                </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
    );
}
