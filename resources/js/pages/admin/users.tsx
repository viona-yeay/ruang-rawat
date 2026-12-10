import { Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    Info,
    Pencil,
    Power,
    Save,
    ShieldAlert,
    Users,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import {
    ActiveStatusBadge,
    AdminMasterHero,
    MASTER_ERROR_CLASS,
    MASTER_INPUT_CLASS,
    MASTER_SELECT_CLASS,
    MasterDataFilterToolbar,
} from '@/components/ruangrawat/master-data-ui';
import { ModalDialog } from '@/components/ruangrawat/modal-dialog';
import {
    ActiveTaskBlockerError,
    ActiveWorkloadBadge,
    RoleBadge,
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
    SharedPageProps,
    TechnicianSpecialty,
    TechnicianSpecialtyOption,
    UserRole,
    UserRoleFilter,
    UserRoleOption,
} from '@/types/ruangrawat';

type Props = {
    users: ManagedUserItem[];
    roles: UserRoleOption[];
    specialties: TechnicianSpecialtyOption[];
    filters: {
        q: string;
        role: UserRoleFilter;
        status: MasterDataStatusFilter;
    };
    summary: MasterDataSummary;
    roleSummary: {
        pelapor: number;
        admin: number;
        teknisi: number;
    };
    passwordRules: string;
};

type UserFormData = {
    name: string;
    email: string;
    identity_number: string;
    phone: string;
    role: UserRole;
    specialty: '' | TechnicianSpecialty;
    password: string;
    password_confirmation: string;
    is_active: boolean;
};

export default function AdminUsersPage({
    users,
    roles,
    specialties,
    filters,
    summary,
    roleSummary,
    passwordRules,
}: Props) {
    const authUserId = usePage<SharedPageProps>().props.auth.user?.id ?? null;

    const {
        searchInput,
        statusFilter,
        roleFilter,
        handleSearchChange,
        handleSearchSubmit,
        handleStatusChange,
        handleRoleFilterChange,
        handleResetFilters,
    } = useMasterDataFilters({
        endpoint: '/admin/users',
        initialSearch: filters.q,
        initialStatus: filters.status,
        initialRole: filters.role,
    });

    const passwordGuide = describePasswordRules(passwordRules);
    const defaultSpecialty = specialties[0]?.value ?? 'umum';

    const [formOpen, setFormOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<ManagedUserItem | null>(
        null,
    );
    const [togglingUser, setTogglingUser] = useState<ManagedUserItem | null>(
        null,
    );

    const isEditingSelf =
        editingUser !== null &&
        authUserId !== null &&
        editingUser.id === authUserId;

    const form = useForm<UserFormData>({
        name: '',
        email: '',
        identity_number: '',
        phone: '',
        role: 'pelapor',
        specialty: '',
        password: '',
        password_confirmation: '',
        is_active: true,
    });

    function openCreateModal() {
        const initialRole: UserRole =
            roleFilter !== 'all' ? roleFilter : 'pelapor';

        setEditingUser(null);
        form.clearErrors();
        form.setData({
            name: '',
            email: '',
            identity_number: '',
            phone: '',
            role: initialRole,
            specialty: initialRole === 'teknisi' ? defaultSpecialty : '',
            password: '',
            password_confirmation: '',
            is_active: true,
        });
        setFormOpen(true);
    }

    function openEditModal(user: ManagedUserItem) {
        setEditingUser(user);
        form.clearErrors();
        form.setData({
            name: user.name,
            email: user.email,
            identity_number: user.identity_number ?? '',
            phone: user.phone ?? '',
            role: user.role,
            specialty:
                user.role === 'teknisi'
                    ? (user.specialty ?? defaultSpecialty)
                    : '',
            password: '',
            password_confirmation: '',
            is_active: user.is_active,
        });
        setFormOpen(true);
    }

    function handleModalRoleChange(nextRole: UserRole) {
        form.setData((prev) => ({
            ...prev,
            role: nextRole,
            specialty:
                nextRole === 'teknisi'
                    ? prev.specialty !== ''
                        ? prev.specialty
                        : defaultSpecialty
                    : '',
        }));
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
                role: data.role,
                specialty:
                    data.role === 'teknisi' && data.specialty !== ''
                        ? data.specialty
                        : null,
                is_active: data.is_active,
            };

            if (!editingUser || data.password !== '') {
                payload.password = data.password;
                payload.password_confirmation = data.password_confirmation;
            }

            return payload;
        });

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                setEditingUser(null);
            },
        };

        if (editingUser) {
            form.patch(`/admin/users/${editingUser.id}`, options);
        } else {
            form.post('/admin/users', options);
        }
    }

    const hasActiveFilters =
        searchInput.trim() !== '' ||
        roleFilter !== 'all' ||
        statusFilter !== 'all';

    return (
        <RuangRawatShell
            title="Master Data Pengguna"
            headerSearchPlaceholder="Cari nama, email, NIM/NIP, atau telepon..."
            onSearch={handleSearchChange}
        >
            <AdminMasterHero
                activeTab="users"
                title="Kelola Pengguna"
                subtitle="Buat akun Admin, Pelapor, maupun Teknisi serta atur peran dan status aktif pengguna kampus."
                ctaLabel="Tambah Pengguna"
                onCreate={openCreateModal}
                summary={summary}
                itemUnit="pengguna"
            />

            <section className="mt-5">
                <BentoCard
                    title="Daftar Akun Pengguna"
                    subtitle={`Menampilkan ${users.length} dari ${summary.total} akun (${roleSummary.pelapor} pelapor, ${roleSummary.teknisi} teknisi, ${roleSummary.admin} admin)`}
                    icon={<Users aria-hidden="true" className="h-4 w-4" />}
                >
                    <MasterDataFilterToolbar
                        searchId="users-search"
                        searchValue={searchInput}
                        searchPlaceholder="Cari nama, email, NIM/NIP, atau no. HP..."
                        onSearchChange={handleSearchChange}
                        onSearchSubmit={handleSearchSubmit}
                        statusId="users-status-filter"
                        statusValue={statusFilter}
                        onStatusChange={handleStatusChange}
                        extraFilters={
                            <div className="sm:w-44">
                                <label
                                    htmlFor="users-role-filter"
                                    className="sr-only"
                                >
                                    Filter peran pengguna
                                </label>
                                <select
                                    id="users-role-filter"
                                    value={roleFilter}
                                    onChange={(event) =>
                                        handleRoleFilterChange(
                                            event.target
                                                .value as UserRoleFilter,
                                        )
                                    }
                                    className={cn(
                                        MASTER_SELECT_CLASS,
                                        'bg-white',
                                    )}
                                >
                                    <option value="all">Semua Peran</option>
                                    {roles.map((item) => (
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

                    {users.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <Users
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada pengguna yang sesuai filter'
                                    : 'Belum ada pengguna terdaftar'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                {hasActiveFilters
                                    ? 'Ubah kata kunci pencarian, pilihan peran, atau status aktif.'
                                    : 'Tambahkan akun pengguna baru untuk memberi akses Admin, Teknisi, atau Pelapor.'}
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
                                        Tambah Pengguna Pertama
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
                                                Pengguna
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Peran
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Spesialisasi / Beban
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
                                        {users.map((user) => {
                                            const isSelf =
                                                authUserId !== null &&
                                                user.id === authUserId;

                                            return (
                                                <tr
                                                    key={user.id}
                                                    className="transition-colors hover:bg-[#f8fbfc]"
                                                >
                                                    <td className="max-w-sm py-3.5 pr-4 pl-2 align-top">
                                                        <UserIdentityCell
                                                            user={user}
                                                            isSelf={isSelf}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3.5 align-top">
                                                        <RoleBadge
                                                            role={user.role}
                                                            label={
                                                                user.role_label
                                                            }
                                                        />
                                                    </td>
                                                    <td className="px-4 py-3.5 align-top">
                                                        {user.role ===
                                                        'teknisi' ? (
                                                            <div className="space-y-1.5">
                                                                <p className="text-[12.5px] font-medium text-[#1a2c33]">
                                                                    {user.specialty_label ??
                                                                        'Umum'}
                                                                </p>
                                                                <ActiveWorkloadBadge
                                                                    userId={
                                                                        user.id
                                                                    }
                                                                    activeTasksCount={
                                                                        user.active_tasks_count
                                                                    }
                                                                />
                                                            </div>
                                                        ) : (
                                                            <span className="text-[12px] text-[#64748b]">
                                                                Bukan teknisi
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3.5 align-top">
                                                        <ActiveStatusBadge
                                                            isActive={
                                                                user.is_active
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
                                                                        user,
                                                                    )
                                                                }
                                                                aria-label={`Ubah ${user.name}`}
                                                                className="min-h-[40px] rounded-full border-[#d6e1e4] bg-white px-3.5 text-[12px] font-medium text-[#1b3942] hover:bg-[#eaf6f6]"
                                                            >
                                                                <Pencil
                                                                    aria-hidden="true"
                                                                    className="h-3.5 w-3.5"
                                                                />
                                                                <span>
                                                                    Ubah
                                                                </span>
                                                            </Button>

                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                disabled={
                                                                    isSelf
                                                                }
                                                                title={
                                                                    isSelf
                                                                        ? 'Anda tidak dapat menonaktifkan akun sendiri.'
                                                                        : undefined
                                                                }
                                                                onClick={() =>
                                                                    setTogglingUser(
                                                                        user,
                                                                    )
                                                                }
                                                                aria-label={
                                                                    isSelf
                                                                        ? `Penonaktifan ${user.name} dinonaktifkan karena akun sendiri`
                                                                        : user.is_active
                                                                          ? `Nonaktifkan ${user.name}`
                                                                          : `Aktifkan ${user.name}`
                                                                }
                                                                className={cn(
                                                                    'min-h-[40px] rounded-full bg-white px-3.5 text-[12px] font-medium disabled:cursor-not-allowed disabled:opacity-50',
                                                                    user.is_active
                                                                        ? 'border-[#fecaca] text-[#b91c1c] hover:bg-[#fef2f2]'
                                                                        : 'border-[#cce3e6] text-[#176c74] hover:bg-[#eaf6f6]',
                                                                )}
                                                            >
                                                                <Power
                                                                    aria-hidden="true"
                                                                    className="h-3.5 w-3.5"
                                                                />
                                                                <span>
                                                                    {user.is_active
                                                                        ? 'Nonaktifkan'
                                                                        : 'Aktifkan'}
                                                                </span>
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="space-y-3 md:hidden">
                                {users.map((user) => {
                                    const isSelf =
                                        authUserId !== null &&
                                        user.id === authUserId;

                                    return (
                                        <div
                                            key={user.id}
                                            className="rounded-[18px] border border-[#e7eff1] bg-[#f8fbfc] p-4"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0 flex-1">
                                                    <UserIdentityCell
                                                        user={user}
                                                        isSelf={isSelf}
                                                    />
                                                </div>
                                                <div className="flex shrink-0 flex-col items-end gap-1.5">
                                                    <RoleBadge
                                                        role={user.role}
                                                        label={user.role_label}
                                                    />
                                                    <ActiveStatusBadge
                                                        isActive={
                                                            user.is_active
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            {user.role === 'teknisi' ? (
                                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                                    <span className="inline-flex items-center rounded-[10px] bg-[#eaf6f6] px-2.5 py-1 text-[11.5px] font-medium text-[#176c74]">
                                                        {user.specialty_label ??
                                                            'Umum'}
                                                    </span>
                                                    <ActiveWorkloadBadge
                                                        userId={user.id}
                                                        activeTasksCount={
                                                            user.active_tasks_count
                                                        }
                                                    />
                                                </div>
                                            ) : null}

                                            <div className="mt-4 grid grid-cols-2 gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() =>
                                                        openEditModal(user)
                                                    }
                                                    aria-label={`Ubah ${user.name}`}
                                                    className="min-h-[44px] w-full rounded-full border-[#d6e1e4] bg-white text-[12.5px] font-medium text-[#1b3942]"
                                                >
                                                    Ubah
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    disabled={isSelf}
                                                    title={
                                                        isSelf
                                                            ? 'Anda tidak dapat menonaktifkan akun sendiri.'
                                                            : undefined
                                                    }
                                                    onClick={() =>
                                                        setTogglingUser(user)
                                                    }
                                                    aria-label={
                                                        isSelf
                                                            ? `Penonaktifan ${user.name} dinonaktifkan karena akun sendiri`
                                                            : user.is_active
                                                              ? `Nonaktifkan ${user.name}`
                                                              : `Aktifkan ${user.name}`
                                                    }
                                                    className={cn(
                                                        'min-h-[44px] w-full rounded-full bg-white text-[12.5px] font-medium disabled:cursor-not-allowed disabled:opacity-50',
                                                        user.is_active
                                                            ? 'border-[#fecaca] text-[#b91c1c]'
                                                            : 'border-[#cce3e6] text-[#176c74]',
                                                    )}
                                                >
                                                    {user.is_active
                                                        ? 'Nonaktifkan'
                                                        : 'Aktifkan'}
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
                        setEditingUser(null);
                    }
                }}
                title={
                    editingUser ? 'Ubah Data Pengguna' : 'Tambah Pengguna Baru'
                }
                description="Email dinormalisasi ke huruf kecil. Spesialisasi hanya berlaku untuk akun dengan peran Teknisi."
                maxWidthClass="sm:max-w-xl"
            >
                <form onSubmit={handleFormSubmit} className="space-y-4">
                    {isEditingSelf ? (
                        <div className="flex items-start gap-2.5 rounded-[14px] border border-[#cce3e6] bg-[#f4fbfb] p-3 text-[12.5px] text-[#176c74]">
                            <Info
                                aria-hidden="true"
                                className="mt-0.5 h-4 w-4 shrink-0"
                            />
                            <span>
                                Anda sedang mengubah akun sendiri. Demi
                                keamanan, perubahan peran maupun penonaktifan
                                akun sendiri dinonaktifkan.
                            </span>
                        </div>
                    ) : null}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="user-name"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Nama Lengkap
                            </Label>
                            <Input
                                id="user-name"
                                name="name"
                                type="text"
                                required
                                maxLength={255}
                                autoComplete="name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Contoh: Siti Rahmawati"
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
                                htmlFor="user-email"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Email Kampus
                            </Label>
                            <Input
                                id="user-email"
                                name="email"
                                type="email"
                                required
                                maxLength={255}
                                autoComplete="email"
                                value={form.data.email}
                                onChange={(event) =>
                                    form.setData('email', event.target.value)
                                }
                                placeholder="nama@kampus.ac.id"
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
                                htmlFor="user-identity"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                NIM / NIP (Opsional)
                            </Label>
                            <Input
                                id="user-identity"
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
                                placeholder="Contoh: 2401001"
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
                                htmlFor="user-phone"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                No. HP / WhatsApp (Opsional)
                            </Label>
                            <Input
                                id="user-phone"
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

                    <div
                        className={cn(
                            'grid gap-4',
                            form.data.role === 'teknisi'
                                ? 'sm:grid-cols-2'
                                : 'grid-cols-1',
                        )}
                    >
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="user-role"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Peran Pengguna
                            </Label>
                            <select
                                id="user-role"
                                name="role"
                                required
                                disabled={isEditingSelf}
                                value={form.data.role}
                                onChange={(event) =>
                                    handleModalRoleChange(
                                        event.target.value as UserRole,
                                    )
                                }
                                aria-invalid={Boolean(form.errors.role)}
                                className={cn(
                                    MASTER_SELECT_CLASS,
                                    isEditingSelf &&
                                        'cursor-not-allowed bg-[#eef3f5] text-[#64748b]',
                                )}
                            >
                                {roles.map((item) => (
                                    <option key={item.value} value={item.value}>
                                        {item.label}
                                    </option>
                                ))}
                            </select>
                            {isEditingSelf ? (
                                <p className="text-[11.5px] text-[#566b72]">
                                    Peran akun yang sedang login tidak dapat
                                    diubah.
                                </p>
                            ) : null}
                        </div>

                        {form.data.role === 'teknisi' ? (
                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="user-specialty"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    Spesialisasi Teknisi
                                </Label>
                                <select
                                    id="user-specialty"
                                    name="specialty"
                                    required
                                    value={form.data.specialty}
                                    onChange={(event) =>
                                        form.setData(
                                            'specialty',
                                            event.target
                                                .value as TechnicianSpecialty,
                                        )
                                    }
                                    aria-invalid={Boolean(
                                        form.errors.specialty,
                                    )}
                                    className={MASTER_SELECT_CLASS}
                                >
                                    {specialties.map((item) => (
                                        <option
                                            key={item.value}
                                            value={item.value}
                                        >
                                            {item.label} ({item.dashboard_group}
                                            )
                                        </option>
                                    ))}
                                </select>
                                <InputError
                                    message={form.errors.specialty}
                                    className={MASTER_ERROR_CLASS}
                                />
                            </div>
                        ) : null}
                    </div>

                    <ActiveTaskBlockerError message={form.errors.role} />

                    {editingUser &&
                    editingUser.role === 'teknisi' &&
                    editingUser.active_tasks_count > 0 &&
                    form.data.role !== 'teknisi' &&
                    !form.errors.role ? (
                        <div className="space-y-2 rounded-[14px] border border-[#fde68a] bg-[#fffbeb] p-3 text-[12.5px] text-[#92400e]">
                            <div className="flex items-start gap-2">
                                <ShieldAlert
                                    aria-hidden="true"
                                    className="mt-0.5 h-4 w-4 shrink-0 text-[#d97706]"
                                />
                                <p>
                                    Teknisi ini memiliki{' '}
                                    <strong>
                                        {editingUser.active_tasks_count} tugas
                                        aktif
                                    </strong>
                                    . Alihkan tugasnya sebelum mengubah peran ke{' '}
                                    {roles.find(
                                        (r) => r.value === form.data.role,
                                    )?.label ?? form.data.role}
                                    .
                                </p>
                            </div>
                            <Link
                                href={`/reports?technician_id=${editingUser.id}`}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#92400e] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#78350f]"
                            >
                                <span>Alihkan Tugas Teknisi</span>
                                <ArrowUpRight
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5"
                                />
                            </Link>
                        </div>
                    ) : null}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="user-password"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                {editingUser
                                    ? 'Kata Sandi Baru (Opsional)'
                                    : 'Kata Sandi'}
                            </Label>
                            <PasswordInput
                                id="user-password"
                                name="password"
                                required={!editingUser}
                                autoComplete="new-password"
                                passwordrules={passwordRules}
                                value={form.data.password}
                                onChange={(event) =>
                                    form.setData('password', event.target.value)
                                }
                                placeholder={
                                    editingUser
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
                                htmlFor="user-password-confirmation"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Konfirmasi Kata Sandi
                            </Label>
                            <PasswordInput
                                id="user-password-confirmation"
                                name="password_confirmation"
                                required={
                                    !editingUser || form.data.password !== ''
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
                        {editingUser
                            ? `Biarkan kata sandi kosong jika tetap menggunakan kata sandi lama. ${passwordGuide.hint}`
                            : passwordGuide.hint}
                    </p>

                    <div className="space-y-2">
                        <div className="flex items-start gap-3 rounded-[14px] bg-[#f4f8f9] p-3.5">
                            <Checkbox
                                id="user-active"
                                disabled={isEditingSelf}
                                checked={form.data.is_active}
                                onCheckedChange={(checked) =>
                                    form.setData('is_active', checked === true)
                                }
                                className="mt-0.5 border-[#9fb1b7] disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                            />
                            <Label
                                htmlFor="user-active"
                                className={cn(
                                    'text-[13px] leading-snug font-normal text-[#1a2c33]',
                                    isEditingSelf
                                        ? 'cursor-not-allowed text-[#566b72]'
                                        : 'cursor-pointer',
                                )}
                            >
                                {isEditingSelf
                                    ? 'Status aktif akun yang sedang Anda gunakan tidak dapat dinonaktifkan.'
                                    : 'Akun berstatus aktif dan diizinkan masuk ke aplikasi RuangRawat.'}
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
                                    : editingUser
                                      ? 'Simpan Perubahan'
                                      : 'Simpan Pengguna'}
                            </span>
                        </Button>
                    </div>
                </form>
            </ModalDialog>

            <UserStatusToggleModal
                targetUser={togglingUser}
                endpointBase="/admin/users"
                onClose={() => setTogglingUser(null)}
            />
        </RuangRawatShell>
    );
}
