import { Link, router, useForm } from '@inertiajs/react';
import { Building2, DoorOpen, Save } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import {
    ActiveStatusBadge,
    AdminMasterHero,
    DeleteConfirmDialog,
    MASTER_ERROR_CLASS,
    MASTER_INPUT_CLASS,
    MASTER_SELECT_CLASS,
    MasterDataFilterToolbar,
    MasterDataRowActions,
} from '@/components/ruangrawat/master-data-ui';
import { ModalDialog } from '@/components/ruangrawat/modal-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type {
    BuildingOption,
    MasterDataStatusFilter,
    MasterDataSummary,
    RoomItem,
} from '@/types/ruangrawat';

type Props = {
    rooms: RoomItem[];
    buildings: BuildingOption[];
    filters: {
        q: string;
        building_id: string;
        status: MasterDataStatusFilter;
    };
    summary: MasterDataSummary;
};

type RoomFormData = {
    building_id: string;
    name: string;
    floor: string;
    is_active: boolean;
};

export default function AdminRoomsPage({
    rooms,
    buildings,
    filters,
    summary,
}: Props) {
    const [searchInput, setSearchInput] = useState(filters.q);
    const [buildingFilter, setBuildingFilter] = useState(filters.building_id);
    const [statusFilter, setStatusFilter] = useState<MasterDataStatusFilter>(
        filters.status,
    );
    const [formOpen, setFormOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
    const [deletingRoom, setDeletingRoom] = useState<RoomItem | null>(null);
    const [deleting, setDeleting] = useState(false);

    const searchTimerRef = useRef<number | null>(null);

    const defaultBuildingId =
        filters.building_id !== ''
            ? filters.building_id
            : String(
                  buildings.find((building) => building.is_active)?.id ??
                      buildings[0]?.id ??
                      '',
              );

    const form = useForm<RoomFormData>({
        building_id: defaultBuildingId,
        name: '',
        floor: '',
        is_active: true,
    });

    useEffect(() => {
        return () => {
            if (searchTimerRef.current !== null) {
                window.clearTimeout(searchTimerRef.current);
            }
        };
    }, []);

    function navigateWithFilters(
        nextSearch: string,
        nextBuildingId: string,
        nextStatus: MasterDataStatusFilter,
    ) {
        const params: Record<string, string> = {};

        if (nextSearch.trim() !== '') {
            params.q = nextSearch.trim();
        }

        if (nextBuildingId !== '') {
            params.building_id = nextBuildingId;
        }

        if (nextStatus !== 'all') {
            params.status = nextStatus;
        }

        router.get('/admin/rooms', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    function handleSearchChange(value: string) {
        setSearchInput(value);

        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
        }

        searchTimerRef.current = window.setTimeout(() => {
            navigateWithFilters(value, buildingFilter, statusFilter);
        }, 250);
    }

    function handleSearchSubmit() {
        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
        }

        navigateWithFilters(searchInput, buildingFilter, statusFilter);
    }

    function handleBuildingFilterChange(nextBuildingId: string) {
        setBuildingFilter(nextBuildingId);
        navigateWithFilters(searchInput, nextBuildingId, statusFilter);
    }

    function handleStatusChange(nextStatus: MasterDataStatusFilter) {
        setStatusFilter(nextStatus);
        navigateWithFilters(searchInput, buildingFilter, nextStatus);
    }

    function handleResetFilters() {
        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
        }

        setSearchInput('');
        setBuildingFilter('');
        setStatusFilter('all');
        navigateWithFilters('', '', 'all');
    }

    function openCreateModal() {
        setEditingRoom(null);
        form.clearErrors();
        form.setData({
            building_id: defaultBuildingId,
            name: '',
            floor: '',
            is_active: true,
        });
        setFormOpen(true);
    }

    function openEditModal(room: RoomItem) {
        setEditingRoom(room);
        form.clearErrors();
        form.setData({
            building_id: String(room.building_id),
            name: room.name,
            floor: room.floor,
            is_active: room.is_active,
        });
        setFormOpen(true);
    }

    function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        form.transform((data) => ({
            building_id:
                data.building_id === '' ? null : Number(data.building_id),
            name: data.name,
            floor: data.floor,
            is_active: data.is_active,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                setEditingRoom(null);
            },
        };

        if (editingRoom) {
            form.patch(`/admin/rooms/${editingRoom.id}`, options);
        } else {
            form.post('/admin/rooms', options);
        }
    }

    function handleConfirmDelete() {
        if (!deletingRoom || deleting) {
            return;
        }

        router.delete(`/admin/rooms/${deletingRoom.id}`, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setDeletingRoom(null);
            },
        });
    }

    const hasActiveFilters =
        searchInput.trim() !== '' ||
        buildingFilter !== '' ||
        statusFilter !== 'all';

    return (
        <RuangRawatShell
            title="Master Data Ruangan"
            headerSearchPlaceholder="Cari nama ruangan, lantai, atau gedung..."
            onSearch={handleSearchChange}
        >
            <AdminMasterHero
                activeTab="rooms"
                title="Kelola Ruangan"
                subtitle="Atur ruangan dan lantai pada tiap gedung untuk pemetaan fasilitas serta lokasi pelaporan."
                ctaLabel="Tambah Ruangan"
                onCreate={openCreateModal}
                summary={summary}
                itemUnit="ruangan"
            />

            <section className="mt-5">
                <BentoCard
                    title="Daftar Ruangan Kampus"
                    subtitle={`Menampilkan ${rooms.length} dari ${summary.total} ruangan terdaftar`}
                    icon={<DoorOpen aria-hidden="true" className="h-4 w-4" />}
                >
                    <MasterDataFilterToolbar
                        searchId="rooms-search"
                        searchValue={searchInput}
                        searchPlaceholder="Cari nama ruangan, lantai, atau kode gedung..."
                        onSearchChange={handleSearchChange}
                        onSearchSubmit={handleSearchSubmit}
                        statusId="rooms-status-filter"
                        statusValue={statusFilter}
                        onStatusChange={handleStatusChange}
                        extraFilters={
                            <div className="sm:w-56">
                                <label
                                    htmlFor="rooms-building-filter"
                                    className="sr-only"
                                >
                                    Filter gedung
                                </label>
                                <select
                                    id="rooms-building-filter"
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
                        }
                        hasActiveFilters={hasActiveFilters}
                        onReset={handleResetFilters}
                    />

                    {rooms.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <DoorOpen
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada ruangan yang sesuai filter'
                                    : 'Belum ada ruangan terdaftar'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                {hasActiveFilters
                                    ? 'Ubah kata kunci pencarian, pilihan gedung, atau status filter.'
                                    : buildings.length === 0
                                      ? 'Tambahkan minimal satu gedung terlebih dahulu sebelum mendaftarkan ruangan.'
                                      : 'Tambahkan ruangan pertama untuk menempatkan unit fasilitas kampus.'}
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
                                ) : buildings.length === 0 ? (
                                    <Link
                                        href="/admin/buildings"
                                        className="inline-flex h-11 items-center gap-2 rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        <Building2
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Kelola Gedung</span>
                                    </Link>
                                ) : (
                                    <Button
                                        type="button"
                                        onClick={openCreateModal}
                                        className="h-11 rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        Tambah Ruangan Pertama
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
                                                className="py-3 pr-4 pl-2"
                                            >
                                                Ruangan
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Gedung Induk
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Lantai
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Fasilitas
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
                                        {rooms.map((room) => (
                                            <tr
                                                key={room.id}
                                                className="transition-colors hover:bg-[#f8fbfc]"
                                            >
                                                <td className="py-3.5 pr-4 pl-2 align-top">
                                                    <p className="font-medium break-words text-[#17252c]">
                                                        {room.name}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3.5 align-top">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-2 py-0.5 text-[11px] font-semibold text-[#176c74] tabular-nums">
                                                            {room.building_code}
                                                        </span>
                                                        <span className="text-[#1a2c33]">
                                                            {room.building_name}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 align-top whitespace-nowrap text-[#475d64]">
                                                    {room.floor}
                                                </td>
                                                <td className="px-4 py-3.5 align-top whitespace-nowrap text-[#475d64] tabular-nums">
                                                    {room.facilities_count}{' '}
                                                    fasilitas
                                                </td>
                                                <td className="px-4 py-3.5 align-top">
                                                    <ActiveStatusBadge
                                                        isActive={
                                                            room.is_active
                                                        }
                                                    />
                                                </td>
                                                <td className="py-3.5 pr-2 pl-4 align-top">
                                                    <MasterDataRowActions
                                                        itemName={room.name}
                                                        onEdit={() =>
                                                            openEditModal(room)
                                                        }
                                                        onDelete={() =>
                                                            setDeletingRoom(
                                                                room,
                                                            )
                                                        }
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="space-y-3 md:hidden">
                                {rooms.map((room) => (
                                    <div
                                        key={room.id}
                                        className="rounded-[18px] border border-[#e7eff1] bg-[#f8fbfc] p-4"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-2.5 py-0.5 text-[11px] font-semibold text-[#176c74] tabular-nums">
                                                    {room.building_code} ·{' '}
                                                    {room.floor}
                                                </span>
                                                <h3 className="mt-2 text-[15px] font-medium break-words text-[#17252c]">
                                                    {room.name}
                                                </h3>
                                                <p className="mt-0.5 text-[12.5px] text-[#566b72]">
                                                    {room.building_name}
                                                </p>
                                            </div>
                                            <ActiveStatusBadge
                                                isActive={room.is_active}
                                            />
                                        </div>

                                        <p className="mt-2.5 text-[12px] text-[#475d64] tabular-nums">
                                            {room.facilities_count} fasilitas
                                            terdaftar
                                        </p>

                                        <div className="mt-4 grid grid-cols-2 gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    openEditModal(room)
                                                }
                                                aria-label={`Ubah ${room.name}`}
                                                className="min-h-[44px] w-full rounded-full border-[#d6e1e4] bg-white text-[12.5px] font-medium text-[#1b3942]"
                                            >
                                                Ubah
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    setDeletingRoom(room)
                                                }
                                                aria-label={`Hapus ${room.name}`}
                                                className="min-h-[44px] w-full rounded-full border-[#fecaca] bg-white text-[12.5px] font-medium text-[#b91c1c]"
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    </div>
                                ))}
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
                        setEditingRoom(null);
                    }
                }}
                title={editingRoom ? 'Ubah Data Ruangan' : 'Tambah Ruangan'}
                description="Pilih gedung induk lalu tentukan nama ruangan dan keterangan lantai."
            >
                <form onSubmit={handleFormSubmit} className="space-y-4">
                    <div className="grid gap-1.5">
                        <Label
                            htmlFor="room-building"
                            className="text-[13px] font-medium text-[#1a2c33]"
                        >
                            Gedung
                        </Label>
                        <select
                            id="room-building"
                            name="building_id"
                            required
                            value={form.data.building_id}
                            onChange={(event) =>
                                form.setData('building_id', event.target.value)
                            }
                            aria-invalid={Boolean(form.errors.building_id)}
                            className={MASTER_SELECT_CLASS}
                        >
                            <option value="" disabled>
                                Pilih gedung...
                            </option>
                            {buildings.map((building) => (
                                <option
                                    key={building.id}
                                    value={String(building.id)}
                                >
                                    {building.code} · {building.name}
                                    {building.is_active ? '' : ' (Nonaktif)'}
                                </option>
                            ))}
                        </select>
                        <InputError
                            message={form.errors.building_id}
                            className={MASTER_ERROR_CLASS}
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="room-name"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Nama Ruangan
                            </Label>
                            <Input
                                id="room-name"
                                name="name"
                                type="text"
                                required
                                maxLength={150}
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Contoh: Ruang Kelas A-201"
                                aria-invalid={Boolean(form.errors.name)}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.name}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="room-floor"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Lantai
                            </Label>
                            <Input
                                id="room-floor"
                                name="floor"
                                type="text"
                                required
                                maxLength={40}
                                value={form.data.floor}
                                onChange={(event) =>
                                    form.setData('floor', event.target.value)
                                }
                                placeholder="Contoh: Lantai 2"
                                aria-invalid={Boolean(form.errors.floor)}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.floor}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-[14px] bg-[#f4f8f9] p-3.5">
                        <Checkbox
                            id="room-active"
                            checked={form.data.is_active}
                            onCheckedChange={(checked) =>
                                form.setData('is_active', checked === true)
                            }
                            className="mt-0.5 border-[#9fb1b7] data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                        />
                        <Label
                            htmlFor="room-active"
                            className="cursor-pointer text-[13px] leading-snug font-normal text-[#1a2c33]"
                        >
                            Ruangan berstatus aktif dan tersedia saat menambah
                            fasilitas baru.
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
                            disabled={form.processing}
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
                                    : editingRoom
                                      ? 'Simpan Perubahan'
                                      : 'Simpan Ruangan'}
                            </span>
                        </Button>
                    </div>
                </form>
            </ModalDialog>

            <DeleteConfirmDialog
                open={deletingRoom !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) {
                        setDeletingRoom(null);
                    }
                }}
                title="Hapus Ruangan"
                targetLabel={
                    deletingRoom
                        ? `${deletingRoom.name} (${deletingRoom.building_code})`
                        : ''
                }
                dependencyWarning={
                    deletingRoom && deletingRoom.facilities_count > 0
                        ? `Ruangan ini masih memiliki ${deletingRoom.facilities_count} fasilitas terdaftar. Pindahkan atau hapus fasilitas terlebih dahulu.`
                        : null
                }
                processing={deleting}
                onConfirm={handleConfirmDelete}
            />
        </RuangRawatShell>
    );
}
