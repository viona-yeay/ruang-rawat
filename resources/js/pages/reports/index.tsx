import { Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Building2,
    Camera,
    Clock3,
    Eye,
    FilePlus2,
    FileText,
    MapPin,
    RotateCcw,
    Search,
    ShieldCheck,
    Wrench,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { DamageCategoryIcon } from '@/components/ruangrawat/damage-category-icon';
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
    PelaporReportsPageProps,
    ReportListTab,
    ReportPriorityFilter,
    ReportStatus,
    ReportStatusFilter,
} from '@/types/ruangrawat';

const TERMINAL_STATUSES = new Set<ReportStatus>([
    'selesai',
    'ditolak',
    'dibatalkan',
]);

export default function PelaporReportsIndexPage({
    reports,
    tab,
    counts,
    filters,
    statusOptions,
    priorityOptions,
}: PelaporReportsPageProps) {
    const [activeTab, setActiveTab] = useState<ReportListTab>(filters.tab);
    const [searchInput, setSearchInput] = useState(filters.q);
    const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>(
        filters.status,
    );
    const [priorityFilter, setPriorityFilter] = useState<ReportPriorityFilter>(
        filters.priority,
    );

    const activeTabRef = useRef<ReportListTab>(filters.tab);
    const searchInputRef = useRef(filters.q);
    const statusFilterRef = useRef<ReportStatusFilter>(filters.status);
    const priorityFilterRef = useRef<ReportPriorityFilter>(filters.priority);
    const searchTimerRef = useRef<number | null>(null);
    const lastServerFiltersKeyRef = useRef(
        `${filters.tab}|${filters.q}|${filters.status}|${filters.priority}`,
    );

    const searchInputId = useId();
    const statusSelectId = useId();
    const prioritySelectId = useId();

    useEffect(() => {
        return () => {
            if (searchTimerRef.current !== null) {
                window.clearTimeout(searchTimerRef.current);
                searchTimerRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        const nextKey = `${filters.tab}|${filters.q}|${filters.status}|${filters.priority}`;

        if (nextKey === lastServerFiltersKeyRef.current) {
            return;
        }

        lastServerFiltersKeyRef.current = nextKey;
        setActiveTab(filters.tab);
        setStatusFilter(filters.status);
        setPriorityFilter(filters.priority);
        activeTabRef.current = filters.tab;
        statusFilterRef.current = filters.status;
        priorityFilterRef.current = filters.priority;

        if (searchTimerRef.current === null) {
            setSearchInput(filters.q);
            searchInputRef.current = filters.q;
        }
    }, [filters.tab, filters.q, filters.status, filters.priority]);

    function clearPendingSearch() {
        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
            searchTimerRef.current = null;
        }
    }

    function navigateWithFilters(
        nextTab: ReportListTab,
        nextSearch: string,
        nextStatus: ReportStatusFilter,
        nextPriority: ReportPriorityFilter,
    ) {
        const params: Record<string, string> = {};

        if (nextTab === 'watched') {
            params.tab = 'watched';
        }

        if (nextSearch.trim() !== '') {
            params.q = nextSearch.trim();
        }

        if (nextStatus !== 'all') {
            params.status = nextStatus;
        }

        if (nextPriority !== 'all') {
            params.priority = nextPriority;
        }

        router.get('/reports', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    function handleTabChange(nextTab: ReportListTab) {
        clearPendingSearch();
        setActiveTab(nextTab);
        activeTabRef.current = nextTab;
        navigateWithFilters(
            nextTab,
            searchInputRef.current,
            statusFilterRef.current,
            priorityFilterRef.current,
        );
    }

    function handleSearchChange(value: string) {
        setSearchInput(value);
        searchInputRef.current = value;
        clearPendingSearch();

        searchTimerRef.current = window.setTimeout(() => {
            searchTimerRef.current = null;
            navigateWithFilters(
                activeTabRef.current,
                searchInputRef.current,
                statusFilterRef.current,
                priorityFilterRef.current,
            );
        }, 250);
    }

    function handleSearchSubmit(event?: FormEvent<HTMLFormElement>) {
        event?.preventDefault();
        clearPendingSearch();
        navigateWithFilters(
            activeTabRef.current,
            searchInputRef.current,
            statusFilterRef.current,
            priorityFilterRef.current,
        );
    }

    function handleStatusChange(nextStatus: ReportStatusFilter) {
        clearPendingSearch();
        setStatusFilter(nextStatus);
        statusFilterRef.current = nextStatus;
        navigateWithFilters(
            activeTabRef.current,
            searchInputRef.current,
            nextStatus,
            priorityFilterRef.current,
        );
    }

    function handlePriorityChange(nextPriority: ReportPriorityFilter) {
        clearPendingSearch();
        setPriorityFilter(nextPriority);
        priorityFilterRef.current = nextPriority;
        navigateWithFilters(
            activeTabRef.current,
            searchInputRef.current,
            statusFilterRef.current,
            nextPriority,
        );
    }

    function handleResetFilters() {
        clearPendingSearch();
        setSearchInput('');
        setStatusFilter('all');
        setPriorityFilter('all');
        searchInputRef.current = '';
        statusFilterRef.current = 'all';
        priorityFilterRef.current = 'all';
        navigateWithFilters(activeTabRef.current, '', 'all', 'all');
    }

    const hasActiveFilters =
        searchInput.trim() !== '' ||
        statusFilter !== 'all' ||
        priorityFilter !== 'all';

    const currentTabLabel =
        activeTab === 'watched' ? 'Laporan yang Diikuti' : 'Laporan Saya';

    return (
        <RuangRawatShell
            title="Daftar Laporan"
            headerSearchPlaceholder="Cari kode tiket, fasilitas, lokasi, atau teknisi..."
            onSearch={handleSearchChange}
        >
            <section data-ui="hero-header">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <h1 className="text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                            Daftar Laporan
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-[13px] font-normal text-white/90">
                            Kelola laporan kerusakan yang Anda buat serta pantau
                            perkembangan laporan fasilitas bersama yang Anda
                            ikuti.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-3.5 py-2 text-[12px] text-white/95 backdrop-blur-md">
                            <span className="tabular-nums">
                                {counts.mine} laporan saya
                            </span>
                            <span aria-hidden="true" className="text-white/45">
                                ·
                            </span>
                            <span className="text-[#bae6fd] tabular-nums">
                                {counts.watched} diikuti
                            </span>
                        </div>

                        <Link
                            href="/reports/create"
                            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                        >
                            <span>Buat Laporan Baru</span>
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                                <FilePlus2
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5"
                                />
                            </span>
                        </Link>
                    </div>
                </div>
            </section>

            <section className="mt-5">
                <BentoCard
                    title={currentTabLabel}
                    subtitle={`Menampilkan ${reports.total} laporan pada daftar ${currentTabLabel.toLowerCase()}`}
                    icon={
                        activeTab === 'watched' ? (
                            <Eye aria-hidden="true" className="h-4 w-4" />
                        ) : (
                            <FileText aria-hidden="true" className="h-4 w-4" />
                        )
                    }
                    headerRight={
                        <div
                            role="tablist"
                            aria-label="Kategori daftar laporan"
                            className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#eef3f5] p-1"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === 'mine'}
                                onClick={() => handleTabChange('mine')}
                                className={cn(
                                    'inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[12.5px] transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                    activeTab === 'mine'
                                        ? 'bg-[#183842] font-medium text-white shadow-2xs'
                                        : 'font-medium text-[#475d64] hover:text-[#17252c]',
                                )}
                            >
                                <span>Laporan Saya</span>
                                <span
                                    className={cn(
                                        'rounded-full px-2 py-0.5 text-[11px] tabular-nums',
                                        activeTab === 'mine'
                                            ? 'bg-white/15 text-white'
                                            : 'bg-white text-[#176c74]',
                                    )}
                                >
                                    {counts.mine}
                                </span>
                            </button>

                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === 'watched'}
                                onClick={() => handleTabChange('watched')}
                                className={cn(
                                    'inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[12.5px] transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                    activeTab === 'watched'
                                        ? 'bg-[#183842] font-medium text-white shadow-2xs'
                                        : 'font-medium text-[#475d64] hover:text-[#17252c]',
                                )}
                            >
                                <span>Laporan yang Diikuti</span>
                                <span
                                    className={cn(
                                        'rounded-full px-2 py-0.5 text-[11px] tabular-nums',
                                        activeTab === 'watched'
                                            ? 'bg-white/15 text-white'
                                            : 'bg-white text-[#176c74]',
                                    )}
                                >
                                    {counts.watched}
                                </span>
                            </button>
                        </div>
                    }
                >
                    <form
                        onSubmit={handleSearchSubmit}
                        className="mb-5 flex flex-col gap-3 rounded-[16px] bg-[#f4f8f9] p-3.5 lg:flex-row lg:items-center"
                    >
                        <div className="relative min-w-0 flex-1">
                            <label htmlFor={searchInputId} className="sr-only">
                                Cari laporan berdasarkan kode, fasilitas, atau
                                lokasi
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
                                placeholder="Cari kode tiket, nama fasilitas, ruangan, atau deskripsi..."
                                className={cn(
                                    MASTER_INPUT_CLASS,
                                    'bg-white pl-10',
                                )}
                            />
                        </div>

                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                            <div className="sm:w-48">
                                <label
                                    htmlFor={statusSelectId}
                                    className="sr-only"
                                >
                                    Filter status laporan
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
                                    className={cn(
                                        MASTER_SELECT_CLASS,
                                        'bg-white',
                                    )}
                                >
                                    <option value="all">Semua Status</option>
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

                            <div className="sm:w-44">
                                <label
                                    htmlFor={prioritySelectId}
                                    className="sr-only"
                                >
                                    Filter prioritas laporan
                                </label>
                                <select
                                    id={prioritySelectId}
                                    value={priorityFilter}
                                    onChange={(event) =>
                                        handlePriorityChange(
                                            event.target
                                                .value as ReportPriorityFilter,
                                        )
                                    }
                                    className={cn(
                                        MASTER_SELECT_CLASS,
                                        'bg-white',
                                    )}
                                >
                                    <option value="all">Semua Prioritas</option>
                                    {priorityOptions.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            Prioritas {option.label}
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
                        </div>
                    </form>

                    {tab === 'watched' ? (
                        <div className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-[#dce8ea] bg-[#f4f9fa] p-3 text-[12.5px] text-[#475d64]">
                            <ShieldCheck
                                aria-hidden="true"
                                className="mt-0.5 h-4 w-4 shrink-0 text-[#176c74]"
                            />
                            <span>
                                Untuk menjaga privasi, identitas pelapor utama
                                pada laporan yang Anda ikuti ditampilkan sebagai{' '}
                                <strong className="font-medium text-[#17252c]">
                                    Pelapor Terdaftar
                                </strong>
                                .
                            </span>
                        </div>
                    ) : null}

                    {reports.data.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            {activeTab === 'watched' ? (
                                <Eye
                                    aria-hidden="true"
                                    className="mx-auto h-8 w-8 text-[#176c74]"
                                />
                            ) : (
                                <FileText
                                    aria-hidden="true"
                                    className="mx-auto h-8 w-8 text-[#176c74]"
                                />
                            )}
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada laporan yang cocok dengan filter'
                                    : activeTab === 'watched'
                                      ? 'Belum ada laporan yang Anda ikuti'
                                      : 'Anda belum mengirim laporan kerusakan'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                {hasActiveFilters
                                    ? 'Ubah kata kunci pencarian, status, atau tingkat prioritas untuk menampilkan laporan lainnya.'
                                    : activeTab === 'watched'
                                      ? 'Saat memilih fasilitas yang sudah memiliki tiket aktif, Anda dapat menekan Ikuti Laporan untuk memantau progresnya di sini.'
                                      : 'Temukan fasilitas kampus yang mengalami kendala? Buat laporan baru atau pindai QR pada aset.'}
                            </p>
                            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                                {hasActiveFilters ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleResetFilters}
                                        className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#1b3942]"
                                    >
                                        Reset Filter
                                    </Button>
                                ) : activeTab === 'watched' ? (
                                    <Link
                                        href="/facilities"
                                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[#1f4956]"
                                    >
                                        <Building2
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Jelajahi Fasilitas Kampus</span>
                                    </Link>
                                ) : (
                                    <Link
                                        href="/reports/create"
                                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[#1f4956]"
                                    >
                                        <FilePlus2
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Buat Laporan Pertama</span>
                                    </Link>
                                )}
                            </div>
                        </div>
                    ) : (
                        <ul className="space-y-3">
                            {reports.data.map((report) => (
                                <li
                                    key={report.id}
                                    className="rounded-[18px] border border-[#e3ecee] bg-[#f9fcfc] p-4 transition-colors hover:border-[#b7d6da] hover:bg-white"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded-[9px] bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#176c74] tabular-nums ring-1 ring-[#dce6e9]">
                                                {report.code}
                                            </span>
                                            <StatusBadge
                                                status={report.status}
                                            />
                                            <PriorityBadge
                                                priority={report.priority}
                                            />
                                            {report.is_overdue ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[10.5px] font-medium text-[#b91c1c]">
                                                    <Clock3
                                                        aria-hidden="true"
                                                        className="h-3 w-3"
                                                    />
                                                    <span>Melewati SLA</span>
                                                </span>
                                            ) : null}
                                            {report.is_invalid_flagged ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[10.5px] font-medium text-[#92400e]">
                                                    <AlertTriangle
                                                        aria-hidden="true"
                                                        className="h-3 w-3"
                                                    />
                                                    <span>
                                                        Ditandai Tidak Valid
                                                    </span>
                                                </span>
                                            ) : null}
                                        </div>

                                        <div className="flex items-center gap-2 text-[11.5px] text-[#566b72]">
                                            {report.photos_count > 0 ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-medium text-[#475d64] tabular-nums ring-1 ring-[#e2eaec]">
                                                    <Camera
                                                        aria-hidden="true"
                                                        className="h-3 w-3 text-[#176c74]"
                                                    />
                                                    <span>
                                                        {report.photos_count}{' '}
                                                        foto
                                                    </span>
                                                </span>
                                            ) : null}
                                            {report.created_at_human ? (
                                                <span>
                                                    {report.created_at_human}
                                                </span>
                                            ) : null}
                                        </div>
                                    </div>

                                    <div className="mt-3">
                                        <h3 className="text-[15px] leading-snug font-medium text-[#17252c]">
                                            <Link
                                                href={`/reports/${report.id}`}
                                                className="hover:text-[#176c74] hover:underline focus-visible:underline focus-visible:outline-none"
                                            >
                                                {report.facility_name}
                                            </Link>
                                            <span className="ml-2 text-[12px] font-normal text-[#566b72] tabular-nums">
                                                ({report.facility_asset_code})
                                            </span>
                                        </h3>

                                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#475d64]">
                                            <span className="inline-flex items-center gap-1.5">
                                                <MapPin
                                                    aria-hidden="true"
                                                    className="h-3.5 w-3.5 shrink-0 text-[#17878f]"
                                                />
                                                <span>
                                                    {[
                                                        report.building_code,
                                                        report.room_name,
                                                        report.location_detail,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </span>
                                            </span>

                                            {report.category_name ? (
                                                <span className="inline-flex items-center gap-1 rounded-full border border-[#e2eaec] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#374c54]">
                                                    <DamageCategoryIcon
                                                        name={
                                                            report.category_icon ??
                                                            'wrench'
                                                        }
                                                        className="h-3 w-3 text-[#176c74]"
                                                    />
                                                    <span>
                                                        {report.category_name}
                                                    </span>
                                                </span>
                                            ) : null}
                                        </div>

                                        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed break-words text-[#374c54]">
                                            {report.description}
                                        </p>
                                    </div>

                                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ebf1f3] pt-3 text-[12px]">
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#475d64]">
                                            {tab === 'watched' ? (
                                                <span>
                                                    Pelapor:{' '}
                                                    <strong className="font-medium text-[#17252c]">
                                                        {report.reporter_name}
                                                    </strong>
                                                </span>
                                            ) : null}

                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#1a2c33] ring-1 ring-[#e2eaec]">
                                                <Wrench
                                                    aria-hidden="true"
                                                    className="h-3.5 w-3.5 text-[#176c74]"
                                                />
                                                <span>
                                                    {report.assigned_technician_name
                                                        ? `Teknisi: ${report.assigned_technician_name}`
                                                        : TERMINAL_STATUSES.has(
                                                                report.status,
                                                            )
                                                          ? 'Tidak ditugaskan'
                                                          : 'Menunggu penugasan Admin'}
                                                </span>
                                            </span>

                                            {report.sla_due_label ? (
                                                <span
                                                    className={cn(
                                                        'tabular-nums',
                                                        report.is_overdue
                                                            ? 'font-medium text-[#b91c1c]'
                                                            : 'text-[#566b72]',
                                                    )}
                                                >
                                                    Target SLA:{' '}
                                                    {report.sla_due_label}
                                                </span>
                                            ) : null}
                                        </div>

                                        <Link
                                            href={`/reports/${report.id}`}
                                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#183842] px-4 text-[12.5px] font-medium text-white shadow-2xs transition-colors hover:bg-[#1f4956] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                        >
                                            <span>Lihat Detail</span>
                                            <ArrowRight
                                                aria-hidden="true"
                                                className="h-3.5 w-3.5"
                                            />
                                        </Link>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}

                    <ReportPagination paginator={reports} />
                </BentoCard>
            </section>
        </RuangRawatShell>
    );
}
