import { Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    Clock3,
    Download,
    FilePlus2,
    FileText,
    RotateCcw,
    Search,
    UserCheck,
    UserPlus,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import {
    MASTER_ERROR_CLASS,
    MASTER_INPUT_CLASS,
    MASTER_SELECT_CLASS,
    MASTER_TEXTAREA_CLASS,
} from '@/components/ruangrawat/master-data-ui';
import { ModalDialog } from '@/components/ruangrawat/modal-dialog';
import { PriorityBadge } from '@/components/ruangrawat/priority-badge';
import { ReportPagination } from '@/components/ruangrawat/report-pagination';
import { StatusBadge } from '@/components/ruangrawat/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type {
    AdminReportsPageProps,
    ReportListItem,
    ReportPriorityFilter,
    ReportStatus,
    ReportStatusFilter,
} from '@/types/ruangrawat';

const TERMINAL_STATUSES = new Set<ReportStatus>([
    'selesai',
    'ditolak',
    'dibatalkan',
]);

export default function AdminReportsIndexPage({
    reports,
    filters,
    selectedTechnician,
    buildings,
    categories,
    technicians,
    statusOptions,
    priorityOptions,
    summary,
}: AdminReportsPageProps) {
    const [searchInput, setSearchInput] = useState(filters.q);
    const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>(
        filters.status,
    );
    const [priorityFilter, setPriorityFilter] = useState<ReportPriorityFilter>(
        filters.priority,
    );
    const [buildingFilter, setBuildingFilter] = useState(filters.building_id);
    const [categoryFilter, setCategoryFilter] = useState(filters.category_id);
    const [technicianFilter, setTechnicianFilter] = useState(
        filters.technician_id,
    );
    const [overdueFilter, setOverdueFilter] = useState(filters.overdue);
    const [invalidFlaggedFilter, setInvalidFlaggedFilter] = useState(
        filters.invalid_flagged,
    );
    const [assignTarget, setAssignTarget] = useState<ReportListItem | null>(
        null,
    );

    const assignForm = useForm<{
        technician_id: string;
        priority: string;
        note: string;
        status?: string;
    }>({
        technician_id: '',
        priority: '',
        note: '',
    });

    const searchInputRef = useRef(filters.q);
    const statusFilterRef = useRef<ReportStatusFilter>(filters.status);
    const priorityFilterRef = useRef<ReportPriorityFilter>(filters.priority);
    const buildingFilterRef = useRef(filters.building_id);
    const categoryFilterRef = useRef(filters.category_id);
    const technicianFilterRef = useRef(filters.technician_id);
    const overdueFilterRef = useRef(filters.overdue);
    const invalidFlaggedFilterRef = useRef(filters.invalid_flagged);
    const searchTimerRef = useRef<number | null>(null);

    const lastServerFiltersKeyRef = useRef(
        `${filters.q}|${filters.status}|${filters.priority}|${filters.building_id}|${filters.category_id}|${filters.technician_id}|${filters.overdue}|${filters.invalid_flagged}`,
    );

    const searchInputId = useId();
    const statusSelectId = useId();
    const prioritySelectId = useId();
    const buildingSelectId = useId();
    const categorySelectId = useId();
    const technicianSelectId = useId();
    const quickAssignTechId = useId();
    const quickAssignPriorityId = useId();
    const quickAssignNoteId = useId();

    const activeTechnicians = technicians.filter((tech) => tech.is_active);

    useEffect(() => {
        return () => {
            if (searchTimerRef.current !== null) {
                window.clearTimeout(searchTimerRef.current);
                searchTimerRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        const nextKey = `${filters.q}|${filters.status}|${filters.priority}|${filters.building_id}|${filters.category_id}|${filters.technician_id}|${filters.overdue}|${filters.invalid_flagged}`;

        if (nextKey === lastServerFiltersKeyRef.current) {
            return;
        }

        lastServerFiltersKeyRef.current = nextKey;
        setStatusFilter(filters.status);
        setPriorityFilter(filters.priority);
        setBuildingFilter(filters.building_id);
        setCategoryFilter(filters.category_id);
        setTechnicianFilter(filters.technician_id);
        setOverdueFilter(filters.overdue);
        setInvalidFlaggedFilter(filters.invalid_flagged);

        statusFilterRef.current = filters.status;
        priorityFilterRef.current = filters.priority;
        buildingFilterRef.current = filters.building_id;
        categoryFilterRef.current = filters.category_id;
        technicianFilterRef.current = filters.technician_id;
        overdueFilterRef.current = filters.overdue;
        invalidFlaggedFilterRef.current = filters.invalid_flagged;

        if (searchTimerRef.current === null) {
            setSearchInput(filters.q);
            searchInputRef.current = filters.q;
        }
    }, [
        filters.q,
        filters.status,
        filters.priority,
        filters.building_id,
        filters.category_id,
        filters.technician_id,
        filters.overdue,
        filters.invalid_flagged,
    ]);

    function clearPendingSearch() {
        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
            searchTimerRef.current = null;
        }
    }

    function navigateWithFilters(
        nextSearch: string,
        nextStatus: ReportStatusFilter,
        nextPriority: ReportPriorityFilter,
        nextBuildingId: string,
        nextCategoryId: string,
        nextTechnicianId: string,
        nextOverdue: boolean,
        nextInvalidFlagged = invalidFlaggedFilterRef.current,
    ) {
        const params: Record<string, string> = {};

        if (nextSearch.trim() !== '') {
            params.q = nextSearch.trim();
        }

        if (nextStatus !== 'all') {
            params.status = nextStatus;
        }

        if (nextPriority !== 'all') {
            params.priority = nextPriority;
        }

        if (nextBuildingId !== '') {
            params.building_id = nextBuildingId;
        }

        if (nextCategoryId !== '') {
            params.category_id = nextCategoryId;
        }

        if (nextTechnicianId !== '') {
            params.technician_id = nextTechnicianId;
        }

        if (nextOverdue) {
            params.overdue = '1';
        }

        if (nextInvalidFlagged) {
            params.invalid_flagged = '1';
        }

        router.get('/reports', params, {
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
                priorityFilterRef.current,
                buildingFilterRef.current,
                categoryFilterRef.current,
                technicianFilterRef.current,
                overdueFilterRef.current,
            );
        }, 250);
    }

    function handleSearchSubmit(event?: FormEvent<HTMLFormElement>) {
        event?.preventDefault();
        clearPendingSearch();
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            priorityFilterRef.current,
            buildingFilterRef.current,
            categoryFilterRef.current,
            technicianFilterRef.current,
            overdueFilterRef.current,
        );
    }

    function handleStatusChange(nextStatus: ReportStatusFilter) {
        clearPendingSearch();
        setStatusFilter(nextStatus);
        statusFilterRef.current = nextStatus;
        navigateWithFilters(
            searchInputRef.current,
            nextStatus,
            priorityFilterRef.current,
            buildingFilterRef.current,
            categoryFilterRef.current,
            technicianFilterRef.current,
            overdueFilterRef.current,
        );
    }

    function handlePriorityChange(nextPriority: ReportPriorityFilter) {
        clearPendingSearch();
        setPriorityFilter(nextPriority);
        priorityFilterRef.current = nextPriority;
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            nextPriority,
            buildingFilterRef.current,
            categoryFilterRef.current,
            technicianFilterRef.current,
            overdueFilterRef.current,
        );
    }

    function handleBuildingChange(nextBuildingId: string) {
        clearPendingSearch();
        setBuildingFilter(nextBuildingId);
        buildingFilterRef.current = nextBuildingId;
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            priorityFilterRef.current,
            nextBuildingId,
            categoryFilterRef.current,
            technicianFilterRef.current,
            overdueFilterRef.current,
        );
    }

    function handleCategoryChange(nextCategoryId: string) {
        clearPendingSearch();
        setCategoryFilter(nextCategoryId);
        categoryFilterRef.current = nextCategoryId;
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            priorityFilterRef.current,
            buildingFilterRef.current,
            nextCategoryId,
            technicianFilterRef.current,
            overdueFilterRef.current,
        );
    }

    function handleTechnicianChange(nextTechnicianId: string) {
        clearPendingSearch();
        setTechnicianFilter(nextTechnicianId);
        technicianFilterRef.current = nextTechnicianId;
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            priorityFilterRef.current,
            buildingFilterRef.current,
            categoryFilterRef.current,
            nextTechnicianId,
            overdueFilterRef.current,
        );
    }

    function handleOverdueToggle() {
        clearPendingSearch();
        const nextOverdue = !overdueFilterRef.current;
        setOverdueFilter(nextOverdue);
        overdueFilterRef.current = nextOverdue;
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            priorityFilterRef.current,
            buildingFilterRef.current,
            categoryFilterRef.current,
            technicianFilterRef.current,
            nextOverdue,
            invalidFlaggedFilterRef.current,
        );
    }

    function handleInvalidFlaggedToggle() {
        clearPendingSearch();
        const nextInvalidFlagged = !invalidFlaggedFilterRef.current;
        setInvalidFlaggedFilter(nextInvalidFlagged);
        invalidFlaggedFilterRef.current = nextInvalidFlagged;
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            priorityFilterRef.current,
            buildingFilterRef.current,
            categoryFilterRef.current,
            technicianFilterRef.current,
            overdueFilterRef.current,
            nextInvalidFlagged,
        );
    }

    function handlePendingConfirmationToggle() {
        handleStatusChange(
            statusFilterRef.current === 'menunggu_konfirmasi'
                ? 'all'
                : 'menunggu_konfirmasi',
        );
    }

    function openQuickAssignModal(report: ReportListItem) {
        assignForm.clearErrors();
        assignForm.setData({
            technician_id: activeTechnicians[0]
                ? String(activeTechnicians[0].id)
                : '',
            priority: report.priority,
            note: '',
        });
        setAssignTarget(report);
    }

    function handleQuickAssignSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!assignTarget) {
            return;
        }

        assignForm.transform((data) => ({
            technician_id: data.technician_id ? Number(data.technician_id) : '',
            priority: data.priority || undefined,
            note: data.note,
        }));

        assignForm.post(`/reports/${assignTarget.id}/assign`, {
            preserveScroll: true,
            onSuccess: () => {
                setAssignTarget(null);
                assignForm.reset();
            },
        });
    }

    function handleResetFilters() {
        clearPendingSearch();
        setSearchInput('');
        setStatusFilter('all');
        setPriorityFilter('all');
        setBuildingFilter('');
        setCategoryFilter('');
        setTechnicianFilter('');
        setOverdueFilter(false);
        setInvalidFlaggedFilter(false);

        searchInputRef.current = '';
        statusFilterRef.current = 'all';
        priorityFilterRef.current = 'all';
        buildingFilterRef.current = '';
        categoryFilterRef.current = '';
        technicianFilterRef.current = '';
        overdueFilterRef.current = false;
        invalidFlaggedFilterRef.current = false;

        navigateWithFilters('', 'all', 'all', '', '', '', false, false);
    }

    const hasActiveFilters =
        searchInput.trim() !== '' ||
        statusFilter !== 'all' ||
        priorityFilter !== 'all' ||
        buildingFilter !== '' ||
        categoryFilter !== '' ||
        technicianFilter !== '' ||
        overdueFilter ||
        invalidFlaggedFilter;

    function buildExportUrl(format: 'csv' | 'xlsx' | 'pdf'): string {
        const params = new URLSearchParams();
        params.set('format', format);

        if (searchInput.trim() !== '') {
            params.set('q', searchInput.trim());
        }

        if (statusFilter !== 'all') {
            params.set('status', statusFilter);
        }

        if (priorityFilter !== 'all') {
            params.set('priority', priorityFilter);
        }

        if (buildingFilter !== '') {
            params.set('building_id', buildingFilter);
        }

        if (categoryFilter !== '') {
            params.set('category_id', categoryFilter);
        }

        if (technicianFilter !== '') {
            params.set('technician_id', technicianFilter);
        }

        if (overdueFilter) {
            params.set('overdue', '1');
        }

        if (invalidFlaggedFilter) {
            params.set('invalid_flagged', '1');
        }

        return `/reports/export?${params.toString()}`;
    }

    const resolvedTechnicianChipName =
        selectedTechnician?.name ??
        technicians.find((item) => String(item.id) === technicianFilter)
            ?.name ??
        `Teknisi #${technicianFilter}`;

    return (
        <RuangRawatShell
            title="Antrean Laporan Masuk"
            headerSearchPlaceholder="Cari kode tiket, pelapor, fasilitas, teknisi..."
            onSearch={handleSearchChange}
        >
            <section data-ui="hero-header">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <h1 className="text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                            Antrean Laporan Masuk
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-[13px] font-normal text-white/90">
                            Pantau seluruh laporan kerusakan kampus, saring
                            berdasarkan SLA atau teknisi, dan telusuri rincian
                            penanganan setiap tiket.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-3.5 py-2 text-[12px] text-white/95 backdrop-blur-md">
                            <span className="tabular-nums">
                                {summary.total} total
                            </span>
                            <span aria-hidden="true" className="text-white/45">
                                ·
                            </span>
                            <span className="text-[#fed7aa] tabular-nums">
                                {summary.waiting} menunggu
                            </span>
                            <span aria-hidden="true" className="text-white/45">
                                ·
                            </span>
                            <span className="text-[#bbf7d0] tabular-nums">
                                {summary.in_progress} diproses
                            </span>
                            <span aria-hidden="true" className="text-white/45">
                                ·
                            </span>
                            <span className="text-[#fecaca] tabular-nums">
                                {summary.overdue} lewat SLA
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-white/[0.18] bg-white/[0.12] p-1 backdrop-blur-md">
                            <span className="inline-flex items-center gap-1.5 pl-2.5 text-[11.5px] font-medium text-white/90">
                                <Download
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5"
                                />
                                <span>Ekspor:</span>
                            </span>
                            {(
                                [
                                    { format: 'csv', label: 'CSV' },
                                    { format: 'xlsx', label: 'Excel' },
                                    { format: 'pdf', label: 'PDF' },
                                ] as const
                            ).map((item) => (
                                <a
                                    key={item.format}
                                    href={buildExportUrl(item.format)}
                                    download
                                    className="inline-flex min-h-[36px] items-center rounded-full bg-white/[0.18] px-3 text-[11.5px] font-medium text-white transition-colors hover:bg-white hover:text-[#17252c] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                                >
                                    {item.label}
                                </a>
                            ))}
                        </div>

                        <Link
                            href="/reports/create"
                            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                        >
                            <span>Buat Laporan</span>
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
                    title="Daftar Antrean Laporan Kampus"
                    subtitle={`Menampilkan ${summary.filtered} dari ${summary.total} laporan tercatat`}
                    icon={<FileText aria-hidden="true" className="h-4 w-4" />}
                    headerRight={
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
                            {summary.invalid_flagged > 0 ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 py-0.5 font-medium text-[#92400e]">
                                    <AlertTriangle
                                        aria-hidden="true"
                                        className="h-3 w-3"
                                    />
                                    <span>
                                        {summary.invalid_flagged} temuan invalid
                                    </span>
                                </span>
                            ) : null}
                            <span className="rounded-full bg-[#eaf6f6] px-2.5 py-0.5 font-medium text-[#176c74]">
                                Hasil filter: {summary.filtered}
                            </span>
                        </div>
                    }
                >
                    <form
                        onSubmit={handleSearchSubmit}
                        className="mb-4 space-y-3 rounded-[16px] bg-[#f4f8f9] p-3.5"
                    >
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                            <div className="relative min-w-0 flex-1">
                                <label
                                    htmlFor={searchInputId}
                                    className="sr-only"
                                >
                                    Cari laporan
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
                                    placeholder="Cari kode tiket, pelapor, fasilitas, kode aset, ruangan, atau teknisi..."
                                    className={cn(
                                        MASTER_INPUT_CLASS,
                                        'bg-white pl-10',
                                    )}
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    aria-pressed={overdueFilter}
                                    onClick={handleOverdueToggle}
                                    className={cn(
                                        'inline-flex min-h-[44px] items-center gap-2 rounded-[12px] border px-3.5 text-[12.5px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                        overdueFilter
                                            ? 'border-[#b91c1c] bg-[#fef2f2] text-[#b91c1c]'
                                            : 'border-[#d6e1e4] bg-white text-[#1b3942] hover:bg-[#eaf6f6]',
                                    )}
                                >
                                    <Clock3
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    <span>Lewat SLA</span>
                                    <span className="rounded-full bg-[#fee2e2] px-2 py-0.5 text-[10.5px] font-semibold text-[#b91c1c] tabular-nums">
                                        {summary.overdue}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    aria-pressed={
                                        statusFilter === 'menunggu_konfirmasi'
                                    }
                                    onClick={handlePendingConfirmationToggle}
                                    className={cn(
                                        'inline-flex min-h-[44px] items-center gap-2 rounded-[12px] border px-3.5 text-[12.5px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                        statusFilter === 'menunggu_konfirmasi'
                                            ? 'border-[#0369a1] bg-[#e0f2fe] text-[#0369a1]'
                                            : 'border-[#d6e1e4] bg-white text-[#1b3942] hover:bg-[#eaf6f6]',
                                    )}
                                >
                                    <CheckCircle2
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    <span>Menunggu Konfirmasi</span>
                                    <span className="rounded-full bg-[#e0f2fe] px-2 py-0.5 text-[10.5px] font-semibold text-[#0369a1] tabular-nums">
                                        {summary.pending_confirmation}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    aria-pressed={invalidFlaggedFilter}
                                    onClick={handleInvalidFlaggedToggle}
                                    className={cn(
                                        'inline-flex min-h-[44px] items-center gap-2 rounded-[12px] border px-3.5 text-[12.5px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                        invalidFlaggedFilter
                                            ? 'border-[#b45309] bg-[#fffbeb] text-[#92400e]'
                                            : 'border-[#d6e1e4] bg-white text-[#1b3942] hover:bg-[#eaf6f6]',
                                    )}
                                >
                                    <AlertTriangle
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    <span>Temuan Invalid</span>
                                    <span className="rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10.5px] font-semibold text-[#92400e] tabular-nums">
                                        {summary.invalid_flagged}
                                    </span>
                                </button>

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
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                            <div>
                                <label
                                    htmlFor={statusSelectId}
                                    className="sr-only"
                                >
                                    Filter status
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

                            <div>
                                <label
                                    htmlFor={prioritySelectId}
                                    className="sr-only"
                                >
                                    Filter prioritas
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

                            <div>
                                <label
                                    htmlFor={buildingSelectId}
                                    className="sr-only"
                                >
                                    Filter gedung
                                </label>
                                <select
                                    id={buildingSelectId}
                                    value={buildingFilter}
                                    onChange={(event) =>
                                        handleBuildingChange(event.target.value)
                                    }
                                    className={cn(
                                        MASTER_SELECT_CLASS,
                                        'bg-white',
                                    )}
                                >
                                    <option value="">Semua Gedung</option>
                                    {buildings.map((building) => (
                                        <option
                                            key={building.id}
                                            value={String(building.id)}
                                        >
                                            {building.code} · {building.name}
                                            {building.is_active
                                                ? ''
                                                : ' (Nonaktif)'}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor={categorySelectId}
                                    className="sr-only"
                                >
                                    Filter kategori kerusakan
                                </label>
                                <select
                                    id={categorySelectId}
                                    value={categoryFilter}
                                    onChange={(event) =>
                                        handleCategoryChange(event.target.value)
                                    }
                                    className={cn(
                                        MASTER_SELECT_CLASS,
                                        'bg-white',
                                    )}
                                >
                                    <option value="">Semua Kategori</option>
                                    {categories.map((category) => (
                                        <option
                                            key={category.id}
                                            value={String(category.id)}
                                        >
                                            {category.name}
                                            {category.is_active
                                                ? ''
                                                : ' (Nonaktif)'}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor={technicianSelectId}
                                    className="sr-only"
                                >
                                    Filter teknisi
                                </label>
                                <select
                                    id={technicianSelectId}
                                    value={technicianFilter}
                                    onChange={(event) =>
                                        handleTechnicianChange(
                                            event.target.value,
                                        )
                                    }
                                    className={cn(
                                        MASTER_SELECT_CLASS,
                                        'bg-white',
                                    )}
                                >
                                    <option value="">Semua Teknisi</option>
                                    {technicians.map((technician) => (
                                        <option
                                            key={technician.id}
                                            value={String(technician.id)}
                                        >
                                            {technician.name}
                                            {technician.is_active
                                                ? ''
                                                : ' (Nonaktif)'}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </form>

                    {technicianFilter !== '' ||
                    overdueFilter ||
                    invalidFlaggedFilter ? (
                        <div
                            aria-label="Filter aktif"
                            className="mb-4 flex flex-wrap items-center gap-2"
                        >
                            <span className="text-[12px] font-medium text-[#566b72]">
                                Filter aktif:
                            </span>

                            {technicianFilter !== '' ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfe0e4] bg-[#eaf6f6] py-1 pr-1.5 pl-3 text-[12px] font-medium text-[#176c74]">
                                    <UserCheck
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5 shrink-0"
                                    />
                                    <span>
                                        Teknisi: {resolvedTechnicianChipName}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleTechnicianChange('')
                                        }
                                        aria-label="Hapus filter teknisi"
                                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#176c74] transition-colors hover:bg-[#176c74] hover:text-white focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                    >
                                        <X
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5"
                                        />
                                    </button>
                                </span>
                            ) : null}

                            {overdueFilter ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fecaca] bg-[#fef2f2] py-1 pr-1.5 pl-3 text-[12px] font-medium text-[#b91c1c]">
                                    <Clock3
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5 shrink-0"
                                    />
                                    <span>Hanya Lewat SLA</span>
                                    <button
                                        type="button"
                                        onClick={handleOverdueToggle}
                                        aria-label="Hapus filter lewat SLA"
                                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#b91c1c] transition-colors hover:bg-[#b91c1c] hover:text-white focus-visible:ring-2 focus-visible:ring-[#dc2626] focus-visible:outline-none"
                                    >
                                        <X
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5"
                                        />
                                    </button>
                                </span>
                            ) : null}

                            {invalidFlaggedFilter ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fde68a] bg-[#fffbeb] py-1 pr-1.5 pl-3 text-[12px] font-medium text-[#92400e]">
                                    <AlertTriangle
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5 shrink-0"
                                    />
                                    <span>Hanya Temuan Invalid</span>
                                    <button
                                        type="button"
                                        onClick={handleInvalidFlaggedToggle}
                                        aria-label="Hapus filter temuan invalid"
                                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#92400e] transition-colors hover:bg-[#b45309] hover:text-white focus-visible:ring-2 focus-visible:ring-[#d97706] focus-visible:outline-none"
                                    >
                                        <X
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5"
                                        />
                                    </button>
                                </span>
                            ) : null}
                        </div>
                    ) : null}

                    {reports.data.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <FileText
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada laporan yang cocok dengan filter'
                                    : 'Belum ada laporan kerusakan yang masuk'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                {hasActiveFilters
                                    ? 'Ubah kata kunci pencarian, filter teknisi, status, gedung, atau kategori untuk melihat laporan lainnya.'
                                    : 'Laporan baru dari civitas kampus akan muncul di antrean ini untuk ditinjau.'}
                            </p>
                            {hasActiveFilters ? (
                                <div className="mt-4 flex justify-center">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleResetFilters}
                                        className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#1b3942]"
                                    >
                                        Reset Semua Filter
                                    </Button>
                                </div>
                            ) : null}
                        </div>
                    ) : (
                        <>
                            <div className="space-y-3 lg:hidden">
                                {reports.data.map((report) => (
                                    <article
                                        key={report.id}
                                        className="rounded-[16px] border border-[#e3ecee] bg-[#f9fcfc] p-4"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="rounded-[8px] bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#176c74] tabular-nums ring-1 ring-[#dce6e9]">
                                                    {report.code}
                                                </span>
                                                <StatusBadge
                                                    status={report.status}
                                                />
                                                <PriorityBadge
                                                    priority={report.priority}
                                                />
                                            </div>

                                            {report.created_at_human ? (
                                                <span className="text-[11px] text-[#566b72]">
                                                    {report.created_at_human}
                                                </span>
                                            ) : null}
                                        </div>

                                        <div className="mt-2 flex flex-wrap gap-1.5">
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
                                                    <span>Temuan Invalid</span>
                                                </span>
                                            ) : null}
                                        </div>

                                        <h3 className="mt-2.5 text-[14.5px] font-medium text-[#17252c]">
                                            {report.facility_name}
                                        </h3>
                                        <p className="mt-0.5 text-[12px] text-[#566b72]">
                                            {[
                                                report.facility_asset_code,
                                                report.building_code,
                                                report.room_name,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </p>

                                        <dl className="mt-3 grid grid-cols-2 gap-2 rounded-[12px] bg-white p-3 text-[12px] ring-1 ring-[#e8eff1]">
                                            <div>
                                                <dt className="text-[10.5px] text-[#566b72]">
                                                    Pelapor
                                                </dt>
                                                <dd className="mt-0.5 font-medium text-[#17252c]">
                                                    {report.reporter_name}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-[10.5px] text-[#566b72]">
                                                    Teknisi
                                                </dt>
                                                <dd className="mt-0.5 font-medium text-[#17252c]">
                                                    {report.assigned_technician_name ??
                                                        (TERMINAL_STATUSES.has(
                                                            report.status,
                                                        )
                                                            ? 'Tidak ditugaskan'
                                                            : 'Belum ditugaskan')}
                                                </dd>
                                            </div>
                                        </dl>

                                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                            <span
                                                className={cn(
                                                    'text-[11.5px] tabular-nums',
                                                    report.is_overdue
                                                        ? 'font-medium text-[#b91c1c]'
                                                        : 'text-[#566b72]',
                                                )}
                                            >
                                                SLA:{' '}
                                                {report.sla_due_label ?? '-'}
                                            </span>

                                            <div className="flex flex-wrap items-center gap-2">
                                                {report.status ===
                                                'menunggu' ? (
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        onClick={() =>
                                                            openQuickAssignModal(
                                                                report,
                                                            )
                                                        }
                                                        className="min-h-[44px] rounded-full border-[#bfe0e4] bg-[#eaf6f6] px-4 text-[12px] font-medium text-[#176c74] hover:bg-[#d8eff1]"
                                                    >
                                                        <UserPlus
                                                            aria-hidden="true"
                                                            className="h-3.5 w-3.5"
                                                        />
                                                        <span>Tugaskan</span>
                                                    </Button>
                                                ) : null}
                                                <Link
                                                    href={`/reports/${report.id}`}
                                                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#183842] px-4 text-[12px] font-medium text-white hover:bg-[#1f4956]"
                                                >
                                                    <span>Detail</span>
                                                    <ArrowRight
                                                        aria-hidden="true"
                                                        className="h-3.5 w-3.5"
                                                    />
                                                </Link>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>

                            <div className="hidden overflow-x-auto rounded-[16px] border border-[#e3ecee] lg:block">
                                <table className="w-full border-collapse text-left text-[13px]">
                                    <thead>
                                        <tr className="border-b border-[#e3ecee] bg-[#f4f8f9] text-[11.5px] font-semibold tracking-wide text-[#475d64] uppercase">
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Tiket & Waktu
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Fasilitas & Lokasi
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Pelapor & Kategori
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Prioritas & SLA
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Status
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Teknisi
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3 text-right"
                                            >
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#edf2f4] bg-white">
                                        {reports.data.map((report) => (
                                            <tr
                                                key={report.id}
                                                className="align-top transition-colors hover:bg-[#f9fcfc]"
                                            >
                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    <Link
                                                        href={`/reports/${report.id}`}
                                                        className="font-semibold text-[#176c74] tabular-nums hover:underline"
                                                    >
                                                        {report.code}
                                                    </Link>
                                                    {report.created_at_human ? (
                                                        <p className="mt-1 text-[11px] text-[#566b72]">
                                                            {
                                                                report.created_at_human
                                                            }
                                                        </p>
                                                    ) : null}
                                                    {report.is_invalid_flagged ? (
                                                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-medium text-[#92400e]">
                                                            <AlertTriangle
                                                                aria-hidden="true"
                                                                className="h-3 w-3"
                                                            />
                                                            <span>
                                                                Temuan Invalid
                                                            </span>
                                                        </span>
                                                    ) : null}
                                                </td>

                                                <td className="max-w-[260px] px-4 py-3.5">
                                                    <p className="font-medium text-[#17252c]">
                                                        {report.facility_name}
                                                    </p>
                                                    <p className="mt-0.5 text-[11.5px] text-[#566b72] tabular-nums">
                                                        {[
                                                            report.facility_asset_code,
                                                            report.building_code,
                                                            report.room_name,
                                                        ]
                                                            .filter(Boolean)
                                                            .join(' · ')}
                                                    </p>
                                                </td>

                                                <td className="max-w-[210px] px-4 py-3.5">
                                                    <p className="font-medium text-[#17252c]">
                                                        {report.reporter_name}
                                                    </p>
                                                    {report.category_name ? (
                                                        <p className="mt-0.5 text-[11.5px] text-[#566b72]">
                                                            {
                                                                report.category_name
                                                            }
                                                        </p>
                                                    ) : null}
                                                </td>

                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    <div className="flex flex-col items-start gap-1.5">
                                                        <PriorityBadge
                                                            priority={
                                                                report.priority
                                                            }
                                                        />
                                                        {report.sla_due_label ? (
                                                            <span
                                                                className={cn(
                                                                    'text-[11px] tabular-nums',
                                                                    report.is_overdue
                                                                        ? 'font-semibold text-[#b91c1c]'
                                                                        : 'text-[#566b72]',
                                                                )}
                                                            >
                                                                {
                                                                    report.sla_due_label
                                                                }
                                                            </span>
                                                        ) : null}
                                                        {report.is_overdue ? (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#fee2e2] px-2 py-0.5 text-[10px] font-medium text-[#b91c1c]">
                                                                <Clock3
                                                                    aria-hidden="true"
                                                                    className="h-3 w-3"
                                                                />
                                                                <span>
                                                                    Melewati SLA
                                                                </span>
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    <StatusBadge
                                                        status={report.status}
                                                    />
                                                </td>

                                                <td className="px-4 py-3.5">
                                                    {report.assigned_technician_name ? (
                                                        <div>
                                                            <p className="font-medium text-[#17252c]">
                                                                {
                                                                    report.assigned_technician_name
                                                                }
                                                            </p>
                                                            {report.assigned_technician_specialty ? (
                                                                <p className="mt-0.5 text-[11px] text-[#566b72]">
                                                                    {
                                                                        report.assigned_technician_specialty
                                                                    }
                                                                </p>
                                                            ) : null}
                                                        </div>
                                                    ) : (
                                                        <span className="text-[12px] text-[#64748b]">
                                                            {TERMINAL_STATUSES.has(
                                                                report.status,
                                                            )
                                                                ? 'Tidak ditugaskan'
                                                                : 'Belum ditugaskan'}
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center justify-end gap-2">
                                                        {report.status ===
                                                        'menunggu' ? (
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    openQuickAssignModal(
                                                                        report,
                                                                    )
                                                                }
                                                                className="min-h-[44px] rounded-full border-[#bfe0e4] bg-[#eaf6f6] px-3.5 text-[12px] font-medium text-[#176c74] hover:bg-[#d8eff1]"
                                                            >
                                                                <UserPlus
                                                                    aria-hidden="true"
                                                                    className="h-3.5 w-3.5"
                                                                />
                                                                <span>
                                                                    Tugaskan
                                                                </span>
                                                            </Button>
                                                        ) : null}
                                                        <Link
                                                            href={`/reports/${report.id}`}
                                                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#d6e1e4] bg-white px-3.5 text-[12px] font-medium text-[#1b3942] transition-colors hover:bg-[#eaf6f6] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                                        >
                                                            <span>Detail</span>
                                                            <ArrowRight
                                                                aria-hidden="true"
                                                                className="h-3.5 w-3.5"
                                                            />
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}

                    <ReportPagination paginator={reports} />
                </BentoCard>
            </section>

            <ModalDialog
                open={assignTarget !== null}
                onOpenChange={(open) => {
                    if (!open && !assignForm.processing) {
                        setAssignTarget(null);
                    }
                }}
                title={
                    assignTarget
                        ? `Tugaskan Teknisi (${assignTarget.code})`
                        : 'Tugaskan Teknisi'
                }
                description={
                    assignTarget
                        ? `${assignTarget.facility_name} · ${assignTarget.location_detail}`
                        : undefined
                }
                maxWidthClass="sm:max-w-lg"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={assignForm.processing}
                            onClick={() => setAssignTarget(null)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="quick-assign-form"
                            disabled={
                                assignForm.processing ||
                                activeTechnicians.length === 0
                            }
                            className="min-h-[44px] rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                        >
                            {assignForm.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <UserPlus
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            )}
                            <span>
                                {assignForm.processing
                                    ? 'Menugaskan...'
                                    : 'Tugaskan Sekarang'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="quick-assign-form"
                    onSubmit={handleQuickAssignSubmit}
                    className="space-y-4"
                >
                    <div>
                        <Label
                            htmlFor={quickAssignTechId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Pilih Teknisi Aktif
                        </Label>
                        <select
                            id={quickAssignTechId}
                            value={assignForm.data.technician_id}
                            onChange={(event) => {
                                assignForm.setData(
                                    'technician_id',
                                    event.target.value,
                                );
                                assignForm.clearErrors(
                                    'technician_id',
                                    'status',
                                );
                            }}
                            className={MASTER_SELECT_CLASS}
                        >
                            <option value="">
                                {activeTechnicians.length === 0
                                    ? 'Tidak ada teknisi aktif'
                                    : '-- Pilih teknisi --'}
                            </option>
                            {activeTechnicians.map((tech) => (
                                <option key={tech.id} value={String(tech.id)}>
                                    {tech.name} · {tech.specialty_label} ·{' '}
                                    {tech.active_tasks_count} tugas aktif
                                </option>
                            ))}
                        </select>
                        <InputError
                            message={
                                assignForm.errors.technician_id ??
                                assignForm.errors.status
                            }
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>

                    <div>
                        <Label
                            htmlFor={quickAssignPriorityId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Prioritas Penanganan
                        </Label>
                        <select
                            id={quickAssignPriorityId}
                            value={assignForm.data.priority}
                            onChange={(event) => {
                                assignForm.setData(
                                    'priority',
                                    event.target.value,
                                );
                                assignForm.clearErrors('priority');
                            }}
                            className={MASTER_SELECT_CLASS}
                        >
                            {priorityOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    Prioritas {option.label}
                                </option>
                            ))}
                        </select>
                        <p className="mt-1 text-[11px] text-[#566b72]">
                            Jika prioritas diubah, batas SLA akan dihitung ulang
                            dari waktu saat ini.
                        </p>
                        <InputError
                            message={assignForm.errors.priority}
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>

                    <div>
                        <Label
                            htmlFor={quickAssignNoteId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Catatan Penugasan (Opsional)
                        </Label>
                        <textarea
                            id={quickAssignNoteId}
                            rows={3}
                            maxLength={500}
                            value={assignForm.data.note}
                            onChange={(event) => {
                                assignForm.setData('note', event.target.value);
                                assignForm.clearErrors('note');
                            }}
                            placeholder="Contoh: Bawa suku cadang pembaca kartu RFID."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <InputError
                            message={assignForm.errors.note}
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>
                </form>
            </ModalDialog>
        </RuangRawatShell>
    );
}
