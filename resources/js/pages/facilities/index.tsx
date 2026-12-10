import { Link, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowRight,
    Building2,
    FilePlus2,
    MapPin,
    QrCode,
    RotateCcw,
    ScanLine,
    Search,
    Settings2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { DamageCategoryIcon } from '@/components/ruangrawat/damage-category-icon';
import { FacilityConditionBadge } from '@/components/ruangrawat/facility-condition-badge';
import {
    MASTER_INPUT_CLASS,
    MASTER_SELECT_CLASS,
} from '@/components/ruangrawat/master-data-ui';
import { QrScannerModal } from '@/components/ruangrawat/qr-scanner-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMasterDataFilters } from '@/hooks/use-master-data-filters';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type {
    DirectoryFacilityItem,
    FacilityConditionFilter,
    FacilityDirectoryProps,
    SharedPageProps,
} from '@/types/ruangrawat';

type FacilityBuildingGroup = {
    key: string;
    buildingCode: string;
    buildingName: string;
    items: DirectoryFacilityItem[];
};

function groupFacilitiesByBuilding(
    facilities: DirectoryFacilityItem[],
): FacilityBuildingGroup[] {
    const groups = new Map<string, FacilityBuildingGroup>();

    for (const facility of facilities) {
        const key = `${facility.building_id ?? 'none'}-${facility.building_code}`;
        const existing = groups.get(key);

        if (existing) {
            existing.items.push(facility);
        } else {
            groups.set(key, {
                key,
                buildingCode: facility.building_code,
                buildingName: facility.building_name,
                items: [facility],
            });
        }
    }

    return Array.from(groups.values());
}

