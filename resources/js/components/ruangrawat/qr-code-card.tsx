import { Download, ExternalLink } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export function resolveFacilityQrUrl(qrToken: string, qrUrl?: string): string {
    if (qrUrl && qrUrl.trim() !== '') {
        return qrUrl;
    }

    if (typeof window !== 'undefined') {
        return `${window.location.origin}/qr/${qrToken}`;
    }

    return `/qr/${qrToken}`;
}

function triggerFileDownload(href: string, filename: string): void {
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
}

function toDownloadBaseName(assetCode: string): string {
    const normalized = assetCode
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/^-+|-+$/g, '');

    return normalized !== '' ? `qr-${normalized}` : 'qr-fasilitas';
}

export function QrCodeSvgImage({
    value,
    alt,
    size = 200,
    className,
}: {
    value: string;
    alt: string;
    size?: number;
    className?: string;
}) {
    const [qrState, setQrState] = useState<{
        value: string;
        dataUrl: string | null;
        error: boolean;
    }>({
        value: '',
        dataUrl: null,
        error: false,
    });

    useEffect(() => {
        let cancelled = false;

        void QRCode.toString(value, {
            type: 'svg',
            margin: 1,
            color: {
                dark: '#17252c',
                light: '#ffffff',
            },
        })
            .then((svgMarkup) => {
                if (!cancelled) {
                    setQrState({
                        value,
                        dataUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
                        error: false,
                    });
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setQrState({
                        value,
                        dataUrl: null,
                        error: true,
                    });
                }
            });

        return () => {
            cancelled = true;
        };
    }, [value]);

    const isCurrent = qrState.value === value;
    const dataUrl = isCurrent ? qrState.dataUrl : null;
    const hasError = isCurrent && qrState.error;

    if (hasError) {
        return (
            <div
                role="alert"
                style={{ width: size, height: size }}
                className={cn(
                    'flex items-center justify-center rounded-[12px] border border-[#fecaca] bg-[#fef2f2] p-3 text-center text-[11.5px] font-medium text-[#b91c1c]',
                    className,
                )}
            >
                Gagal membuat kode QR
            </div>
        );
    }

    if (!dataUrl) {
        return (
            <div
                role="status"
                aria-label="Membuat gambar kode QR"
                style={{ width: size, height: size }}
                className={cn(
                    'flex flex-col items-center justify-center gap-2 rounded-[12px] border border-[#e2eaec] bg-[#f8fbfc] text-[11.5px] text-[#566b72]',
                    className,
                )}
            >
                <Spinner aria-hidden="true" />
                <span>Memuat QR...</span>
            </div>
        );
    }

    return (
        <img
            src={dataUrl}
            alt={alt}
            width={size}
            height={size}
            className={cn('block aspect-square object-contain', className)}
        />
    );
}

export function QrCodeCard({
    assetCode,
    facilityName,
    locationLabel,
    qrToken,
    qrUrl,
    showActions = true,
    className,
}: {
    assetCode: string;
    facilityName: string;
    locationLabel: string;
    qrToken: string;
    qrUrl?: string;
    showActions?: boolean;
    className?: string;
}) {
    const [downloadingFormat, setDownloadingFormat] = useState<
        'svg' | 'png' | null
    >(null);
    const [downloadError, setDownloadError] = useState<string | null>(null);

    const canonicalUrl = resolveFacilityQrUrl(qrToken, qrUrl);
    const fileBaseName = toDownloadBaseName(assetCode);

    async function handleDownloadSvg() {
        if (downloadingFormat !== null) {
            return;
        }

        setDownloadingFormat('svg');
        setDownloadError(null);

        try {
            const svgString = await QRCode.toString(canonicalUrl, {
                type: 'svg',
                margin: 1,
                color: {
                    dark: '#17252c',
                    light: '#ffffff',
                },
            });
            const blob = new Blob([svgString], {
                type: 'image/svg+xml;charset=utf-8',
            });
            const objectUrl = URL.createObjectURL(blob);
            triggerFileDownload(objectUrl, `${fileBaseName}.svg`);
            window.setTimeout(() => {
                URL.revokeObjectURL(objectUrl);
            }, 1000);
        } catch {
            setDownloadError('Gagal mengunduh file QR format SVG.');
        } finally {
            setDownloadingFormat(null);
        }
    }

    async function handleDownloadPng() {
        if (downloadingFormat !== null) {
            return;
        }

        setDownloadingFormat('png');
        setDownloadError(null);

        try {
            const pngDataUrl = await QRCode.toDataURL(canonicalUrl, {
                width: 512,
                margin: 2,
                color: {
                    dark: '#17252c',
                    light: '#ffffff',
                },
            });
            triggerFileDownload(pngDataUrl, `${fileBaseName}.png`);
        } catch {
            setDownloadError('Gagal mengunduh file QR format PNG.');
        } finally {
            setDownloadingFormat(null);
        }
    }

    return (
        <div
            className={cn(
                'rounded-[18px] border border-[#dce6e9] bg-[#f8fbfc] p-5 text-center',
                className,
            )}
        >
            <div className="mx-auto inline-flex rounded-[16px] border border-[#e2eaec] bg-white p-3.5 shadow-[0_4px_16px_rgba(20,52,60,0.05)]">
                <QrCodeSvgImage
                    value={canonicalUrl}
                    alt={`QR Code untuk ${assetCode} ${facilityName}`}
                    size={212}
                    className="h-[212px] w-[212px]"
                />
            </div>

            <div className="mt-4">
                <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-3 py-1 text-[12.5px] font-semibold tracking-wide text-[#176c74] tabular-nums">
                    {assetCode}
                </span>

                <h3 className="mt-2.5 text-[16px] font-medium break-words text-[#17252c]">
                    {facilityName}
                </h3>

                <p className="mt-1 text-[13px] break-words text-[#566b72]">
                    {locationLabel}
                </p>

                <div className="mt-3 flex items-center justify-center gap-1.5 rounded-[12px] border border-[#e2eaec] bg-white px-3 py-2 text-[11.5px] text-[#475d64]">
                    <ExternalLink
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[#176c74]"
                    />
                    <span className="break-all select-all">{canonicalUrl}</span>
                </div>
            </div>

            {downloadError ? (
                <p
                    role="alert"
                    className="mt-3 rounded-[10px] border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[12px] font-medium text-[#b91c1c]"
                >
                    {downloadError}
                </p>
            ) : null}

            {showActions ? (
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={downloadingFormat !== null}
                        onClick={() => void handleDownloadSvg()}
                        className="min-h-[44px] w-full rounded-full border-[#d6e1e4] bg-white px-4 text-[13px] font-medium text-[#1b3942] hover:bg-[#eaf6f6]"
                    >
                        {downloadingFormat === 'svg' ? (
                            <Spinner aria-hidden="true" />
                        ) : (
                            <Download aria-hidden="true" className="h-4 w-4" />
                        )}
                        <span>Unduh SVG</span>
                    </Button>

                    <Button
                        type="button"
                        disabled={downloadingFormat !== null}
                        onClick={() => void handleDownloadPng()}
                        className="min-h-[44px] w-full rounded-full bg-[#183842] px-4 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.16)] hover:bg-[#1f4956]"
                    >
                        {downloadingFormat === 'png' ? (
                            <Spinner aria-hidden="true" />
                        ) : (
                            <Download aria-hidden="true" className="h-4 w-4" />
                        )}
                        <span>Unduh PNG</span>
                    </Button>
                </div>
            ) : null}
        </div>
    );
}
