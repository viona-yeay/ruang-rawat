import { Link, router, useForm } from '@inertiajs/react';
import { Printer, QrCode, Save } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { DamageCategoryIcon } from '@/components/ruangrawat/damage-category-icon';
import { FacilityConditionBadge } from '@/components/ruangrawat/facility-condition-badge';
import {
    ActiveStatusBadge,
    DeleteConfirmDialog,
    MASTER_ERROR_CLASS,
    MASTER_INPUT_CLASS,
    MASTER_SELECT_CLASS,
    MASTER_TEXTAREA_CLASS,
    MasterDataFilterToolbar,
    MasterDataRowActions,
} from '@/components/ruangrawat/master-data-ui';
import { ModalDialog } from '@/components/ruangrawat/modal-dialog';
import { QrCodeCard } from '@/components/ruangrawat/qr-code-card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useMasterDataFilters } from '@/hooks/use-master-data-filters';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type {
    BuildingOption,
    FacilityCategoryOption,
    FacilityConditionFilter,
    FacilityConditionSummary,
    FacilityItem,
    FacilityRoomOption,
    MasterDataStatusFilter,
    MasterDataSummary,
} from '@/types/ruangrawat';

type Props = {
    facilities: FacilityItem[];
    buildings: BuildingOption[];
    rooms: FacilityRoomOption[];
    categories: FacilityCategoryOption[];
    filters: {
        q: string;
        building_id: string;
        condition: FacilityConditionFilter;
        status: MasterDataStatusFilter;
    };
    summary: MasterDataSummary;
    conditionSummary: FacilityConditionSummary;
};

type FacilityFormData = {
    asset_code: string;
    name: string;
    room_id: string;
    default_category_id: string;
    notes: string;
    is_active: boolean;
};

function formatFacilityLocation(facility: FacilityItem): string {
    return `${facility.building_name} · ${facility.room_name} (${facility.room_floor})`;
}

