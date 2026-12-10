import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PaginatedData } from '@/types/ruangrawat';

function normalizePageLabel(rawLabel: string): string {
    return rawLabel
        .replace(/&laquo;|&raquo;/g, '')
        .replace(/Previous/i, 'Sebelumnya')
        .replace(/Next/i, 'Berikutnya')
        .trim();
}

export function ReportPagination<T>({
    paginator,
}: {
    paginator: PaginatedData<T>;
}) {
    if (paginator.last_page <= 1) {
        return null;
    }

    const numericLinks = paginator.links.slice(1, -1);

    return (
        <nav
            aria-label="Navigasi halaman daftar laporan"
            className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-[#ebf1f3] pt-4 sm:flex-row"
        >
            <p className="text-[12px] text-[#566b72] tabular-nums">
                Menampilkan {paginator.from ?? 0} - {paginator.to ?? 0} dari{' '}
                {paginator.total} laporan
            </p>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
                {paginator.prev_page_url ? (
                    <Link
                        href={paginator.prev_page_url}
                        preserveScroll
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#d6e1e4] bg-white px-3.5 text-[12px] font-medium text-[#1b3942] transition-colors hover:bg-[#eaf6f6] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                    >
                        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                        <span>Sebelumnya</span>
                    </Link>
                ) : (
                    <span
                        aria-disabled="true"
                        className="inline-flex min-h-[44px] cursor-not-allowed items-center gap-1 rounded-full border border-[#e6edf0] bg-[#f8fbfc] px-3.5 text-[12px] font-medium text-[#94a3b8]"
                    >
                        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                        <span>Sebelumnya</span>
                    </span>
                )}

                {numericLinks.map((link, index) => {
                    const label = normalizePageLabel(link.label);

                    if (!link.url) {
                        return (
                            <span
                                key={`${label}-${index}`}
                                className="inline-flex min-h-[44px] min-w-[40px] items-center justify-center px-2 text-[12px] text-[#64748b]"
                            >
                                {label}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={`${label}-${index}`}
                            href={link.url}
                            preserveScroll
                            aria-current={link.active ? 'page' : undefined}
                            className={cn(
                                'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-3 text-[12px] font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                link.active
                                    ? 'bg-[#183842] text-white shadow-2xs'
                                    : 'border border-[#d6e1e4] bg-white text-[#1b3942] hover:bg-[#eaf6f6]',
                            )}
                        >
                            {label}
                        </Link>
                    );
                })}

                {paginator.next_page_url ? (
                    <Link
                        href={paginator.next_page_url}
                        preserveScroll
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#d6e1e4] bg-white px-3.5 text-[12px] font-medium text-[#1b3942] transition-colors hover:bg-[#eaf6f6] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                    >
                        <span>Berikutnya</span>
                        <ChevronRight aria-hidden="true" className="h-4 w-4" />
                    </Link>
                ) : (
                    <span
                        aria-disabled="true"
                        className="inline-flex min-h-[44px] cursor-not-allowed items-center gap-1 rounded-full border border-[#e6edf0] bg-[#f8fbfc] px-3.5 text-[12px] font-medium text-[#94a3b8]"
                    >
                        <span>Berikutnya</span>
                        <ChevronRight aria-hidden="true" className="h-4 w-4" />
                    </span>
                )}
            </div>
        </nav>
    );
}
