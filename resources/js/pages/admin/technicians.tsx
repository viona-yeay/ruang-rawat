import { useForm } from '@inertiajs/react';
import { Pencil, Plus, Power, Save, Wrench } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import {
    ActiveStatusBadge,
    MASTER_ERROR_CLASS,
    MASTER_INPUT_CLASS,
    MASTER_SELECT_CLASS,
    MasterDataFilterToolbar,
} from '@/components/ruangrawat/master-data-ui';
import { ModalDialog } from '@/components/ruangrawat/modal-dialog';
import {
    ActiveTaskBlockerError,
    ActiveWorkloadBadge,
    UserIdentityCell,
    UserStatusToggleModal,
} from '@/components/ruangrawat/user-management-ui';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useMasterDataFilters } from '@/hooks/use-master-data-filters';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { describePasswordRules } from '@/lib/password-rules';
import { cn } from '@/lib/utils';
import type {
    ManagedUserItem,
    MasterDataStatusFilter,
    MasterDataSummary,
    TechnicianGroupCount,
    TechnicianSpecialty,
    TechnicianSpecialtyFilter,
    TechnicianSpecialtyOption,
} from '@/types/ruangrawat';

type Props = {
    technicians: ManagedUserItem[];
    specialties: TechnicianSpecialtyOption[];
    groups: TechnicianGroupCount[];
    filters: {
        q: string;
        specialty: TechnicianSpecialtyFilter;
        status: MasterDataStatusFilter;
    };
    summary: MasterDataSummary;
    passwordRules: string;
};

type TechnicianFormData = {
    name: string;
    email: string;
    identity_number: string;
    phone: string;
    specialty: TechnicianSpecialty;
    password: string;
    password_confirmation: string;
    is_active: boolean;
};

