import { router } from '@inertiajs/react';
import {
    Html5Qrcode,
    Html5QrcodeScannerState,
    Html5QrcodeSupportedFormats,
} from 'html5-qrcode';
import {
    AlertTriangle,
    Camera,
    KeyRound,
    RefreshCw,
    ScanLine,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { ModalDialog } from '@/components/ruangrawat/modal-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import {
    MASTER_ERROR_CLASS,
    MASTER_INPUT_CLASS,
} from '@/components/ruangrawat/master-data-ui';

const UUID_REGEX =
    /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;
const QR_PATH_REGEX = /^\/?qr\/([a-z0-9_-]+)\/?(?:[?#].*)?$/i;
const URL_QR_PATH_REGEX = /\/qr\/([a-z0-9_-]+)\/?$/i;

function formatQrDestination(token: string): string {
    const normalizedToken = UUID_REGEX.test(token)
        ? token.toLowerCase()
        : token;

    return `/qr/${normalizedToken}`;
}

export function parseQrDestination(rawValue: string): string | null {
    const trimmed = rawValue.trim();

    if (trimmed === '') {
        return null;
    }

    if (/^https?:\/\//i.test(trimmed)) {
        try {
            const parsed = new URL(trimmed);
            const pathMatch = parsed.pathname.match(URL_QR_PATH_REGEX);

            if (pathMatch) {
                return formatQrDestination(pathMatch[1]);
            }
        } catch {
            return null;
        }

        return null;
    }

    const relativeMatch = trimmed.match(QR_PATH_REGEX);

    if (relativeMatch) {
        return formatQrDestination(relativeMatch[1]);
    }

    const uuidMatch = trimmed.match(UUID_REGEX);

    if (uuidMatch) {
        return formatQrDestination(uuidMatch[1]);
    }

    return null;
}

function formatCameraErrorMessage(error: unknown): string {
    const errorObject =
        typeof error === 'object' && error !== null
            ? (error as { name?: unknown; message?: unknown })
            : null;
    const rawName =
        errorObject && typeof errorObject.name === 'string'
            ? errorObject.name
            : '';
    const rawMessage =
        typeof error === 'string'
            ? error
            : error instanceof Error
              ? error.message
              : errorObject && typeof errorObject.message === 'string'
                ? errorObject.message
                : '';

    const combined = `${rawName} ${rawMessage}`.toLowerCase();

    if (
        combined.includes('notallowed') ||
        combined.includes('permission') ||
        combined.includes('denied')
    ) {
        return 'Izin akses kamera ditolak oleh browser. Aktifkan izin kamera pada pengaturan situs atau masukkan kode token QR secara manual di bawah.';
    }

    if (
        combined.includes('notfound') ||
        combined.includes('devicesnotfound') ||
        combined.includes('requested device not found') ||
        combined.includes('no camera')
    ) {
        return 'Kamera tidak ditemukan pada perangkat ini. Anda tetap dapat memasukkan kode token QR secara manual di bawah.';
    }

    if (
        combined.includes('notreadable') ||
        combined.includes('trackstart') ||
        combined.includes('in use')
    ) {
        return 'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi tersebut lalu coba lagi atau gunakan input manual.';
    }

    return 'Tidak dapat mengaktifkan kamera pemindai QR saat ini. Silakan coba lagi atau masukkan kode token QR secara manual.';
}

async function stopScannerSafely(scanner: Html5Qrcode | null): Promise<void> {
    if (!scanner) {
        return;
    }

    try {
        const state = scanner.getState();

        if (
            state === Html5QrcodeScannerState.SCANNING ||
            state === Html5QrcodeScannerState.PAUSED
        ) {
            await scanner.stop().catch(() => undefined);
        }
    } catch {
        // Ignore state lookup errors when scanner never started
    }

    try {
        scanner.clear();
    } catch {
        // Ignore DOM cleanup errors if modal already closed
    }
}

type QrScannerModalProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export function QrScannerModal({ open, onOpenChange }: QrScannerModalProps) {
    const rawId = useId();
    const scannerElementId = `ruangrawat-qr-reader-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    const manualInputId = useId();

    const [cameraStatus, setCameraStatus] = useState<
        'idle' | 'starting' | 'scanning' | 'error'
    >('idle');
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [scanWarning, setScanWarning] = useState<string | null>(null);
    const [manualToken, setManualToken] = useState('');
    const [manualError, setManualError] = useState<string | null>(null);
    const [retryNonce, setRetryNonce] = useState(0);

    const scannerRef = useRef<Html5Qrcode | null>(null);
    const navigatedRef = useRef(false);
    const onOpenChangeRef = useRef(onOpenChange);

    useEffect(() => {
        onOpenChangeRef.current = onOpenChange;
    }, [onOpenChange]);

    useEffect(() => {
        if (!open) {
            return;
        }

        let cancelled = false;
        let localScanner: Html5Qrcode | null = null;
        let frameId: number | null = null;
        let retryDomAttempts = 0;

        navigatedRef.current = false;

        async function startScanner() {
            if (cancelled) {
                return;
            }

            setCameraStatus('starting');
            setCameraError(null);
            setScanWarning(null);

            const container = document.getElementById(scannerElementId);

            if (!container) {
                if (retryDomAttempts < 10) {
                    retryDomAttempts += 1;
                    frameId = window.requestAnimationFrame(() => {
                        void startScanner();
                    });
                } else if (!cancelled) {
                    setCameraStatus('error');
                    setCameraError(
                        'Area kamera tidak siap. Silakan tutup dan buka kembali pemindai atau gunakan input manual.',
                    );
                }

                return;
            }

            if (
                typeof navigator === 'undefined' ||
                !navigator.mediaDevices ||
                typeof navigator.mediaDevices.getUserMedia !== 'function'
            ) {
                if (!cancelled) {
                    setCameraStatus('error');
                    setCameraError(
                        'Browser atau koneksi saat ini tidak mendukung akses kamera. Gunakan input kode token QR manual di bawah.',
                    );
                }

                return;
            }

            const scanner = new Html5Qrcode(scannerElementId, {
                verbose: false,
                formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
            });

            localScanner = scanner;
            scannerRef.current = scanner;

            const handleDecoded = (decodedText: string) => {
                if (cancelled || navigatedRef.current) {
                    return;
                }

                const destination = parseQrDestination(decodedText);

                if (!destination) {
                    setScanWarning(
                        'Kode QR terbaca, tetapi bukan token atau tautan fasilitas RuangRawat yang valid.',
                    );

                    return;
                }

                navigatedRef.current = true;
                setScanWarning(null);

                void stopScannerSafely(scanner).finally(() => {
                    if (scannerRef.current === scanner) {
                        scannerRef.current = null;
                    }

                    onOpenChangeRef.current(false);
                    router.visit(destination);
                });
            };

            try {
                await scanner.start(
                    { facingMode: 'environment' },
                    {
                        fps: 10,
                        qrbox: { width: 220, height: 220 },
                    },
                    handleDecoded,
                    () => undefined,
                );

                if (cancelled) {
                    await stopScannerSafely(scanner);

                    return;
                }

                setCameraStatus('scanning');
            } catch (error) {
                await stopScannerSafely(scanner);

                if (scannerRef.current === scanner) {
                    scannerRef.current = null;
                }

                if (!cancelled) {
                    setCameraStatus('error');
                    setCameraError(formatCameraErrorMessage(error));
                }
            }
        }

        frameId = window.requestAnimationFrame(() => {
            void startScanner();
        });

        return () => {
            cancelled = true;

            if (frameId !== null) {
                window.cancelAnimationFrame(frameId);
            }

            const target = localScanner ?? scannerRef.current;
            scannerRef.current = null;
            void stopScannerSafely(target);
        };
    }, [open, retryNonce, scannerElementId]);

    function handleModalOpenChange(nextOpen: boolean) {
        if (!nextOpen) {
            navigatedRef.current = false;
            setCameraStatus('idle');
            setCameraError(null);
            setScanWarning(null);
            setManualError(null);
            void stopScannerSafely(scannerRef.current);
            scannerRef.current = null;
        }

        onOpenChange(nextOpen);
    }

    function handleRetryCamera() {
        setCameraError(null);
        setScanWarning(null);
        setRetryNonce((prev) => prev + 1);
    }

    function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const destination = parseQrDestination(manualToken);

        if (!destination) {
            setManualError(
                'Masukkan tautan /qr/... atau kode UUID fasilitas yang valid.',
            );

            return;
        }

        setManualError(null);
        navigatedRef.current = true;
        void stopScannerSafely(scannerRef.current).finally(() => {
            scannerRef.current = null;
            onOpenChange(false);
            router.visit(destination);
        });
    }

    return (
        <ModalDialog
            open={open}
            onOpenChange={handleModalOpenChange}
            title="Pindai QR Code Fasilitas"
            description="Arahkan kamera ke label QR pada aset kampus untuk membuka halaman fasilitas atau pelaporan secara otomatis."
            maxWidthClass="sm:max-w-lg"
            footer={
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleModalOpenChange(false)}
                    className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] font-medium text-[#475d64] hover:bg-[#f1f5f6]"
                >
                    Tutup
                </Button>
            }
        >
            <div className="space-y-4">
                <div className="overflow-hidden rounded-[18px] border border-[#dce6e9] bg-[#0f2931] p-3 text-white">
                    <div className="mb-2.5 flex items-center justify-between gap-2 px-1 text-[12px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-white/95">
                            <Camera
                                aria-hidden="true"
                                className="h-4 w-4 text-[#7ee3da]"
                            />
                            <span>
                                {cameraStatus === 'scanning'
                                    ? 'Kamera aktif — arahkan ke label QR'
                                    : cameraStatus === 'error'
                                      ? 'Kamera tidak tersedia'
                                      : 'Menyiapkan kamera...'}
                            </span>
                        </span>

                        {cameraStatus === 'error' ? (
                            <button
                                type="button"
                                onClick={handleRetryCamera}
                                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-medium text-white transition-colors hover:bg-white/25"
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5"
                                />
                                <span>Coba Lagi</span>
                            </button>
                        ) : null}
                    </div>

                    <div className="relative min-h-[250px] overflow-hidden rounded-[14px] bg-[#0a1d23]">
                        <div
                            id={scannerElementId}
                            className="h-full min-h-[250px] w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover"
                        />

                        {cameraStatus === 'starting' ||
                        cameraStatus === 'idle' ? (
                            <div
                                role="status"
                                className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#0a1d23]/90 p-5 text-center text-[13px] text-white/85"
                            >
                                <Spinner aria-hidden="true" />
                                <span>Meminta akses kamera perangkat...</span>
                            </div>
                        ) : null}

                        {cameraStatus === 'error' ? (
                            <div
                                role="alert"
                                className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0a1d23] p-5 text-center"
                            >
                                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fef2f2]/15 text-[#fca5a5]">
                                    <AlertTriangle
                                        aria-hidden="true"
                                        className="h-5 w-5"
                                    />
                                </span>
                                <p className="max-w-sm text-[12.5px] leading-relaxed text-white/90">
                                    {cameraError}
                                </p>
                                <Button
                                    type="button"
                                    onClick={handleRetryCamera}
                                    className="min-h-[44px] rounded-full bg-white px-4 text-[12.5px] font-medium text-[#183842] hover:bg-white/90"
                                >
                                    <RefreshCw
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    <span>Coba Aktifkan Kamera Lagi</span>
                                </Button>
                            </div>
                        ) : null}

                        {cameraStatus === 'scanning' ? (
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center"
                            >
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0a1d23]/75 px-3 py-1 text-[11px] font-medium text-[#7ee3da] backdrop-blur-xs">
                                    <ScanLine className="h-3.5 w-3.5" />
                                    <span>Memindai otomatis...</span>
                                </span>
                            </div>
                        ) : null}
                    </div>
                </div>

                {scanWarning ? (
                    <div
                        role="status"
                        className="flex items-start gap-2.5 rounded-[14px] border border-[#fde68a] bg-[#fffbeb] p-3 text-[12.5px] text-[#92400e]"
                    >
                        <AlertTriangle
                            aria-hidden="true"
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#d97706]"
                        />
                        <span>{scanWarning}</span>
                    </div>
                ) : null}

                <form
                    onSubmit={handleManualSubmit}
                    className="rounded-[16px] border border-[#dce6e9] bg-[#f8fbfc] p-4"
                >
                    <Label
                        htmlFor={manualInputId}
                        className="flex items-center gap-1.5 text-[13px] font-medium text-[#17252c]"
                    >
                        <KeyRound
                            aria-hidden="true"
                            className="h-3.5 w-3.5 text-[#176c74]"
                        />
                        <span>Masukkan Kode Token QR secara manual</span>
                    </Label>
                    <p className="mt-1 text-[11.5px] text-[#566b72]">
                        Tempel tautan QR (contoh: /qr/uuid) atau UUID aset yang
                        tertera di label fasilitas.
                    </p>

                    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Input
                            id={manualInputId}
                            type="text"
                            value={manualToken}
                            onChange={(event) => {
                                setManualToken(event.target.value);
                                if (manualError) {
                                    setManualError(null);
                                }
                            }}
                            placeholder="Contoh: 550e8400-e29b-41d4-a716-446655440000"
                            className={`${MASTER_INPUT_CLASS} flex-1 bg-white`}
                        />

                        <Button
                            type="submit"
                            className="min-h-[44px] shrink-0 rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.16)] hover:bg-[#1f4956]"
                        >
                            Buka Fasilitas
                        </Button>
                    </div>

                    {manualError ? (
                        <p
                            role="alert"
                            className={`mt-2 ${MASTER_ERROR_CLASS}`}
                        >
                            {manualError}
                        </p>
                    ) : null}
                </form>
            </div>
        </ModalDialog>
    );
}
