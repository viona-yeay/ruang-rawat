import { Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Camera,
    Clock3,
    History,
    PlayCircle,
    QrCode,
    RotateCcw,
    Search,
    Wrench,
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
import { QrScannerModal } from '@/components/ruangrawat/qr-scanner-modal';
import { ReportPagination } from '@/components/ruangrawat/report-pagination';
import { StatusBadge } from '@/components/ruangrawat/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type {
    ReportPriorityFilter,
    ReportStatusFilter,
    TechnicianTasksPageProps,
} from '@/types/ruangrawat';

export default function TechnicianTasksPage({
    tasks,
    summary,
    filters,
    statusOptions,
    priorityOptions,
}: TechnicianTasksPageProps) {
    const [searchInput, setSearchInput] = useState(filters.q);
    const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>(
        filters.status,
    );
    const [priorityFilter, setPriorityFilter] = useState<ReportPriorityFilter>(
        filters.priority,
    );
    const [scannerOpen, setScannerOpen] = useState(false);
    const [startingReportId, setStartingReportId] = useState<number | null>(
        null,
    );

    const searchInputRef = useRef(filters.q);
    const statusFilterRef = useRef<ReportStatusFilter>(filters.status);
    const priorityFilterRef = useRef<ReportPriorityFilter>(filters.priority);
    const searchTimerRef = useRef<number | null>(null);
    const lastServerKeyRef = useRef(
        `${filters.q}|${filters.status}|${filters.priority}`,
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
        const nextKey = `${filters.q}|${filters.status}|${filters.priority}`;

        if (nextKey === lastServerKeyRef.current) {
            return;
        }

        lastServerKeyRef.current = nextKey;
        setStatusFilter(filters.status);
        setPriorityFilter(filters.priority);
        statusFilterRef.current = filters.status;
        priorityFilterRef.current = filters.priority;

        if (searchTimerRef.current === null) {
            setSearchInput(filters.q);
            searchInputRef.current = filters.q;
        }
    }, [filters.q, filters.status, filters.priority]);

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

        router.get('/technician/tasks', params, {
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
            );
        }, 250);
    }

    function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        clearPendingSearch();
        navigateWithFilters(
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
        navigateWithFilters('', 'all', 'all');
    }

    function handleQuickStart(reportId: number) {
        if (startingReportId !== null) {
            return;
        }

        setStartingReportId(reportId);
        router.post(
            `/reports/${reportId}/start`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setStartingReportId(null),
            },
        );
    }

    const hasActiveFilters =
        searchInput.trim() !== '' ||
        statusFilter !== 'all' ||
        priorityFilter !== 'all';

    return (
        <RuangRawatShell
            title="Tugas Saya"
            headerSearchPlaceholder="Cari tiket tugas, fasilitas, ruangan..."
            onSearch={handleSearchChange}
        >
            <section data-ui="hero-header">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <LiveStatusPill />

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            onClick={() => setScannerOpen(true)}
                            className="min-h-[44px] rounded-full border border-white/25 bg-white/[0.14] px-4 text-[12.5px] font-medium text-white backdrop-blur-md hover:bg-white/[0.22]"
                        >
                            <QrCode aria-hidden="true" className="h-4 w-4" />
                            <span>Scan QR Aset</span>
                        </Button>

                        <Link
                            href="/technician/history"
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95"
                        >
                            <History
                                aria-hidden="true"
                                className="h-4 w-4 text-[#176c74]"
                            />
                            <span>Riwayat Selesai</span>
                        </Link>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <h1 className="text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                            Antrean Tugas Lapangan
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-[13px] font-normal text-white/90">
                            Daftar penugasan aktif milik Anda, diurutkan
                            otomatis berdasarkan prioritas tertinggi dan tenggat
                            SLA terdekat.
                        </p>
                    </div>

                    <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-4 py-2 text-[12px] text-white/95 backdrop-blur-md">
                        <span className="tabular-nums">
                            {summary.total_active} total tugas
                        </span>
                        <span aria-hidden="true" className="text-white/45">
                            ·
                        </span>
                        <span className="text-[#bfdbfe] tabular-nums">
                            {summary.assigned} baru
                        </span>
                        <span aria-hidden="true" className="text-white/45">
                            ·
                        </span>
                        <span className="text-[#fde68a] tabular-nums">
                            {summary.in_progress} dikerjakan
                        </span>
                        <span aria-hidden="true" className="text-white/45">
                            ·
                        </span>
                        <span className="text-[#fecaca] tabular-nums">
                            {summary.overdue} lewat SLA
                        </span>
                    </div>
                </div>
            </section>

            <section className="mt-5">
                <BentoCard
                    title="Daftar Pekerjaan Aktif"
                    subtitle={`Menampilkan ${tasks.total} tugas aktif yang ditugaskan kepada Anda`}
                    icon={<Wrench aria-hidden="true" className="h-4 w-4" />}
                    headerRight={
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
                            {summary.paused > 0 ? (
                                <span className="rounded-full bg-[#f3e8ff] px-2.5 py-0.5 font-medium text-[#6b21a8]">
                                    {summary.paused} tertunda
                                </span>
                            ) : null}
                            {summary.pending_confirmation > 0 ? (
                                <span className="rounded-full bg-[#e0f2fe] px-2.5 py-0.5 font-medium text-[#0369a1]">
                                    {summary.pending_confirmation} tunggu
                                    verifikasi
                                </span>
                            ) : null}
                        </div>
                    }
                >
                    <form
                        onSubmit={handleSearchSubmit}
                        className="mb-4 space-y-3 rounded-[16px] bg-[#f4f8f9] p-3.5"
                    >
                        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-[1.6fr_1fr_1fr_auto]">
                            <div className="relative min-w-0">
                                <label
                                    htmlFor={searchInputId}
                                    className="sr-only"
                                >
                                    Cari tugas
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
                                    placeholder="Cari kode tiket, aset fasilitas, ruangan, atau lokasi..."
                                    className={cn(
                                        MASTER_INPUT_CLASS,
                                        'bg-white pl-10',
                                    )}
                                />
                            </div>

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
                                    <option value="all">
                                        Semua Status Tugas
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

                    {tasks.data.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <Wrench
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada tugas yang cocok dengan filter'
                                    : 'Belum ada tugas aktif saat ini'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                {hasActiveFilters
                                    ? 'Coba reset filter status atau prioritas untuk melihat tugas lainnya.'
                                    : 'Tugas baru yang ditugaskan Admin Sarpras akan muncul otomatis di daftar ini.'}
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
                        <div className="space-y-3">
                            {tasks.data.map((task) => (
                                <article
                                    key={task.id}
                                    className="rounded-[18px] border border-[#e3ecee] bg-[#f9fcfc] p-4 transition-colors hover:border-[#bfe0e4] hover:bg-white"
                                >
                                    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/reports/${task.id}`}
                                                    className="rounded-[8px] bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#176c74] tabular-nums ring-1 ring-[#dce6e9] hover:underline"
                                                >
                                                    {task.code}
                                                </Link>
                                                <StatusBadge
                                                    status={task.status}
                                                />
                                                <PriorityBadge
                                                    priority={task.priority}
                                                />
                                                {task.is_overdue ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[11px] font-medium text-[#b91c1c]">
                                                        <Clock3
                                                            aria-hidden="true"
                                                            className="h-3 w-3"
                                                        />
                                                        <span>
                                                            Melewati SLA
                                                        </span>
                                                    </span>
                                                ) : null}
                                                {task.is_invalid_flagged ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[11px] font-medium text-[#92400e]">
                                                        <AlertTriangle
                                                            aria-hidden="true"
                                                            className="h-3 w-3"
                                                        />
                                                        <span>
                                                            Menunggu Review Flag
                                                        </span>
                                                    </span>
                                                ) : null}
                                            </div>

                                            <h3 className="mt-2.5 text-[15.5px] font-semibold text-[#17252c]">
                                                {task.facility_name}
                                            </h3>
                                            <p className="mt-0.5 text-[12.5px] text-[#566b72]">
                                                {[
                                                    task.facility_asset_code,
                                                    task.building_code,
                                                    task.room_name,
                                                    task.room_floor,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}{' '}
                                                — {task.location_detail}
                                            </p>

                                            {task.latest_revision_note ? (
                                                <div className="mt-2.5 rounded-[12px] border border-[#fdba74] bg-[#fff7ed] px-3 py-2 text-[12px] text-[#9a3412]">
                                                    <strong className="font-semibold">
                                                        Revisi Admin:{' '}
                                                    </strong>
                                                    {task.latest_revision_note}
                                                </div>
                                            ) : null}

                                            <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#475d64]">
                                                {task.description}
                                            </p>

                                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[#566b72] tabular-nums">
                                                <span
                                                    className={cn(
                                                        task.is_overdue &&
                                                            'font-semibold text-[#b91c1c]',
                                                    )}
                                                >
                                                    Batas SLA:{' '}
                                                    {task.sla_due_label ?? '-'}
                                                    {task.sla_remaining_human
                                                        ? ` (${task.sla_remaining_human})`
                                                        : ''}
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <Camera
                                                        aria-hidden="true"
                                                        className="h-3.5 w-3.5"
                                                    />
                                                    {task.photos_count} foto
                                                </span>
                                                {task.category_name ? (
                                                    <span>
                                                        Kategori:{' '}
                                                        {task.category_name}
                                                    </span>
                                                ) : null}
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-2 sm:flex-row md:shrink-0 md:flex-col">
                                            {task.can_quick_start ? (
                                                <Button
                                                    type="button"
                                                    disabled={
                                                        startingReportId !==
                                                        null
                                                    }
                                                    onClick={() =>
                                                        handleQuickStart(
                                                            task.id,
                                                        )
                                                    }
                                                    className="min-h-[44px] rounded-full bg-[#1b8a5a] px-5 text-[12.5px] font-medium text-white hover:bg-[#157149]"
                                                >
                                                    {startingReportId ===
                                                    task.id ? (
                                                        <Spinner aria-hidden="true" />
                                                    ) : (
                                                        <PlayCircle
                                                            aria-hidden="true"
                                                            className="h-4 w-4"
                                                        />
                                                    )}
                                                    <span>Mulai Perbaikan</span>
                                                </Button>
                                            ) : null}

                                            <Link
                                                href={`/reports/${task.id}`}
                                                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#183842] px-5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#1f4956]"
                                            >
                                                <span>Buka Detail & Aksi</span>
                                                <ArrowRight
                                                    aria-hidden="true"
                                                    className="h-4 w-4"
                                                />
                                            </Link>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    <ReportPagination paginator={tasks} />
                </BentoCard>
            </section>

            <QrScannerModal open={scannerOpen} onOpenChange={setScannerOpen} />
        </RuangRawatShell>
    );
}