export default function AdminFacilitiesPage({
    facilities,
    buildings,
    rooms,
    categories,
    filters,
    summary,
    conditionSummary,
}: Props) {
    const {
        searchInput,
        statusFilter,
        buildingFilter,
        conditionFilter,
        handleSearchChange,
        handleSearchSubmit,
        handleStatusChange,
        handleBuildingFilterChange,
        handleConditionFilterChange,
        handleResetFilters,
    } = useMasterDataFilters({
        endpoint: '/admin/facilities',
        initialSearch: filters.q,
        initialStatus: filters.status,
        initialBuildingId: filters.building_id,
        initialCondition: filters.condition,
    });

    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [formOpen, setFormOpen] = useState(false);
    const [modalBuildingId, setModalBuildingId] = useState('');
    const [editingFacility, setEditingFacility] = useState<FacilityItem | null>(
        null,
    );
    const [qrPreviewFacility, setQrPreviewFacility] =
        useState<FacilityItem | null>(null);
    const [deletingFacility, setDeletingFacility] =
        useState<FacilityItem | null>(null);
    const [deleting, setDeleting] = useState(false);

    const visibleFacilityIds = facilities.map((facility) => facility.id);
    const validSelectedIds = selectedIds.filter((id) =>
        visibleFacilityIds.includes(id),
    );
    const allVisibleSelected =
        facilities.length > 0 && validSelectedIds.length === facilities.length;

    const defaultBuildingId =
        filters.building_id !== ''
            ? filters.building_id
            : String(
                  buildings.find((building) => building.is_active)?.id ??
                      buildings[0]?.id ??
                      '',
              );

    function findDefaultRoomId(buildingIdValue: string): string {
        const matchingRooms =
            buildingIdValue === ''
                ? rooms
                : rooms.filter(
                      (room) => String(room.building_id) === buildingIdValue,
                  );

        const preferred =
            matchingRooms.find((room) => room.is_active) ?? matchingRooms[0];

        return preferred ? String(preferred.id) : '';
    }

    const form = useForm<FacilityFormData>({
        asset_code: '',
        name: '',
        room_id: findDefaultRoomId(defaultBuildingId),
        default_category_id: '',
        notes: '',
        is_active: true,
    });

    function openCreateModal() {
        const initialBuildingId = defaultBuildingId;
        const initialRoomId = findDefaultRoomId(initialBuildingId);

        setEditingFacility(null);
        setModalBuildingId(initialBuildingId);
        form.clearErrors();
        form.setData({
            asset_code: '',
            name: '',
            room_id: initialRoomId,
            default_category_id: '',
            notes: '',
            is_active: true,
        });
        setFormOpen(true);
    }

    function openEditModal(facility: FacilityItem) {
        setEditingFacility(facility);
        setModalBuildingId(
            facility.building_id !== null ? String(facility.building_id) : '',
        );
        form.clearErrors();
        form.setData({
            asset_code: facility.asset_code,
            name: facility.name,
            room_id: String(facility.room_id),
            default_category_id:
                facility.default_category_id !== null
                    ? String(facility.default_category_id)
                    : '',
            notes: facility.notes ?? '',
            is_active: facility.is_active,
        });
        setFormOpen(true);
    }

    function handleModalBuildingChange(nextBuildingId: string) {
        setModalBuildingId(nextBuildingId);

        const filteredRooms =
            nextBuildingId === ''
                ? rooms
                : rooms.filter(
                      (room) => String(room.building_id) === nextBuildingId,
                  );

        const stillValid = filteredRooms.some(
            (room) => String(room.id) === form.data.room_id,
        );

        if (!stillValid) {
            form.setData('room_id', findDefaultRoomId(nextBuildingId));
        }
    }

    function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        form.transform((data) => ({
            asset_code: data.asset_code,
            name: data.name,
            room_id: data.room_id === '' ? null : Number(data.room_id),
            default_category_id:
                data.default_category_id === ''
                    ? null
                    : Number(data.default_category_id),
            notes: data.notes.trim() === '' ? null : data.notes,
            is_active: data.is_active,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                setEditingFacility(null);
            },
        };

        if (editingFacility) {
            form.patch(`/admin/facilities/${editingFacility.id}`, options);
        } else {
            form.post('/admin/facilities', options);
        }
    }

    function handleConfirmDelete() {
        if (!deletingFacility || deleting) {
            return;
        }

        router.delete(`/admin/facilities/${deletingFacility.id}`, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setDeletingFacility(null);
            },
        });
    }

    function toggleSelectAll(checked: boolean) {
        if (checked) {
            setSelectedIds(visibleFacilityIds);
        } else {
            setSelectedIds([]);
        }
    }

    function toggleFacilitySelection(facilityId: number, checked: boolean) {
        setSelectedIds((prev) => {
            if (checked) {
                return prev.includes(facilityId) ? prev : [...prev, facilityId];
            }

            return prev.filter((id) => id !== facilityId);
        });
    }

    function buildQrPrintHref(): string {
        const params = new URLSearchParams();

        if (validSelectedIds.length > 0) {
            params.set('ids', validSelectedIds.join(','));
        } else {
            if (searchInput.trim() !== '') {
                params.set('q', searchInput.trim());
            }

            if (buildingFilter !== '') {
                params.set('building_id', buildingFilter);
            }

            if (conditionFilter !== 'all') {
                params.set('condition', conditionFilter);
            }

            if (statusFilter !== 'all') {
                params.set('status', statusFilter);
            }
        }

        const query = params.toString();

        return query !== ''
            ? `/admin/facilities/qr-print?${query}`
            : '/admin/facilities/qr-print';
    }

    const modalRoomOptions =
        modalBuildingId === ''
            ? rooms
            : rooms.filter(
                  (room) => String(room.building_id) === modalBuildingId,
              );

    const hasActiveFilters =
        searchInput.trim() !== '' ||
        buildingFilter !== '' ||
        conditionFilter !== 'all' ||
        statusFilter !== 'all';

    const qrPrintHref = buildQrPrintHref();

    return (
        <RuangRawatShell
            title="Kelola Fasilitas & QR"
            headerSearchPlaceholder="Cari kode aset, nama, ruangan, gedung..."
            onSearch={handleSearchChange}
        >
            <section data-ui="hero-header">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <h1 className="text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                            Kelola Fasilitas & QR
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-[13px] font-normal text-white/90">
                            Daftarkan aset fasilitas kampus, pantau kondisi
                            otomatis dari laporan aktif, dan cetak label QR Code
                            siap tempel.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-3.5 py-2 text-[12px] text-white/95 backdrop-blur-md">
                            <span className="tabular-nums">
                                {summary.total} fasilitas
                            </span>
                            <span aria-hidden="true" className="text-white/45">
                                ·
                            </span>
                            <span className="text-[#bbf7d0] tabular-nums">
                                {summary.active} aktif
                            </span>
                            <span aria-hidden="true" className="text-white/45">
                                ·
                            </span>
                            <span className="text-white/80 tabular-nums">
                                {summary.inactive} nonaktif
                            </span>
                        </div>

                        <Link
                            href={qrPrintHref}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.22] bg-white/[0.14] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.22] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                        >
                            <Printer aria-hidden="true" className="h-4 w-4" />
                            <span>
                                {validSelectedIds.length > 0
                                    ? `Cetak Label QR (${validSelectedIds.length})`
                                    : 'Cetak Label QR (A4)'}
                            </span>
                        </Link>

                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                        >
                            <span>Tambah Fasilitas</span>
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                                <QrCode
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
                    title="Daftar Fasilitas & Aset Kampus"
                    subtitle={`Menampilkan ${facilities.length} dari ${summary.total} fasilitas terdaftar`}
                    icon={<QrCode aria-hidden="true" className="h-4 w-4" />}
                >
                    <MasterDataFilterToolbar
                        searchId="facilities-search"
                        searchValue={searchInput}
                        searchPlaceholder="Cari kode aset, nama fasilitas, ruangan, gedung, atau kategori..."
                        onSearchChange={handleSearchChange}
                        onSearchSubmit={handleSearchSubmit}
                        statusId="facilities-status-filter"
                        statusValue={statusFilter}
                        onStatusChange={handleStatusChange}
                        extraFilters={
                            <>
                                <div className="sm:w-52">
                                    <label
                                        htmlFor="facilities-building-filter"
                                        className="sr-only"
                                    >
                                        Filter gedung
                                    </label>
                                    <select
                                        id="facilities-building-filter"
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
                                                {building.code} ·{' '}
                                                {building.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="sm:w-48">
                                    <label
                                        htmlFor="facilities-condition-filter"
                                        className="sr-only"
                                    >
                                        Filter kondisi fasilitas
                                    </label>
                                    <select
                                        id="facilities-condition-filter"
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
                                        <option value="all">
                                            Semua Kondisi
                                        </option>
                                        <option value="normal">Normal</option>
                                        <option value="rusak">Rusak</option>
                                        <option value="dalam_perbaikan">
                                            Dalam Perbaikan
                                        </option>
                                    </select>
                                </div>
                            </>
                        }
                        hasActiveFilters={hasActiveFilters}
                        onReset={handleResetFilters}
                    />

                    {facilities.length > 0 ? (
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#e7eff1] bg-[#f8fbfc] px-3.5 py-2.5 text-[12.5px]">
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="flex items-center gap-2.5">
                                    <Checkbox
                                        id="facilities-select-all"
                                        checked={allVisibleSelected}
                                        onCheckedChange={(checked) =>
                                            toggleSelectAll(checked === true)
                                        }
                                        className="border-[#9fb1b7] data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                                    />
                                    <Label
                                        htmlFor="facilities-select-all"
                                        className="cursor-pointer text-[12.5px] font-medium text-[#1a2c33]"
                                    >
                                        Pilih semua ({facilities.length})
                                    </Label>
                                </div>

                                {validSelectedIds.length > 0 ? (
                                    <div className="flex items-center gap-2">
                                        <span className="rounded-full bg-[#eaf6f6] px-2.5 py-0.5 text-[11.5px] font-medium text-[#176c74] tabular-nums">
                                            {validSelectedIds.length} dipilih
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedIds([])}
                                            className="rounded-full px-2 py-0.5 text-[11.5px] font-medium text-[#475d64] hover:bg-[#e5ecef] hover:text-[#17252c]"
                                        >
                                            Bersihkan pilihan
                                        </button>
                                    </div>
                                ) : null}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#475d64] tabular-nums">
                                <span className="rounded-full bg-[#e4f6ee] px-2.5 py-0.5 font-medium text-[#1b8a5a]">
                                    Normal: {conditionSummary.normal}
                                </span>
                                <span className="rounded-full bg-[#fee2e2] px-2.5 py-0.5 font-medium text-[#b91c1c]">
                                    Rusak: {conditionSummary.rusak}
                                </span>
                                <span className="rounded-full bg-[#fef3c7] px-2.5 py-0.5 font-medium text-[#92400e]">
                                    Perbaikan:{' '}
                                    {conditionSummary.dalam_perbaikan}
                                </span>
                            </div>
                        </div>
                    ) : null}

                    {facilities.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <QrCode
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada fasilitas yang sesuai filter'
                                    : rooms.length === 0
                                      ? 'Belum ada ruangan tersedia'
                                      : 'Belum ada fasilitas terdaftar'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                {hasActiveFilters
                                    ? 'Ubah kata kunci pencarian, pilihan gedung, kondisi, atau status filter.'
                                    : rooms.length === 0
                                      ? 'Tambahkan ruangan terlebih dahulu pada Master Data sebelum mendaftarkan fasilitas.'
                                      : 'Tambahkan aset fasilitas pertama untuk menghasilkan QR Code pelaporan otomatis.'}
                            </p>
                            <div className="mt-4 flex justify-center">
                                {hasActiveFilters ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleResetFilters}
                                        className="h-11 rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#1b3942]"
                                    >
                                        Reset Filter
                                    </Button>
                                ) : rooms.length === 0 ? (
                                    <Link
                                        href="/admin/rooms"
                                        className="inline-flex h-11 items-center gap-2 rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        <span>Kelola Ruangan</span>
                                    </Link>
                                ) : (
                                    <Button
                                        type="button"
                                        onClick={openCreateModal}
                                        className="h-11 rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        Tambah Fasilitas Pertama
                                    </Button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full border-collapse text-left text-[13px]">
                                    <thead>
                                        <tr className="border-b border-[#e7eff1] text-[11.5px] font-medium text-[#566b72]">
                                            <th
                                                scope="col"
                                                className="w-10 py-3 pr-2 pl-2"
                                            >
                                                <span className="sr-only">
                                                    Pilih
                                                </span>
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-3 py-3"
                                            >
                                                Fasilitas & Kode Aset
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Lokasi
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Kategori Default
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Kondisi
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Status
                                            </th>
                                            <th
                                                scope="col"
                                                className="py-3 pr-2 pl-4 text-right"
                                            >
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#edf2f4]">
                                        {facilities.map((facility) => {
                                            const isSelected =
                                                validSelectedIds.includes(
                                                    facility.id,
                                                );

                                            return (
                                                <tr
                                                    key={facility.id}
                                                    className={cn(
                                                        'transition-colors hover:bg-[#f8fbfc]',
                                                        isSelected &&
                                                            'bg-[#f2f9f9]',
                                                    )}
                                                >
                                                    <td className="py-3.5 pr-2 pl-2 align-top">
                                                        <Checkbox
                                                            aria-label={`Pilih ${facility.asset_code} ${facility.name}`}
                                                            checked={isSelected}
                                                            onCheckedChange={(
                                                                checked,
                                                            ) =>
                                                                toggleFacilitySelection(
                                                                    facility.id,
                                                                    checked ===
                                                                        true,
                                                                )
                                                            }
                                                            className="mt-1 border-[#9fb1b7] data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                                                        />
                                                    </td>
                                                    <td className="max-w-xs px-3 py-3.5 align-top">
                                                        <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-2.5 py-0.5 text-[11.5px] font-semibold tracking-wide text-[#176c74] tabular-nums">
                                                            {
                                                                facility.asset_code
                                                            }
                                                        </span>
                                                        <p className="mt-1.5 font-medium break-words text-[#17252c]">
                                                            {facility.name}
                                                        </p>
                                                        {facility.notes ? (
                                                            <p className="mt-0.5 line-clamp-2 text-[12px] text-[#566b72]">
                                                                {facility.notes}
                                                            </p>
                                                        ) : null}
                                                    </td>
                                                    <td className="px-4 py-3.5 align-top">
                                                        <p className="font-medium text-[#1a2c33]">
                                                            {
                                                                facility.building_code
                                                            }{' '}
                                                            ·{' '}
                                                            {
                                                                facility.building_name
                                                            }
                                                        </p>
                                                        <p className="mt-0.5 text-[12px] text-[#566b72]">
                                                            {facility.room_name}{' '}
                                                            (
                                                            {
                                                                facility.room_floor
                                                            }
                                                            )
                                                        </p>
                                                    </td>
                                                    <td className="px-4 py-3.5 align-top">
                                                        {facility.default_category_name ? (
                                                            <span className="inline-flex items-center gap-2 text-[#1a2c33]">
                                                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[#eaf6f6] text-[#176c74]">
                                                                    <DamageCategoryIcon
                                                                        name={
                                                                            facility.default_category_icon ??
                                                                            'tag'
                                                                        }
                                                                        className="h-3.5 w-3.5"
                                                                    />
                                                                </span>
                                                                <span>
                                                                    {
                                                                        facility.default_category_name
                                                                    }
                                                                </span>
                                                            </span>
                                                        ) : (
                                                            <span className="text-[12px] text-[#64748b]">
                                                                Belum diatur
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3.5 align-top">
                                                        <FacilityConditionBadge
                                                            condition={
                                                                facility.condition_status
                                                            }
                                                        />
                                                        {facility.reports_count >
                                                        0 ? (
                                                            <p className="mt-1 text-[11px] text-[#566b72] tabular-nums">
                                                                {
                                                                    facility.reports_count
                                                                }{' '}
                                                                laporan
                                                            </p>
                                                        ) : null}
                                                    </td>
                                                    <td className="px-4 py-3.5 align-top">
                                                        <ActiveStatusBadge
                                                            isActive={
                                                                facility.is_active
                                                            }
                                                        />
                                                    </td>
                                                    <td className="py-3.5 pr-2 pl-4 align-top">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                onClick={() =>
                                                                    setQrPreviewFacility(
                                                                        facility,
                                                                    )
                                                                }
                                                                aria-label={`Lihat QR ${facility.name}`}
                                                                className="min-h-[40px] rounded-full border-[#cce3e6] bg-[#f4fbfb] px-3.5 text-[12px] font-medium text-[#176c74] hover:bg-[#eaf6f6]"
                                                            >
                                                                <QrCode
                                                                    aria-hidden="true"
                                                                    className="h-3.5 w-3.5"
                                                                />
                                                                <span>
                                                                    Lihat QR
                                                                </span>
                                                            </Button>
                                                            <MasterDataRowActions
                                                                itemName={
                                                                    facility.name
                                                                }
                                                                onEdit={() =>
                                                                    openEditModal(
                                                                        facility,
                                                                    )
                                                                }
                                                                onDelete={() =>
                                                                    setDeletingFacility(
                                                                        facility,
                                                                    )
                                                                }
                                                            />
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="space-y-3 md:hidden">
                                {facilities.map((facility) => {
                                    const isSelected =
                                        validSelectedIds.includes(facility.id);

                                    return (
                                        <div
                                            key={facility.id}
                                            className={cn(
                                                'rounded-[18px] border p-4',
                                                isSelected
                                                    ? 'border-[#176c74] bg-[#f2f9f9]'
                                                    : 'border-[#e7eff1] bg-[#f8fbfc]',
                                            )}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex min-w-0 items-start gap-2.5">
                                                    <Checkbox
                                                        aria-label={`Pilih ${facility.asset_code} ${facility.name}`}
                                                        checked={isSelected}
                                                        onCheckedChange={(
                                                            checked,
                                                        ) =>
                                                            toggleFacilitySelection(
                                                                facility.id,
                                                                checked ===
                                                                    true,
                                                            )
                                                        }
                                                        className="mt-1 border-[#9fb1b7] data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                                                    />
                                                    <div className="min-w-0">
                                                        <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#176c74] tabular-nums">
                                                            {
                                                                facility.asset_code
                                                            }
                                                        </span>
                                                        <h3 className="mt-1.5 text-[15px] font-medium break-words text-[#17252c]">
                                                            {facility.name}
                                                        </h3>
                                                        <p className="mt-0.5 text-[12.5px] break-words text-[#566b72]">
                                                            {
                                                                facility.building_code
                                                            }{' '}
                                                            ·{' '}
                                                            {facility.room_name}{' '}
                                                            (
                                                            {
                                                                facility.room_floor
                                                            }
                                                            )
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex shrink-0 flex-col items-end gap-1.5">
                                                    <FacilityConditionBadge
                                                        condition={
                                                            facility.condition_status
                                                        }
                                                    />
                                                    <ActiveStatusBadge
                                                        isActive={
                                                            facility.is_active
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#475d64]">
                                                <span>
                                                    Kategori:{' '}
                                                    <strong className="font-medium text-[#17252c]">
                                                        {facility.default_category_name ??
                                                            'Belum diatur'}
                                                    </strong>
                                                </span>
                                                <span className="tabular-nums">
                                                    {facility.reports_count}{' '}
                                                    laporan
                                                </span>
                                            </div>

                                            {facility.notes ? (
                                                <p className="mt-1.5 text-[12.5px] break-words text-[#566b72]">
                                                    {facility.notes}
                                                </p>
                                            ) : null}

                                            <div className="mt-4 grid grid-cols-3 gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setQrPreviewFacility(
                                                            facility,
                                                        )
                                                    }
                                                    aria-label={`Lihat QR ${facility.name}`}
                                                    className="min-h-[44px] w-full rounded-full border-[#cce3e6] bg-[#f4fbfb] px-2 text-[12px] font-medium text-[#176c74]"
                                                >
                                                    QR
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() =>
                                                        openEditModal(facility)
                                                    }
                                                    aria-label={`Ubah ${facility.name}`}
                                                    className="min-h-[44px] w-full rounded-full border-[#d6e1e4] bg-white px-2 text-[12px] font-medium text-[#1b3942]"
                                                >
                                                    Ubah
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setDeletingFacility(
                                                            facility,
                                                        )
                                                    }
                                                    aria-label={`Hapus ${facility.name}`}
                                                    className="min-h-[44px] w-full rounded-full border-[#fecaca] bg-white px-2 text-[12px] font-medium text-[#b91c1c]"
                                                >
                                                    Hapus
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </BentoCard>
            </section>

            <ModalDialog
                open={formOpen}
                onOpenChange={(open) => {
                    setFormOpen(open);
                    if (!open) {
                        setEditingFacility(null);
                    }
                }}
                title={
                    editingFacility
                        ? 'Ubah Data Fasilitas'
                        : 'Tambah Fasilitas Baru'
                }
                description="Kode aset dinormalisasi ke huruf kapital dan QR Token UUID dibuat otomatis oleh sistem."
                maxWidthClass="sm:max-w-xl"
            >
                <form onSubmit={handleFormSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="facility-asset-code"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Kode Aset
                            </Label>
                            <Input
                                id="facility-asset-code"
                                name="asset_code"
                                type="text"
                                required
                                maxLength={50}
                                value={form.data.asset_code}
                                onChange={(event) =>
                                    form.setData(
                                        'asset_code',
                                        event.target.value.toUpperCase(),
                                    )
                                }
                                placeholder="Contoh: VM-GDA-01"
                                aria-invalid={Boolean(form.errors.asset_code)}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.asset_code}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="facility-name"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Nama Fasilitas
                            </Label>
                            <Input
                                id="facility-name"
                                name="name"
                                type="text"
                                required
                                maxLength={150}
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Contoh: Vending Machine Lantai 1"
                                aria-invalid={Boolean(form.errors.name)}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.name}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="facility-building"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Gedung Lokasi
                            </Label>
                            <select
                                id="facility-building"
                                value={modalBuildingId}
                                onChange={(event) =>
                                    handleModalBuildingChange(
                                        event.target.value,
                                    )
                                }
                                className={MASTER_SELECT_CLASS}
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

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="facility-room"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Ruangan / Lantai
                            </Label>
                            <select
                                id="facility-room"
                                name="room_id"
                                required
                                value={form.data.room_id}
                                onChange={(event) =>
                                    form.setData('room_id', event.target.value)
                                }
                                aria-invalid={Boolean(form.errors.room_id)}
                                className={MASTER_SELECT_CLASS}
                            >
                                <option value="" disabled>
                                    {modalRoomOptions.length === 0
                                        ? 'Tidak ada ruangan pada gedung ini'
                                        : 'Pilih ruangan...'}
                                </option>
                                {modalRoomOptions.map((room) => (
                                    <option
                                        key={room.id}
                                        value={String(room.id)}
                                    >
                                        {modalBuildingId === ''
                                            ? `${room.building_code} · `
                                            : ''}
                                        {room.name} ({room.floor})
                                        {room.is_active ? '' : ' (Nonaktif)'}
                                    </option>
                                ))}
                            </select>
                            <InputError
                                message={form.errors.room_id}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>
                    </div>

                    <div className="grid gap-1.5">
                        <Label
                            htmlFor="facility-category"
                            className="text-[13px] font-medium text-[#1a2c33]"
                        >
                            Kategori Kerusakan Default (Opsional)
                        </Label>
                        <select
                            id="facility-category"
                            name="default_category_id"
                            value={form.data.default_category_id}
                            onChange={(event) =>
                                form.setData(
                                    'default_category_id',
                                    event.target.value,
                                )
                            }
                            aria-invalid={Boolean(
                                form.errors.default_category_id,
                            )}
                            className={MASTER_SELECT_CLASS}
                        >
                            <option value="">Tanpa kategori default</option>
                            {categories.map((category) => (
                                <option
                                    key={category.id}
                                    value={String(category.id)}
                                >
                                    {category.name}
                                    {category.is_active ? '' : ' (Nonaktif)'}
                                </option>
                            ))}
                        </select>
                        <InputError
                            message={form.errors.default_category_id}
                            className={MASTER_ERROR_CLASS}
                        />
                    </div>

                    <div className="grid gap-1.5">
                        <Label
                            htmlFor="facility-notes"
                            className="text-[13px] font-medium text-[#1a2c33]"
                        >
                            Catatan Aset (Opsional)
                        </Label>
                        <textarea
                            id="facility-notes"
                            name="notes"
                            value={form.data.notes}
                            onChange={(event) =>
                                form.setData('notes', event.target.value)
                            }
                            placeholder="Lokasi spesifik, merek/tipe unit, atau petunjuk pemeliharaan..."
                            aria-invalid={Boolean(form.errors.notes)}
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <InputError
                            message={form.errors.notes}
                            className={MASTER_ERROR_CLASS}
                        />
                    </div>

                    {editingFacility ? (
                        <div className="rounded-[14px] border border-[#dce6e9] bg-[#f4f8f9] p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[13px] font-medium text-[#1a2c33]">
                                    Kondisi Fasilitas Saat Ini
                                </span>
                                <FacilityConditionBadge
                                    condition={editingFacility.condition_status}
                                />
                            </div>
                            <p className="mt-1.5 text-[12px] text-[#566b72]">
                                Kondisi diperbarui otomatis oleh sistem dari
                                status laporan.
                            </p>
                        </div>
                    ) : null}

                    <div className="flex items-start gap-3 rounded-[14px] bg-[#f4f8f9] p-3.5">
                        <Checkbox
                            id="facility-active"
                            checked={form.data.is_active}
                            onCheckedChange={(checked) =>
                                form.setData('is_active', checked === true)
                            }
                            className="mt-0.5 border-[#9fb1b7] data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                        />
                        <Label
                            htmlFor="facility-active"
                            className="cursor-pointer text-[13px] leading-snug font-normal text-[#1a2c33]"
                        >
                            Fasilitas berstatus aktif dan tersedia untuk
                            pelaporan maupun pemindaian QR.
                        </Label>
                    </div>

                    <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#edf2f4] pt-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={form.processing}
                            onClick={() => setFormOpen(false)}
                            className="h-11 rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64] hover:bg-[#f1f5f6]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={
                                form.processing || form.data.room_id === ''
                            }
                            className="h-11 rounded-full bg-[#183842] px-6 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.16)] hover:bg-[#1f4956]"
                        >
                            {form.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <Save aria-hidden="true" className="h-4 w-4" />
                            )}
                            <span>
                                {form.processing
                                    ? 'Menyimpan...'
                                    : editingFacility
                                      ? 'Simpan Perubahan'
                                      : 'Simpan Fasilitas'}
                            </span>
                        </Button>
                    </div>
                </form>
            </ModalDialog>

            <ModalDialog
                open={qrPreviewFacility !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setQrPreviewFacility(null);
                    }
                }}
                title="QR Code Fasilitas"
                description="Pindai atau unduh label QR Code untuk ditempel pada unit fasilitas."
                maxWidthClass="sm:max-w-md"
                footer={
                    qrPreviewFacility ? (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setQrPreviewFacility(null)}
                                className="h-11 rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64] hover:bg-[#f1f5f6]"
                            >
                                Tutup
                            </Button>
                            <Link
                                href={`/admin/facilities/qr-print?ids=${qrPreviewFacility.id}`}
                                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#176c74] px-5 text-[13px] font-medium text-white hover:bg-[#135a61]"
                            >
                                <Printer
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                                <span>Cetak Label A4</span>
                            </Link>
                        </>
                    ) : null
                }
            >
                {qrPreviewFacility ? (
                    <QrCodeCard
                        assetCode={qrPreviewFacility.asset_code}
                        facilityName={qrPreviewFacility.name}
                        locationLabel={formatFacilityLocation(
                            qrPreviewFacility,
                        )}
                        qrToken={qrPreviewFacility.qr_token}
                        qrUrl={qrPreviewFacility.qr_url}
                    />
                ) : null}
            </ModalDialog>

            <DeleteConfirmDialog
                open={deletingFacility !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) {
                        setDeletingFacility(null);
                    }
                }}
                title="Hapus Fasilitas"
                targetLabel={
                    deletingFacility
                        ? `${deletingFacility.asset_code} · ${deletingFacility.name}`
                        : ''
                }
                dependencyWarning={
                    deletingFacility && deletingFacility.reports_count > 0
                        ? `Fasilitas ini sudah memiliki ${deletingFacility.reports_count} riwayat laporan sehingga tidak dapat dihapus. Nonaktifkan fasilitas jika aset sudah tidak digunakan.`
                        : null
                }
                processing={deleting}
                onConfirm={handleConfirmDelete}
            />
        </RuangRawatShell>
    );
}
