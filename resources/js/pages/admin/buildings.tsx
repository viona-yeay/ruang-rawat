import { router, useForm } from '@inertiajs/react';
import { Building2, Layers, Save } from 'lucide-react';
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
    MASTER_TEXTAREA_CLASS,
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
import type {
    BuildingItem,
    MasterDataStatusFilter,
    MasterDataSummary,
} from '@/types/ruangrawat';

type Props = {
    buildings: BuildingItem[];
    filters: {
        q: string;
        status: MasterDataStatusFilter;
    };
    summary: MasterDataSummary;
};

type BuildingFormData = {
    code: string;
    name: string;
    floors_count: string;
    description: string;
    is_active: boolean;
};

export default function AdminBuildingsPage({
    buildings,
    filters,
    summary,
}: Props) {
    const [searchInput, setSearchInput] = useState(filters.q);
    const [statusFilter, setStatusFilter] = useState<MasterDataStatusFilter>(
        filters.status,
    );
    const [formOpen, setFormOpen] = useState(false);
    const [editingBuilding, setEditingBuilding] = useState<BuildingItem | null>(
        null,
    );
    const [deletingBuilding, setDeletingBuilding] =
        useState<BuildingItem | null>(null);
    const [deleting, setDeleting] = useState(false);

    const searchTimerRef = useRef<number | null>(null);

    const form = useForm<BuildingFormData>({
        code: '',
        name: '',
        floors_count: '',
        description: '',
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
        nextStatus: MasterDataStatusFilter,
    ) {
        const params: Record<string, string> = {};

        if (nextSearch.trim() !== '') {
            params.q = nextSearch.trim();
        }

        if (nextStatus !== 'all') {
            params.status = nextStatus;
        }

        router.get('/admin/buildings', params, {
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
            navigateWithFilters(value, statusFilter);
        }, 250);
    }

    function handleSearchSubmit() {
        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
        }

        navigateWithFilters(searchInput, statusFilter);
    }

    function handleStatusChange(nextStatus: MasterDataStatusFilter) {
        setStatusFilter(nextStatus);
        navigateWithFilters(searchInput, nextStatus);
    }

    function handleResetFilters() {
        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
        }

        setSearchInput('');
        setStatusFilter('all');
        navigateWithFilters('', 'all');
    }

    function openCreateModal() {
        setEditingBuilding(null);
        form.clearErrors();
        form.setData({
            code: '',
            name: '',
            floors_count: '',
            description: '',
            is_active: true,
        });
        setFormOpen(true);
    }

    function openEditModal(building: BuildingItem) {
        setEditingBuilding(building);
        form.clearErrors();
        form.setData({
            code: building.code,
            name: building.name,
            floors_count:
                building.floors_count !== null
                    ? String(building.floors_count)
                    : '',
            description: building.description ?? '',
            is_active: building.is_active,
        });
        setFormOpen(true);
    }

    function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        form.transform((data) => ({
            code: data.code,
            name: data.name,
            floors_count:
                data.floors_count.trim() === ''
                    ? null
                    : Number(data.floors_count),
            description:
                data.description.trim() === '' ? null : data.description,
            is_active: data.is_active,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                setEditingBuilding(null);
            },
        };

        if (editingBuilding) {
            form.patch(`/admin/buildings/${editingBuilding.id}`, options);
        } else {
            form.post('/admin/buildings', options);
        }
    }

    function handleConfirmDelete() {
        if (!deletingBuilding || deleting) {
            return;
        }

        router.delete(`/admin/buildings/${deletingBuilding.id}`, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setDeletingBuilding(null);
            },
        });
    }

    const hasActiveFilters =
        searchInput.trim() !== '' || statusFilter !== 'all';

    return (
        <RuangRawatShell
            title="Master Data Gedung"
            headerSearchPlaceholder="Cari kode atau nama gedung..."
            onSearch={handleSearchChange}
        >
            <AdminMasterHero
                activeTab="buildings"
                title="Kelola Gedung"
                subtitle="Atur daftar gedung kampus sebagai induk lokasi ruangan dan aset fasilitas."
                ctaLabel="Tambah Gedung"
                onCreate={openCreateModal}
                summary={summary}
                itemUnit="gedung"
            />

            <section className="mt-5">
                <BentoCard
                    title="Daftar Gedung Kampus"
                    subtitle={`Menampilkan ${buildings.length} dari ${summary.total} gedung terdaftar`}
                    icon={<Building2 aria-hidden="true" className="h-4 w-4" />}
                >
                    <MasterDataFilterToolbar
                        searchId="buildings-search"
                        searchValue={searchInput}
                        searchPlaceholder="Cari kode, nama, atau keterangan gedung..."
                        onSearchChange={handleSearchChange}
                        onSearchSubmit={handleSearchSubmit}
                        statusId="buildings-status-filter"
                        statusValue={statusFilter}
                        onStatusChange={handleStatusChange}
                        hasActiveFilters={hasActiveFilters}
                        onReset={handleResetFilters}
                    />

                    {buildings.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <Building2
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada gedung yang sesuai filter'
                                    : 'Belum ada gedung terdaftar'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                {hasActiveFilters
                                    ? 'Coba ubah kata kunci pencarian atau setel ulang filter status.'
                                    : 'Tambahkan gedung pertama untuk mulai menata ruangan dan fasilitas kampus.'}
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
                                ) : (
                                    <Button
                                        type="button"
                                        onClick={openCreateModal}
                                        className="h-11 rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        Tambah Gedung Pertama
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
                                                Kode
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Nama Gedung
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
                                                Cakupan Aset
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
                                        {buildings.map((building) => (
                                            <tr
                                                key={building.id}
                                                className="transition-colors hover:bg-[#f8fbfc]"
                                            >
                                                <td className="py-3.5 pr-4 pl-2 align-top">
                                                    <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-2.5 py-1 text-[12px] font-semibold tracking-wide text-[#176c74] tabular-nums">
                                                        {building.code}
                                                    </span>
                                                </td>
                                                <td className="max-w-sm px-4 py-3.5 align-top">
                                                    <p className="font-medium break-words text-[#17252c]">
                                                        {building.name}
                                                    </p>
                                                    {building.description ? (
                                                        <p className="mt-0.5 line-clamp-2 text-[12px] text-[#566b72]">
                                                            {
                                                                building.description
                                                            }
                                                        </p>
                                                    ) : null}
                                                </td>
                                                <td className="px-4 py-3.5 align-top whitespace-nowrap text-[#475d64] tabular-nums">
                                                    {building.floors_count !==
                                                    null
                                                        ? `${building.floors_count} lantai`
                                                        : 'Belum diisi'}
                                                </td>
                                                <td className="px-4 py-3.5 align-top whitespace-nowrap text-[#475d64] tabular-nums">
                                                    <span>
                                                        {building.rooms_count}{' '}
                                                        ruangan
                                                    </span>
                                                    <span
                                                        aria-hidden="true"
                                                        className="mx-1.5 text-[#9fb1b7]"
                                                    >
                                                        ·
                                                    </span>
                                                    <span>
                                                        {
                                                            building.facilities_count
                                                        }{' '}
                                                        fasilitas
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 align-top">
                                                    <ActiveStatusBadge
                                                        isActive={
                                                            building.is_active
                                                        }
                                                    />
                                                </td>
                                                <td className="py-3.5 pr-2 pl-4 align-top">
                                                    <MasterDataRowActions
                                                        itemName={building.name}
                                                        onEdit={() =>
                                                            openEditModal(
                                                                building,
                                                            )
                                                        }
                                                        onDelete={() =>
                                                            setDeletingBuilding(
                                                                building,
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
                                {buildings.map((building) => (
                                    <div
                                        key={building.id}
                                        className="rounded-[18px] border border-[#e7eff1] bg-[#f8fbfc] p-4"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#176c74] tabular-nums">
                                                    {building.code}
                                                </span>
                                                <h3 className="mt-2 text-[15px] font-medium break-words text-[#17252c]">
                                                    {building.name}
                                                </h3>
                                            </div>
                                            <ActiveStatusBadge
                                                isActive={building.is_active}
                                            />
                                        </div>

                                        {building.description ? (
                                            <p className="mt-1.5 text-[12.5px] break-words text-[#566b72]">
                                                {building.description}
                                            </p>
                                        ) : null}

                                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#475d64] tabular-nums">
                                            <span className="inline-flex items-center gap-1">
                                                <Layers
                                                    aria-hidden="true"
                                                    className="h-3.5 w-3.5 text-[#176c74]"
                                                />
                                                {building.floors_count !== null
                                                    ? `${building.floors_count} lantai`
                                                    : 'Lantai belum diisi'}
                                            </span>
                                            <span>
                                                {building.rooms_count} ruangan ·{' '}
                                                {building.facilities_count}{' '}
                                                fasilitas
                                            </span>
                                        </div>

                                        <div className="mt-4 grid grid-cols-2 gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    openEditModal(building)
                                                }
                                                aria-label={`Ubah ${building.name}`}
                                                className="min-h-[44px] w-full rounded-full border-[#d6e1e4] bg-white text-[12.5px] font-medium text-[#1b3942]"
                                            >
                                                Ubah
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    setDeletingBuilding(
                                                        building,
                                                    )
                                                }
                                                aria-label={`Hapus ${building.name}`}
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
                        setEditingBuilding(null);
                    }
                }}
                title={editingBuilding ? 'Ubah Data Gedung' : 'Tambah Gedung'}
                description="Kode gedung dinormalisasi menjadi huruf kapital dan harus unik."
            >
                <form onSubmit={handleFormSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="building-code"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Kode Gedung
                            </Label>
                            <Input
                                id="building-code"
                                name="code"
                                type="text"
                                required
                                maxLength={32}
                                value={form.data.code}
                                onChange={(event) =>
                                    form.setData(
                                        'code',
                                        event.target.value.toUpperCase(),
                                    )
                                }
                                placeholder="Contoh: GD-A"
                                aria-invalid={Boolean(form.errors.code)}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.code}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="building-floors"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Jumlah Lantai (Opsional)
                            </Label>
                            <Input
                                id="building-floors"
                                name="floors_count"
                                type="number"
                                min={1}
                                max={100}
                                value={form.data.floors_count}
                                onChange={(event) =>
                                    form.setData(
                                        'floors_count',
                                        event.target.value,
                                    )
                                }
                                placeholder="Contoh: 4"
                                aria-invalid={Boolean(form.errors.floors_count)}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.floors_count}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>
                    </div>

                    <div className="grid gap-1.5">
                        <Label
                            htmlFor="building-name"
                            className="text-[13px] font-medium text-[#1a2c33]"
                        >
                            Nama Gedung
                        </Label>
                        <Input
                            id="building-name"
                            name="name"
                            type="text"
                            required
                            maxLength={150}
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            placeholder="Contoh: Gedung A Perkuliahan"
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
                            htmlFor="building-description"
                            className="text-[13px] font-medium text-[#1a2c33]"
                        >
                            Keterangan (Opsional)
                        </Label>
                        <textarea
                            id="building-description"
                            name="description"
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData('description', event.target.value)
                            }
                            placeholder="Catatan lokasi, fungsi gedung, atau akses utama..."
                            aria-invalid={Boolean(form.errors.description)}
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <InputError
                            message={form.errors.description}
                            className={MASTER_ERROR_CLASS}
                        />
                    </div>

                    <div className="flex items-start gap-3 rounded-[14px] bg-[#f4f8f9] p-3.5">
                        <Checkbox
                            id="building-active"
                            checked={form.data.is_active}
                            onCheckedChange={(checked) =>
                                form.setData('is_active', checked === true)
                            }
                            className="mt-0.5 border-[#9fb1b7] data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                        />
                        <Label
                            htmlFor="building-active"
                            className="cursor-pointer text-[13px] leading-snug font-normal text-[#1a2c33]"
                        >
                            Gedung berstatus aktif dan tersedia pada pilihan
                            ruangan maupun fasilitas.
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
                                    : editingBuilding
                                      ? 'Simpan Perubahan'
                                      : 'Simpan Gedung'}
                            </span>
                        </Button>
                    </div>
                </form>
            </ModalDialog>

            <DeleteConfirmDialog
                open={deletingBuilding !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) {
                        setDeletingBuilding(null);
                    }
                }}
                title="Hapus Gedung"
                targetLabel={
                    deletingBuilding
                        ? `${deletingBuilding.code} · ${deletingBuilding.name}`
                        : ''
                }
                dependencyWarning={
                    deletingBuilding && deletingBuilding.rooms_count > 0
                        ? `Gedung ini masih memiliki ${deletingBuilding.rooms_count} ruangan terdaftar. Hapus atau pindahkan ruangan terlebih dahulu.`
                        : null
                }
                processing={deleting}
                onConfirm={handleConfirmDelete}
            />
        </RuangRawatShell>
    );
}