export default function AdminTechniciansPage({
    technicians,
    specialties,
    groups,
    filters,
    summary,
    passwordRules,
}: Props) {
    const {
        searchInput,
        statusFilter,
        specialtyFilter,
        handleSearchChange,
        handleSearchSubmit,
        handleStatusChange,
        handleSpecialtyFilterChange,
        handleResetFilters,
    } = useMasterDataFilters({
        endpoint: '/admin/technicians',
        initialSearch: filters.q,
        initialStatus: filters.status,
        initialSpecialty: filters.specialty,
    });

    const passwordGuide = describePasswordRules(passwordRules);
    const defaultSpecialty = specialties[0]?.value ?? 'umum';

    const [formOpen, setFormOpen] = useState(false);
    const [editingTechnician, setEditingTechnician] =
        useState<ManagedUserItem | null>(null);
    const [togglingTechnician, setTogglingTechnician] =
        useState<ManagedUserItem | null>(null);

    const form = useForm<TechnicianFormData>({
        name: '',
        email: '',
        identity_number: '',
        phone: '',
        specialty: defaultSpecialty,
        password: '',
        password_confirmation: '',
        is_active: true,
    });

    function openCreateModal() {
        setEditingTechnician(null);
        form.clearErrors();
        form.setData({
            name: '',
            email: '',
            identity_number: '',
            phone: '',
            specialty:
                specialtyFilter !== 'all' ? specialtyFilter : defaultSpecialty,
            password: '',
            password_confirmation: '',
            is_active: true,
        });
        setFormOpen(true);
    }

    function openEditModal(technician: ManagedUserItem) {
        setEditingTechnician(technician);
        form.clearErrors();
        form.setData({
            name: technician.name,
            email: technician.email,
            identity_number: technician.identity_number ?? '',
            phone: technician.phone ?? '',
            specialty: technician.specialty ?? defaultSpecialty,
            password: '',
            password_confirmation: '',
            is_active: technician.is_active,
        });
        setFormOpen(true);
    }

    function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        form.transform((data) => {
            const payload: Record<string, string | boolean | null> = {
                name: data.name,
                email: data.email,
                identity_number:
                    data.identity_number.trim() === ''
                        ? null
                        : data.identity_number,
                phone: data.phone.trim() === '' ? null : data.phone,
                specialty: data.specialty,
                is_active: data.is_active,
            };

            if (!editingTechnician || data.password !== '') {
                payload.password = data.password;
                payload.password_confirmation = data.password_confirmation;
            }

            return payload;
        });

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                setEditingTechnician(null);
            },
        };

        if (editingTechnician) {
            form.patch(`/admin/technicians/${editingTechnician.id}`, options);
        } else {
            form.post('/admin/technicians', options);
        }
    }

    const hasActiveFilters =
        searchInput.trim() !== '' ||
        specialtyFilter !== 'all' ||
        statusFilter !== 'all';

    return (
        <RuangRawatShell
            title="Kelola Teknisi"
            headerSearchPlaceholder="Cari nama, email, NIP, atau telepon teknisi..."
            onSearch={handleSearchChange}
        >
            <section data-ui="hero-header">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <h1 className="text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                            Kelola Teknisi
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-[13px] font-normal text-white/90">
                            Atur akun teknisi lapangan, spesialisasi teknis,
                            serta pantau beban tugas aktif sebelum penonaktifan.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-3.5 py-2 text-[12px] text-white/95 backdrop-blur-md">
                            <span className="tabular-nums">
                                {summary.total} teknisi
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

                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                        >
                            <span>Tambah Teknisi</span>
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                                <Plus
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
                    title="Direktori Teknisi Kampus"
                    subtitle={`Menampilkan ${technicians.length} dari ${summary.total} teknisi terdaftar`}
                    icon={<Wrench aria-hidden="true" className="h-4 w-4" />}
                >
                    <div className="mb-4 grid gap-2.5 sm:grid-cols-3">
                        {groups.map((group) => (
                            <div
                                key={group.label}
                                className="flex items-center justify-between gap-3 rounded-[14px] border border-[#e7eff1] bg-[#f8fbfc] px-3.5 py-2.5"
                            >
                                <span className="text-[12.5px] font-medium text-[#1a2c33]">
                                    {group.label}
                                </span>
                                <span className="text-[12px] text-[#566b72] tabular-nums">
                                    <strong className="font-semibold text-[#176c74]">
                                        {group.active}
                                    </strong>{' '}
                                    aktif / {group.total}
                                </span>
                            </div>
                        ))}
                    </div>

                    <MasterDataFilterToolbar
                        searchId="technicians-search"
                        searchValue={searchInput}
                        searchPlaceholder="Cari nama, email, NIP, atau no. HP teknisi..."
                        onSearchChange={handleSearchChange}
                        onSearchSubmit={handleSearchSubmit}
                        statusId="technicians-status-filter"
                        statusValue={statusFilter}
                        onStatusChange={handleStatusChange}
                        extraFilters={
                            <div className="sm:w-56">
                                <label
                                    htmlFor="technicians-specialty-filter"
                                    className="sr-only"
                                >
                                    Filter spesialisasi teknisi
                                </label>
                                <select
                                    id="technicians-specialty-filter"
                                    value={specialtyFilter}
                                    onChange={(event) =>
                                        handleSpecialtyFilterChange(
                                            event.target
                                                .value as TechnicianSpecialtyFilter,
                                        )
                                    }
                                    className={cn(
                                        MASTER_SELECT_CLASS,
                                        'bg-white',
                                    )}
                                >
                                    <option value="all">
                                        Semua Spesialisasi
                                    </option>
                                    {specialties.map((item) => (
                                        <option
                                            key={item.value}
                                            value={item.value}
                                        >
                                            {item.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        }
                        hasActiveFilters={hasActiveFilters}
                        onReset={handleResetFilters}
                    />

                    {technicians.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <Wrench
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada teknisi yang sesuai filter'
                                    : 'Belum ada akun teknisi terdaftar'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                {hasActiveFilters
                                    ? 'Ubah kata kunci pencarian, spesialisasi, atau status aktif.'
                                    : 'Tambahkan teknisi pertama dengan spesialisasi bidang untuk mulai menugaskan laporan perbaikan.'}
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
                                        Tambah Teknisi Pertama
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
                                                Teknisi
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Spesialisasi & Grup
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Beban Kerja Aktif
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
                                        {technicians.map((technician) => (
                                            <tr
                                                key={technician.id}
                                                className="transition-colors hover:bg-[#f8fbfc]"
                                            >
                                                <td className="max-w-sm py-3.5 pr-4 pl-2 align-top">
                                                    <UserIdentityCell
                                                        user={technician}
                                                    />
                                                </td>
                                                <td className="px-4 py-3.5 align-top">
                                                    <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-2.5 py-1 text-[12px] font-medium text-[#176c74]">
                                                        {technician.specialty_label ??
                                                            'Umum'}
                                                    </span>
                                                    <p className="mt-1 text-[11.5px] text-[#566b72]">
                                                        {technician.dashboard_group ??
                                                            'Jaringan & Umum'}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3.5 align-top">
                                                    <ActiveWorkloadBadge
                                                        userId={technician.id}
                                                        activeTasksCount={
                                                            technician.active_tasks_count
                                                        }
                                                    />
                                                </td>
                                                <td className="px-4 py-3.5 align-top">
                                                    <ActiveStatusBadge
                                                        isActive={
                                                            technician.is_active
                                                        }
                                                    />
                                                </td>
                                                <td className="py-3.5 pr-2 pl-4 align-top">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            onClick={() =>
                                                                openEditModal(
                                                                    technician,
                                                                )
                                                            }
                                                            aria-label={`Ubah ${technician.name}`}
                                                            className="min-h-[40px] rounded-full border-[#d6e1e4] bg-white px-3.5 text-[12px] font-medium text-[#1b3942] hover:bg-[#eaf6f6]"
                                                        >
                                                            <Pencil
                                                                aria-hidden="true"
                                                                className="h-3.5 w-3.5"
                                                            />
                                                            <span>Ubah</span>
                                                        </Button>

                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            onClick={() =>
                                                                setTogglingTechnician(
                                                                    technician,
                                                                )
                                                            }
                                                            aria-label={
                                                                technician.is_active
                                                                    ? `Nonaktifkan ${technician.name}`
                                                                    : `Aktifkan ${technician.name}`
                                                            }
                                                            className={cn(
                                                                'min-h-[40px] rounded-full bg-white px-3.5 text-[12px] font-medium',
                                                                technician.is_active
                                                                    ? 'border-[#fecaca] text-[#b91c1c] hover:bg-[#fef2f2]'
                                                                    : 'border-[#cce3e6] text-[#176c74] hover:bg-[#eaf6f6]',
                                                            )}
                                                        >
                                                            <Power
                                                                aria-hidden="true"
                                                                className="h-3.5 w-3.5"
                                                            />
                                                            <span>
                                                                {technician.is_active
                                                                    ? 'Nonaktifkan'
                                                                    : 'Aktifkan'}
                                                            </span>
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="space-y-3 md:hidden">
                                {technicians.map((technician) => (
                                    <div
                                        key={technician.id}
                                        className="rounded-[18px] border border-[#e7eff1] bg-[#f8fbfc] p-4"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <UserIdentityCell
                                                    user={technician}
                                                />
                                            </div>
                                            <ActiveStatusBadge
                                                isActive={technician.is_active}
                                            />
                                        </div>

                                        <div className="mt-3 flex flex-wrap items-center gap-2">
                                            <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-2.5 py-1 text-[11.5px] font-medium text-[#176c74]">
                                                {technician.specialty_label ??
                                                    'Umum'}
                                            </span>
                                            <span className="text-[11.5px] text-[#566b72]">
                                                {technician.dashboard_group ??
                                                    'Jaringan & Umum'}
                                            </span>
                                        </div>

                                        <div className="mt-2.5">
                                            <ActiveWorkloadBadge
                                                userId={technician.id}
                                                activeTasksCount={
                                                    technician.active_tasks_count
                                                }
                                            />
                                        </div>

                                        <div className="mt-4 grid grid-cols-2 gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    openEditModal(technician)
                                                }
                                                aria-label={`Ubah ${technician.name}`}
                                                className="min-h-[44px] w-full rounded-full border-[#d6e1e4] bg-white text-[12.5px] font-medium text-[#1b3942]"
                                            >
                                                Ubah
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    setTogglingTechnician(
                                                        technician,
                                                    )
                                                }
                                                aria-label={
                                                    technician.is_active
                                                        ? `Nonaktifkan ${technician.name}`
                                                        : `Aktifkan ${technician.name}`
                                                }
                                                className={cn(
                                                    'min-h-[44px] w-full rounded-full bg-white text-[12.5px] font-medium',
                                                    technician.is_active
                                                        ? 'border-[#fecaca] text-[#b91c1c]'
                                                        : 'border-[#cce3e6] text-[#176c74]',
                                                )}
                                            >
                                                {technician.is_active
                                                    ? 'Nonaktifkan'
                                                    : 'Aktifkan'}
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
                        setEditingTechnician(null);
                    }
                }}
                title={
                    editingTechnician
                        ? 'Ubah Data Teknisi'
                        : 'Tambah Teknisi Baru'
                }
                description="Email dinormalisasi ke huruf kecil dan spesialisasi menentukan kelompok penugasan."
                maxWidthClass="sm:max-w-xl"
            >
                <form onSubmit={handleFormSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="tech-name"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Nama Lengkap
                            </Label>
                            <Input
                                id="tech-name"
                                name="name"
                                type="text"
                                required
                                maxLength={255}
                                autoComplete="name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Contoh: Raka Pratama"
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
                                htmlFor="tech-email"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Email Kampus
                            </Label>
                            <Input
                                id="tech-email"
                                name="email"
                                type="email"
                                required
                                maxLength={255}
                                autoComplete="email"
                                value={form.data.email}
                                onChange={(event) =>
                                    form.setData('email', event.target.value)
                                }
                                placeholder="teknisi@kampus.ac.id"
                                aria-invalid={Boolean(form.errors.email)}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.email}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="tech-identity"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                NIP / ID Teknisi (Opsional)
                            </Label>
                            <Input
                                id="tech-identity"
                                name="identity_number"
                                type="text"
                                maxLength={64}
                                value={form.data.identity_number}
                                onChange={(event) =>
                                    form.setData(
                                        'identity_number',
                                        event.target.value,
                                    )
                                }
                                placeholder="Contoh: TEK-001"
                                aria-invalid={Boolean(
                                    form.errors.identity_number,
                                )}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.identity_number}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="tech-phone"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                No. HP / WhatsApp (Opsional)
                            </Label>
                            <Input
                                id="tech-phone"
                                name="phone"
                                type="tel"
                                maxLength={32}
                                autoComplete="tel"
                                value={form.data.phone}
                                onChange={(event) =>
                                    form.setData('phone', event.target.value)
                                }
                                placeholder="081234567890"
                                aria-invalid={Boolean(form.errors.phone)}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.phone}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>
                    </div>

                    <div className="grid gap-1.5">
                        <Label
                            htmlFor="tech-specialty"
                            className="text-[13px] font-medium text-[#1a2c33]"
                        >
                            Spesialisasi Teknisi
                        </Label>
                        <select
                            id="tech-specialty"
                            name="specialty"
                            required
                            value={form.data.specialty}
                            onChange={(event) =>
                                form.setData(
                                    'specialty',
                                    event.target.value as TechnicianSpecialty,
                                )
                            }
                            aria-invalid={Boolean(form.errors.specialty)}
                            className={MASTER_SELECT_CLASS}
                        >
                            {specialties.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label} ({item.dashboard_group})
                                </option>
                            ))}
                        </select>
                        <InputError
                            message={form.errors.specialty}
                            className={MASTER_ERROR_CLASS}
                        />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="tech-password"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                {editingTechnician
                                    ? 'Kata Sandi Baru (Opsional)'
                                    : 'Kata Sandi'}
                            </Label>
                            <PasswordInput
                                id="tech-password"
                                name="password"
                                required={!editingTechnician}
                                autoComplete="new-password"
                                passwordrules={passwordRules}
                                value={form.data.password}
                                onChange={(event) =>
                                    form.setData('password', event.target.value)
                                }
                                placeholder={
                                    editingTechnician
                                        ? 'Kosongkan jika tidak diubah'
                                        : passwordGuide.placeholder
                                }
                                aria-invalid={Boolean(form.errors.password)}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.password}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="tech-password-confirmation"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Konfirmasi Kata Sandi
                            </Label>
                            <PasswordInput
                                id="tech-password-confirmation"
                                name="password_confirmation"
                                required={
                                    !editingTechnician ||
                                    form.data.password !== ''
                                }
                                autoComplete="new-password"
                                passwordrules={passwordRules}
                                value={form.data.password_confirmation}
                                onChange={(event) =>
                                    form.setData(
                                        'password_confirmation',
                                        event.target.value,
                                    )
                                }
                                placeholder="Ulangi kata sandi"
                                aria-invalid={Boolean(
                                    form.errors.password_confirmation,
                                )}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.password_confirmation}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>
                    </div>

                    <p className="text-[11.5px] leading-relaxed text-[#566b72]">
                        {editingTechnician
                            ? `Biarkan kata sandi kosong jika tetap menggunakan kata sandi lama. ${passwordGuide.hint}`
                            : passwordGuide.hint}
                    </p>

                    <div className="space-y-2">
                        <div className="flex items-start gap-3 rounded-[14px] bg-[#f4f8f9] p-3.5">
                            <Checkbox
                                id="tech-active"
                                checked={form.data.is_active}
                                onCheckedChange={(checked) =>
                                    form.setData('is_active', checked === true)
                                }
                                className="mt-0.5 border-[#9fb1b7] data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                            />
                            <Label
                                htmlFor="tech-active"
                                className="cursor-pointer text-[13px] leading-snug font-normal text-[#1a2c33]"
                            >
                                Akun teknisi berstatus aktif dan siap menerima
                                penugasan laporan perbaikan.
                            </Label>
                        </div>

                        <ActiveTaskBlockerError
                            message={form.errors.is_active}
                        />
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
                                    : editingTechnician
                                      ? 'Simpan Perubahan'
                                      : 'Simpan Teknisi'}
                            </span>
                        </Button>
                    </div>
                </form>
            </ModalDialog>

            <UserStatusToggleModal
                targetUser={togglingTechnician}
                endpointBase="/admin/technicians"
                onClose={() => setTogglingTechnician(null)}
            />
        </RuangRawatShell>
    );
}
