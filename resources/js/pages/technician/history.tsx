import { Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Clock3,
    History,
    RotateCcw,
    Search,
    Star,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { LiveStatusPill } from '@/components/ruangrawat/live-status-pill';
import {
    MASTER_INPUT_CLASS,
    MASTER_SELECT_CLASS,
} from '@/components/ruangrawat/master-data-ui';
import { PriorityBadge } from '@/components/ruangrawat/priority-badge';
import { ReportPagination } from '@/components/ruangrawat/report-pagination';
import { StatusBadge } from '@/components/ruangrawat/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type {
    ReportStatusFilter,
    TechnicianHistoryPageProps,
} from '@/types/ruangrawat';

export default function TechnicianHistoryPage({
    history,
    summary,
    filters,
    statusOptions,
}: TechnicianHistoryPageProps) {
    const [searchInput, setSearchInput] = useState(filters.q);
    const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>(
        filters.status,
    );

    const searchInputRef = useRef(filters.q);
    const statusFilterRef = useRef<ReportStatusFilter>(filters.status);
    const searchTimerRef = useRef<number | null>(null);
    const lastServerKeyRef = useRef(`${filters.q}|${filters.status}`);

    const searchInputId = useId();
    const statusSelectId = useId();

    useEffect(() => {
        return () => {
            if (searchTimerRef.current !== null) {
                window.clearTimeout(searchTimerRef.current);
                searchTimerRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        const nextKey = `${filters.q}|${filters.status}`;

        if (nextKey === lastServerKeyRef.current) {
            return;
        }

        lastServerKeyRef.current = nextKey;
        setStatusFilter(filters.status);
        statusFilterRef.current = filters.status;

        if (searchTimerRef.current === null) {
            setSearchInput(filters.q);
            searchInputRef.current = filters.q;
        }
    }, [filters.q, filters.status]);

    function clearPendingSearch() {
        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
            searchTimerRef.current = null;
        }
    }

    function navigateWithFilters(
        nextSearch: string,
        nextStatus: ReportStatusFilter,
    ) {
        const params: Record<string, string> = {};

        if (nextSearch.trim() !== '') {
            params.q = nextSearch.trim();
        }

        if (nextStatus !== 'all') {
            params.status = nextStatus;
        }

        router.get('/technician/history', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    function handleSearchChange(value: string) {
        setSearchInput(value);
        searchInputRef.current = value;
        clearPendingSearch();

        searchTimerRef.current = window.setTimeout(() => {
            searchTimerRef.current = null;
            navigateWithFilters(
                searchInputRef.current,
                statusFilterRef.current,
            );
        }, 250);
    }

    function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearPendingSearch();
        navigateWithFilters(searchInputRef.current, statusFilterRef.current);
    }

    function handleStatusChange(nextStatus: ReportStatusFilter) {
        clearPendingSearch();
        setStatusFilter(nextStatus);
        statusFilterRef.current = nextStatus;
        navigateWithFilters(searchInputRef.current, nextStatus);
    }

    function handleResetFilters() {
        clearPendingSearch();
        setSearchInput('');
        setStatusFilter('all');
        searchInputRef.current = '';
        statusFilterRef.current = 'all';
        navigateWithFilters('', 'all');
    }

    const hasActiveFilters =
        searchInput.trim() !== '' || statusFilter !== 'all';

    return (
        <RuangRawatShell
            title="Riwayat Selesai"
            headerSearchPlaceholder="Cari riwayat perbaikan, aset, ruangan..."
            onSearch={handleSearchChange}
        >
            <section data-ui="hero-header">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <LiveStatusPill />

                    <Link
                        href="/technician/tasks"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-white/[0.14] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.22]"
                    >
                        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                        <span>Kembali ke Tugas Saya</span>
                    </Link>
                </div>

                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <h1 className="text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                            Riwayat Penyelesaian
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-[13px] font-normal text-white/90">
                            Rekap pekerjaan yang telah diajukan selesai,
                            kepatuhan terhadap batas SLA, dan ulasan dari
                            pelapor.
                        </p>
                    </div>

                    <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-4 py-2 text-[12px] text-white/95 backdrop-blur-md">
                        <span className="tabular-nums">
                            {summary.completed_total} selesai
                        </span>
                        <span aria-hidden="true" className="text-white/45">
                            ·
                        </span>
                        <span className="text-[#bae6fd] tabular-nums">
                            {summary.pending_confirmation} tunggu verifikasi
                        </span>
                        <span aria-hidden="true" className="text-white/45">
                            ·
                        </span>
                        <span className="text-[#bbf7d0] tabular-nums">
                            Tepat SLA {summary.sla_compliance_rate}%
                        </span>
                        <span aria-hidden="true" className="text-white/45">
                            ·
                        </span>
                        <span className="text-[#fde68a] tabular-nums">
                            Rating{' '}
                            {summary.average_rating !== null
                                ? `${summary.average_rating} / 5`
                                : '-'}
                        </span>
                    </div>
                </div>
            </section>

            <section className="mt-5">
                <BentoCard
                    title="Arsip Pekerjaan & Kepatuhan SLA"
                    subtitle={`Menampilkan ${history.total} catatan penyelesaian`}
                    icon={<History aria-hidden="true" className="h-4 w-4" />}
                >
                    <form
                        onSubmit={handleSearchSubmit}
                        className="mb-4 grid grid-cols-1 gap-2.5 rounded-[16px] bg-[#f4f8f9] p-3.5 sm:grid-cols-[1.6fr_1fr_auto]"
                    >
                        <div className="relative min-w-0">
                            <label htmlFor={searchInputId} className="sr-only">
                                Cari riwayat
                            </label>
                            <Search
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#566b72]"
                            />
                            <Input
                                id={searchInputId}
                                type="search"
                                value={searchInput}
                                onChange={(event) =>
                                    handleSearchChange(event.target.value)
                                }
                                placeholder="Cari kode tiket, nama fasilitas, ruangan..."
                                className={cn(
                                    MASTER_INPUT_CLASS,
                                    'bg-white pl-10',
                                )}
                            />
                        </div>

                        <div>
                            <label htmlFor={statusSelectId} className="sr-only">
                                Filter status riwayat
                            </label>
                            <select
                                id={statusSelectId}
                                value={statusFilter}
                                onChange={(event) =>
                                    handleStatusChange(
                                        event.target
                                            .value as ReportStatusFilter,
                                    )
                                }
                                className={cn(MASTER_SELECT_CLASS, 'bg-white')}
                            >
                                <option value="all">
                                    Semua Status Riwayat
                                </option>
                                {statusOptions.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {hasActiveFilters ? (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleResetFilters}
                                className="min-h-[44px] rounded-[12px] border-[#d6e1e4] bg-white px-4 text-[12.5px] font-medium text-[#1b3942] hover:bg-[#eaf6f6]"
                            >
                                <RotateCcw
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5"
                                />
                                <span>Reset</span>
                            </Button>
                        ) : null}
                    </form>

                    {history.data.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <History
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada riwayat yang cocok'
                                    : 'Belum ada riwayat pekerjaan selesai'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                Pekerjaan yang Anda ajukan selesai maupun yang
                                telah dikonfirmasi Admin akan tampil di sini.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {history.data.map((item) => (
                                <article
                                    key={item.id}
                                    className="rounded-[18px] border border-[#e3ecee] bg-[#f9fcfc] p-4"
                                >
                                    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/reports/${item.id}`}
                                                    className="rounded-[8px] bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#176c74] tabular-nums ring-1 ring-[#dce6e9] hover:underline"
                                                >
                                                    {item.code}
                                                </Link>
                                                <StatusBadge
                                                    status={item.status}
                                                />
                                                <PriorityBadge
                                                    priority={item.priority}
                                                />
                                                <span
                                                    className={cn(
                                                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                                                        item.is_sla_met
                                                            ? 'bg-[#e4f6ee] text-[#1b8a5a]'
                                                            : 'bg-[#fee2e2] text-[#b91c1c]',
                                                    )}
                                                >
                                                    {item.is_sla_met ? (
                                                        <CheckCircle2
                                                            aria-hidden="true"
                                                            className="h-3 w-3"
                                                        />
                                                    ) : (
                                                        <Clock3
                                                            aria-hidden="true"
                                                            className="h-3 w-3"
                                                        />
                                                    )}
                                                    <span>
                                                        {item.is_sla_met
                                                            ? 'Tepat SLA'
                                                            : 'Lewat SLA'}
                                                    </span>
                                                </span>
                                            </div>

                                            <h3 className="mt-2.5 text-[15px] font-semibold text-[#17252c]">
                                                {item.facility_name}
                                            </h3>
                                            <p className="mt-0.5 text-[12px] text-[#566b72]">
                                                {[
                                                    item.facility_asset_code,
                                                    item.building_code,
                                                    item.room_name,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}{' '}
                                                — {item.location_detail}
                                            </p>

                                            {item.resolution_note ? (
                                                <p className="mt-2 rounded-[12px] bg-white px-3 py-2 text-[12.5px] leading-relaxed text-[#1a2c33] ring-1 ring-[#edf2f4]">
                                                    {item.resolution_note}
                                                </p>
                                            ) : null}

                                            {item.rating !== null ? (
                                                <div className="mt-2.5 inline-flex flex-wrap items-center gap-2 rounded-[12px] border border-[#fde68a] bg-[#fffbeb] px-3 py-1.5 text-[12px] text-[#92400e]">
                                                    <Star
                                                        aria-hidden="true"
                                                        className="h-3.5 w-3.5 fill-[#f59e0b] text-[#f59e0b]"
                                                    />
                                                    <span className="font-semibold tabular-nums">
                                                        {item.rating} / 5
                                                    </span>
                                                    {item.rating_comment ? (
                                                        <span className="text-[#78350f]">
                                                            — "
                                                            {
                                                                item.rating_comment
                                                            }
                                                            "
                                                        </span>
                                                    ) : null}
                                                </div>
                                            ) : null}

                                            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-[#566b72] tabular-nums">
                                                <span>
                                                    Diajukan:{' '}
                                                    {item.submitted_at_label ??
                                                        '-'}
                                                </span>
                                                {item.resolved_at_label ? (
                                                    <span>
                                                        Dikonfirmasi Selesai:{' '}
                                                        {item.resolved_at_label}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>

                                        <Link
                                            href={`/reports/${item.id}`}
                                            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full border border-[#d6e1e4] bg-white px-4 text-[12.5px] font-medium text-[#1b3942] transition-colors hover:bg-[#eaf6f6]"
                                        >
                                            <span>Detail</span>
                                            <ArrowRight
                                                aria-hidden="true"
                                                className="h-3.5 w-3.5"
                                            />
                                        </Link>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    <ReportPagination paginator={history} />
                </BentoCard>
            </section>
        </RuangRawatShell>
    );
}