export default function FacilitiesDirectoryPage({
    facilities,
    buildings,
    filters,
    summary,
}: FacilityDirectoryProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const role = auth.user?.role ?? 'pelapor';

    const [scannerOpen, setScannerOpen] = useState(false);

    const {
        searchInput,
        buildingFilter,
        conditionFilter,
        handleSearchChange,
        handleSearchSubmit,
        handleBuildingFilterChange,
        handleConditionFilterChange,
        handleResetFilters,
    } = useMasterDataFilters({
        endpoint: '/facilities',
        initialSearch: filters.q,
        initialStatus: 'all',
        initialBuildingId: filters.building_id,
        initialCondition: filters.condition,
    });

    const hasActiveFilters =
        searchInput.trim() !== '' ||
        buildingFilter !== '' ||
        conditionFilter !== 'all';

    const groupedFacilities = groupFacilitiesByBuilding(facilities);

    function handleFilterFormSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        handleSearchSubmit();
    }

    return (
        <RuangRawatShell
            title="Direktori Fasilitas & QR"
            headerSearchPlaceholder="Cari kode aset, fasilitas, ruangan, gedung..."
            onSearch={handleSearchChange}
        >
            <section data-ui="hero-header">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <h1 className="text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                            Direktori Fasilitas & QR
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-[13px] font-normal text-white/90">
                            Telusuri aset kampus aktif berdasarkan gedung,
                            ruangan, dan kondisi terkini atau pindai QR Code
                            untuk langsung menuju fasilitas terkait.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-3.5 py-2 text-[12px] text-white/95 backdrop-blur-md">
                            <span className="tabular-nums">
                                {summary.total_active} aset aktif
                            </span>
                            <span aria-hidden="true" className="text-white/45">
                                ·
                            </span>
                            <span className="text-[#bbf7d0] tabular-nums">
                                {summary.normal} normal
                            </span>
                            <span aria-hidden="true" className="text-white/45">
                                ·
                            </span>
                            <span className="text-[#fde68a] tabular-nums">
                                {summary.rusak + summary.dalam_perbaikan}{' '}
                                kendala
                            </span>
                        </div>

                        {role === 'admin' ? (
                            <Link
                                href="/admin/facilities"
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.22] bg-white/[0.14] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.22] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                            >
                                <Settings2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                                <span>Kelola Master Aset</span>
                            </Link>
                        ) : null}

                        {role === 'pelapor' ? (
                            <Link
                                href="/reports/create"
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.22] bg-white/[0.14] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.22] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                            >
                                <FilePlus2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                                <span>Buat Laporan</span>
                            </Link>
                        ) : null}

                        <button
                            type="button"
                            onClick={() => setScannerOpen(true)}
                            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                        >
                            <span>Scan QR Kamera</span>
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                                <ScanLine
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5"
                                />
                            </span>
                        </button>
                    </div>
                </div>
            </section>

            <section className="mt-5">
                <BentoCard
                    title="Daftar Aset Fasilitas Kampus"
                    subtitle={`Menampilkan ${summary.filtered} dari ${summary.total_active} fasilitas aktif`}
                    icon={<QrCode aria-hidden="true" className="h-4 w-4" />}
                    headerRight={
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
                            <span className="rounded-full bg-[#e4f6ee] px-2.5 py-0.5 font-medium text-[#1b8a5a]">
                                Normal: {summary.normal}
                            </span>
                            <span className="rounded-full bg-[#fee2e2] px-2.5 py-0.5 font-medium text-[#b91c1c]">
                                Rusak: {summary.rusak}
                            </span>
                            <span className="rounded-full bg-[#fef3c7] px-2.5 py-0.5 font-medium text-[#92400e]">
                                Perbaikan: {summary.dalam_perbaikan}
                            </span>
                        </div>
                    }
                >
                    <form
                        onSubmit={handleFilterFormSubmit}
                        className="mb-5 flex flex-col gap-3 rounded-[16px] bg-[#f4f8f9] p-3.5 lg:flex-row lg:items-center"
                    >
                        <div className="relative min-w-0 flex-1">
                            <label
                                htmlFor="directory-search"
                                className="sr-only"
                            >
                                Cari fasilitas
                            </label>
                            <Search
                                aria-hidden="true"
                                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#566b72]"
                            />
                            <Input
                                id="directory-search"
                                type="search"
                                value={searchInput}
                                onChange={(event) =>
                                    handleSearchChange(event.target.value)
                                }
                                placeholder="Cari kode aset, nama fasilitas, ruangan, lantai, atau gedung..."
                                className={cn(
                                    MASTER_INPUT_CLASS,
                                    'bg-white pl-10',
                                )}
                            />
                        </div>

                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                            <div className="sm:w-52">
                                <label
                                    htmlFor="directory-building-filter"
                                    className="sr-only"
                                >
                                    Filter gedung
                                </label>
                                <select
                                    id="directory-building-filter"
                                    value={buildingFilter}
                                    onChange={(event) =>
                                        handleBuildingFilterChange(
                                            event.target.value,
                                        )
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
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="sm:w-48">
                                <label
                                    htmlFor="directory-condition-filter"
                                    className="sr-only"
                                >
                                    Filter kondisi aset
                                </label>
                                <select
                                    id="directory-condition-filter"
                                    value={conditionFilter}
                                    onChange={(event) =>
                                        handleConditionFilterChange(
                                            event.target
                                                .value as FacilityConditionFilter,
                                        )
                                    }
                                    className={cn(
                                        MASTER_SELECT_CLASS,
                                        'bg-white',
                                    )}
                                >
                                    <option value="all">Semua Kondisi</option>
                                    <option value="normal">Normal</option>
                                    <option value="rusak">Rusak</option>
                                    <option value="dalam_perbaikan">
                                        Dalam Perbaikan
                                    </option>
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

                    {facilities.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <QrCode
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada fasilitas yang cocok dengan filter'
                                    : 'Belum ada fasilitas aktif terdaftar'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                {hasActiveFilters
                                    ? 'Ubah kata kunci pencarian, gedung, atau kondisi untuk melihat aset kampus lainnya.'
                                    : 'Admin Sarpras belum mengaktifkan aset fasilitas pada sistem.'}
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
                                ) : null}
                                <Button
                                    type="button"
                                    onClick={() => setScannerOpen(true)}
                                    className="min-h-[44px] rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                >
                                    <ScanLine
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    <span>Scan QR Kamera</span>
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {groupedFacilities.map((group) => (
                                <section key={group.key} className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf2f4] pb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#eaf6f6] px-2.5 py-1 text-[11.5px] font-semibold text-[#176c74]">
                                                <Building2
                                                    aria-hidden="true"
                                                    className="h-3.5 w-3.5"
                                                />
                                                <span>
                                                    {group.buildingCode}
                                                </span>
                                            </span>
                                            <h3 className="text-[14px] font-medium text-[#17252c]">
                                                {group.buildingName}
                                            </h3>
                                        </div>
                                        <span className="text-[11.5px] text-[#566b72] tabular-nums">
                                            {group.items.length} fasilitas
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                                        {group.items.map((facility) => (
                                            <article
                                                key={facility.id}
                                                className="flex flex-col justify-between rounded-[18px] border border-[#e3ecee] bg-[#f9fcfc] p-4 transition-colors hover:border-[#b7d6da] hover:bg-white"
                                            >
                                                <div>
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-2.5 py-0.5 text-[11.5px] font-semibold tracking-wide text-[#176c74] tabular-nums">
                                                            {
                                                                facility.asset_code
                                                            }
                                                        </span>
                                                        <FacilityConditionBadge
                                                            condition={
                                                                facility.condition_status
                                                            }
                                                        />
                                                    </div>

                                                    <h4 className="mt-3 text-[15px] leading-snug font-medium text-[#17252c]">
                                                        <Link
                                                            href={`/facilities/${facility.id}`}
                                                            className="hover:text-[#176c74] hover:underline focus-visible:underline focus-visible:outline-none"
                                                        >
                                                            {facility.name}
                                                        </Link>
                                                    </h4>

                                                    <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#475d64]">
                                                        <MapPin
                                                            aria-hidden="true"
                                                            className="h-3.5 w-3.5 shrink-0 text-[#17878f]"
                                                        />
                                                        <span className="truncate">
                                                            {facility.room_name}{' '}
                                                            ·{' '}
                                                            {
                                                                facility.room_floor
                                                            }
                                                        </span>
                                                    </p>

                                                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px]">
                                                        {facility.default_category_name ? (
                                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2eaec] bg-white px-2.5 py-0.5 font-medium text-[#374c54]">
                                                                <DamageCategoryIcon
                                                                    name={
                                                                        facility.default_category_icon ??
                                                                        'wrench'
                                                                    }
                                                                    className="h-3.5 w-3.5 text-[#176c74]"
                                                                />
                                                                <span>
                                                                    {
                                                                        facility.default_category_name
                                                                    }
                                                                </span>
                                                            </span>
                                                        ) : null}

                                                        {facility.active_reports_count >
                                                        0 ? (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#fff7ed] px-2.5 py-0.5 font-medium text-[#c2410c] tabular-nums">
                                                                <AlertCircle
                                                                    aria-hidden="true"
                                                                    className="h-3 w-3"
                                                                />
                                                                <span>
                                                                    {
                                                                        facility.active_reports_count
                                                                    }{' '}
                                                                    laporan
                                                                    aktif
                                                                </span>
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center rounded-full bg-[#f1f5f9] px-2.5 py-0.5 text-[#566b72]">
                                                                Tidak ada tiket
                                                                aktif
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#ebf1f3] pt-3">
                                                    <Link
                                                        href={`/facilities/${facility.id}`}
                                                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#d6e1e4] bg-white px-4 text-[12.5px] font-medium text-[#1b3942] transition-colors hover:bg-[#eaf6f6] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                                    >
                                                        <span>Detail Aset</span>
                                                        <ArrowRight
                                                            aria-hidden="true"
                                                            className="h-3.5 w-3.5"
                                                        />
                                                    </Link>

                                                    {role === 'pelapor' ? (
                                                        <Link
                                                            href={`/reports/create?facility=${facility.id}`}
                                                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#183842] px-4 text-[12.5px] font-medium text-white shadow-[0_3px_10px_rgba(24,56,66,0.14)] transition-colors hover:bg-[#1f4956] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                                        >
                                                            <FilePlus2
                                                                aria-hidden="true"
                                                                className="h-3.5 w-3.5"
                                                            />
                                                            <span>
                                                                Lapor Kerusakan
                                                            </span>
                                                        </Link>
                                                    ) : null}
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                </section>
                            ))}
                        </div>
                    )}
                </BentoCard>
            </section>

            <QrScannerModal open={scannerOpen} onOpenChange={setScannerOpen} />
        </RuangRawatShell>
    );
}
