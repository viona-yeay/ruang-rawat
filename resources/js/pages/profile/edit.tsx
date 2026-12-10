import { Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    BadgeCheck,
    Camera,
    KeyRound,
    Save,
    ShieldCheck,
    Trash2,
    UserRound,
} from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { describePasswordRules } from '@/lib/password-rules';
import type { SharedPageProps } from '@/types/ruangrawat';

type Props = {
    passwordRules: string;
};

const INPUT_CLASS =
    'h-11 rounded-[12px] border-[#d6e1e4] bg-[#f8fbfc] px-3.5 text-[13.5px] text-[#17252c] placeholder:text-[#6e838b] focus-visible:border-[#17878f] focus-visible:bg-white focus-visible:ring-[#17878f]/20';
const ERROR_CLASS = 'text-[12.5px] font-medium text-[#b91c1c]';

function getInitials(name: string | undefined): string {
    if (!name) {
        return 'RR';
    }

    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) {
        return 'RR';
    }

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ProfileEdit({ passwordRules }: Props) {
    const page = usePage<SharedPageProps>();
    const user = page.props.auth.user;
    const unreadNotificationsCount = page.props.unreadNotificationsCount ?? 0;

    const fileInputRef = useRef<HTMLInputElement>(null);
    const currentPasswordInputRef = useRef<HTMLInputElement>(null);
    const newPasswordInputRef = useRef<HTMLInputElement>(null);

    const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(
        null,
    );
    const [selectedFileName, setSelectedFileName] = useState<string | null>(
        null,
    );
    const [deletingAvatar, setDeletingAvatar] = useState(false);

    const profileForm = useForm<{
        name: string;
        identity_number: string;
        phone: string;
        avatar: File | null;
    }>({
        name: user?.name ?? '',
        identity_number: user?.identity_number ?? '',
        phone: user?.phone ?? '',
        avatar: null,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        return () => {
            if (avatarPreviewUrl) {
                URL.revokeObjectURL(avatarPreviewUrl);
            }
        };
    }, [avatarPreviewUrl]);

    function resetAvatarSelection() {
        if (avatarPreviewUrl) {
            URL.revokeObjectURL(avatarPreviewUrl);
        }

        setAvatarPreviewUrl(null);
        setSelectedFileName(null);
        profileForm.setData('avatar', null);

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }

    function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0] ?? null;

        if (!file) {
            resetAvatarSelection();

            return;
        }

        if (avatarPreviewUrl) {
            URL.revokeObjectURL(avatarPreviewUrl);
        }

        setAvatarPreviewUrl(URL.createObjectURL(file));
        setSelectedFileName(file.name);
        profileForm.setData('avatar', file);
        profileForm.clearErrors('avatar');
    }

    function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        // PHP leaves $_FILES empty on raw HTTP PATCH, so submit FormData via POST with _method=patch.
        profileForm.transform((data) => {
            const payload: Record<string, string | File> = {
                _method: 'patch',
                name: data.name,
                identity_number: data.identity_number,
                phone: data.phone,
            };

            if (data.avatar instanceof File) {
                payload.avatar = data.avatar;
            }

            return payload;
        });

        profileForm.post('/profile', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                resetAvatarSelection();
            },
        });
    }

    function handleDeleteAvatar() {
        if (!user?.avatar_url || deletingAvatar) {
            return;
        }

        router.delete('/profile/avatar', {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setDeletingAvatar(true),
            onFinish: () => setDeletingAvatar(false),
            onSuccess: () => {
                resetAvatarSelection();
            },
        });
    }

    function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        passwordForm.put('/profile/password', {
            preserveScroll: true,
            onSuccess: () => {
                passwordForm.reset();
            },
            onError: (errors) => {
                if (errors.password) {
                    newPasswordInputRef.current?.focus();
                } else if (errors.current_password) {
                    currentPasswordInputRef.current?.focus();
                }
            },
        });
    }

    const displayedAvatarUrl = avatarPreviewUrl ?? user?.avatar_url ?? null;
    const passwordGuide = describePasswordRules(passwordRules);

    return (
        <RuangRawatShell title="Profil Akun">
            <section
                data-ui="hero-header"
                className="flex flex-col justify-between gap-4 md:flex-row md:items-end"
            >
                <div>
                    <Link
                        href="/dashboard"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/[0.22] bg-white/[0.14] px-3.5 py-1.5 text-[12px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.22] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                    >
                        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Kembali ke Ringkasan</span>
                    </Link>

                    <h1 className="mt-3 text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                        Profil Akun
                    </h1>
                    <p className="mt-1.5 text-[13px] font-normal text-white/90">
                        Kelola identitas kampus, foto profil, dan kata sandi
                        akun RuangRawat Anda.
                    </p>
                </div>
            </section>

            <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
                <BentoCard
                    title="Informasi Profil"
                    subtitle="Perbarui nama tampilan, identitas kampus, kontak, dan foto akun"
                    icon={<UserRound aria-hidden="true" className="h-4 w-4" />}
                >
                    <form onSubmit={handleProfileSubmit} className="space-y-5">
                        <div className="flex flex-col gap-4 rounded-[18px] bg-[#f4f8f9] p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 items-center gap-4">
                                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#dce6ea] text-[22px] font-semibold text-[#1b3942] shadow-sm">
                                    {displayedAvatarUrl ? (
                                        <img
                                            src={displayedAvatarUrl}
                                            alt={`Foto profil ${user?.name ?? 'Pengguna'}`}
                                            width={80}
                                            height={80}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <span>{getInitials(user?.name)}</span>
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <p className="truncate text-[15px] font-medium text-[#17252c]">
                                        {user?.name ?? 'Pengguna RuangRawat'}
                                    </p>
                                    <p className="truncate text-[12.5px] text-[#566b72]">
                                        {user?.email ?? ''}
                                    </p>

                                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf6f6] px-2.5 py-0.5 text-[11px] font-medium text-[#176c74]">
                                            <BadgeCheck
                                                aria-hidden="true"
                                                className="h-3 w-3"
                                            />
                                            <span>
                                                {user?.role_label ?? 'Pelapor'}
                                            </span>
                                        </span>

                                        {user?.specialty_label ? (
                                            <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#475d64] shadow-2xs">
                                                Bidang: {user.specialty_label}
                                            </span>
                                        ) : null}
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <input
                                    ref={fileInputRef}
                                    id="avatar"
                                    name="avatar"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleAvatarChange}
                                    className="peer sr-only"
                                />
                                <label
                                    htmlFor="avatar"
                                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#cfe0e4] bg-white px-4 py-2 text-[12.5px] font-medium text-[#183842] shadow-2xs transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#17878f] peer-focus-visible:ring-offset-2 hover:bg-[#eaf6f6]"
                                >
                                    <Camera
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5 text-[#176c74]"
                                    />
                                    <span>Pilih Foto</span>
                                </label>

                                {selectedFileName ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={resetAvatarSelection}
                                        className="min-h-[40px] rounded-full border-[#d6e1e4] bg-white px-3.5 text-[12.5px] text-[#475d64] hover:bg-[#f1f5f6]"
                                    >
                                        Batalkan
                                    </Button>
                                ) : null}

                                {user?.avatar_url ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={deletingAvatar}
                                        onClick={handleDeleteAvatar}
                                        data-test="delete-avatar-button"
                                        className="min-h-[40px] rounded-full border-[#fecaca] bg-white px-3.5 text-[12.5px] text-[#b91c1c] hover:bg-[#fef2f2] hover:text-[#991b1b]"
                                    >
                                        {deletingAvatar ? (
                                            <Spinner aria-hidden="true" />
                                        ) : (
                                            <Trash2
                                                aria-hidden="true"
                                                className="h-3.5 w-3.5"
                                            />
                                        )}
                                        <span>
                                            {deletingAvatar
                                                ? 'Menghapus...'
                                                : 'Hapus Foto'}
                                        </span>
                                    </Button>
                                ) : null}
                            </div>
                        </div>

                        <div className="space-y-1">
                            {selectedFileName ? (
                                <p className="text-[12px] font-medium text-[#176c74]">
                                    Berkas terpilih: {selectedFileName} (tekan
                                    Simpan Perubahan untuk mengunggah)
                                </p>
                            ) : (
                                <p className="text-[12px] text-[#566b72]">
                                    Format foto yang didukung: JPG, JPEG, PNG,
                                    atau WEBP dengan ukuran maksimal 5 MB.
                                </p>
                            )}
                            <InputError
                                message={profileForm.errors.avatar}
                                className={ERROR_CLASS}
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-1.5 sm:col-span-2">
                                <Label
                                    htmlFor="name"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    Nama Lengkap
                                </Label>
                                <Input
                                    id="name"
                                    name="name"
                                    type="text"
                                    required
                                    autoComplete="name"
                                    value={profileForm.data.name}
                                    onChange={(event) =>
                                        profileForm.setData(
                                            'name',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Nama lengkap Anda"
                                    aria-invalid={Boolean(
                                        profileForm.errors.name,
                                    )}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={profileForm.errors.name}
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <div className="grid gap-1.5 sm:col-span-2">
                                <Label
                                    htmlFor="email"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    Email Kampus
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={user?.email ?? ''}
                                    readOnly
                                    disabled
                                    aria-describedby="email-readonly-note"
                                    className="h-11 rounded-[12px] border-[#e2eaec] bg-[#eef3f5] px-3.5 text-[13.5px] text-[#475d64]"
                                />
                                <p
                                    id="email-readonly-note"
                                    className="text-[11.5px] text-[#566b72]"
                                >
                                    Email kampus bersifat tetap sebagai
                                    identitas masuk akun.
                                </p>
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="identity_number"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    NIM / NIP (Opsional)
                                </Label>
                                <Input
                                    id="identity_number"
                                    name="identity_number"
                                    type="text"
                                    maxLength={64}
                                    value={profileForm.data.identity_number}
                                    onChange={(event) =>
                                        profileForm.setData(
                                            'identity_number',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Contoh: 2401001"
                                    aria-invalid={Boolean(
                                        profileForm.errors.identity_number,
                                    )}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={profileForm.errors.identity_number}
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="phone"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    No. HP / WhatsApp (Opsional)
                                </Label>
                                <Input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    maxLength={32}
                                    autoComplete="tel"
                                    value={profileForm.data.phone}
                                    onChange={(event) =>
                                        profileForm.setData(
                                            'phone',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="081234567890"
                                    aria-invalid={Boolean(
                                        profileForm.errors.phone,
                                    )}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={profileForm.errors.phone}
                                    className={ERROR_CLASS}
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#edf2f4] pt-4">
                            <Button
                                type="submit"
                                disabled={profileForm.processing}
                                data-test="save-profile-button"
                                className="h-11 rounded-full bg-[#183842] px-6 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.16)] transition-colors hover:bg-[#1f4956] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:ring-offset-2"
                            >
                                {profileForm.processing ? (
                                    <Spinner aria-hidden="true" />
                                ) : (
                                    <Save
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                )}
                                <span>
                                    {profileForm.processing
                                        ? 'Menyimpan...'
                                        : 'Simpan Perubahan'}
                                </span>
                            </Button>
                        </div>
                    </form>
                </BentoCard>

                <div className="flex flex-col gap-4">
                    <BentoCard
                        title="Ubah Kata Sandi"
                        subtitle={passwordGuide.hint}
                        icon={
                            <KeyRound aria-hidden="true" className="h-4 w-4" />
                        }
                    >
                        <form
                            onSubmit={handlePasswordSubmit}
                            className="space-y-4"
                        >
                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="current_password"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    Kata Sandi Saat Ini
                                </Label>
                                <PasswordInput
                                    id="current_password"
                                    ref={currentPasswordInputRef}
                                    name="current_password"
                                    required
                                    autoComplete="current-password"
                                    value={passwordForm.data.current_password}
                                    onChange={(event) =>
                                        passwordForm.setData(
                                            'current_password',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Masukkan kata sandi saat ini"
                                    aria-invalid={Boolean(
                                        passwordForm.errors.current_password,
                                    )}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={
                                        passwordForm.errors.current_password
                                    }
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="password"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    Kata Sandi Baru
                                </Label>
                                <PasswordInput
                                    id="password"
                                    ref={newPasswordInputRef}
                                    name="password"
                                    required
                                    autoComplete="new-password"
                                    passwordrules={passwordRules}
                                    value={passwordForm.data.password}
                                    onChange={(event) =>
                                        passwordForm.setData(
                                            'password',
                                            event.target.value,
                                        )
                                    }
                                    placeholder={passwordGuide.placeholder}
                                    aria-invalid={Boolean(
                                        passwordForm.errors.password,
                                    )}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={passwordForm.errors.password}
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <div className="grid gap-1.5">
                                <Label
                                    htmlFor="password_confirmation"
                                    className="text-[13px] font-medium text-[#1a2c33]"
                                >
                                    Konfirmasi Kata Sandi Baru
                                </Label>
                                <PasswordInput
                                    id="password_confirmation"
                                    name="password_confirmation"
                                    required
                                    autoComplete="new-password"
                                    passwordrules={passwordRules}
                                    value={
                                        passwordForm.data.password_confirmation
                                    }
                                    onChange={(event) =>
                                        passwordForm.setData(
                                            'password_confirmation',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Ulangi kata sandi baru"
                                    aria-invalid={Boolean(
                                        passwordForm.errors
                                            .password_confirmation,
                                    )}
                                    className={INPUT_CLASS}
                                />
                                <InputError
                                    message={
                                        passwordForm.errors
                                            .password_confirmation
                                    }
                                    className={ERROR_CLASS}
                                />
                            </div>

                            <div className="pt-1">
                                <Button
                                    type="submit"
                                    disabled={passwordForm.processing}
                                    data-test="update-password-button"
                                    className="h-11 w-full rounded-full bg-[#176c74] px-5 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(23,108,116,0.18)] transition-colors hover:bg-[#135960] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:ring-offset-2"
                                >
                                    {passwordForm.processing ? (
                                        <Spinner aria-hidden="true" />
                                    ) : (
                                        <KeyRound
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                    )}
                                    <span>
                                        {passwordForm.processing
                                            ? 'Memperbarui...'
                                            : 'Perbarui Kata Sandi'}
                                    </span>
                                </Button>
                            </div>
                        </form>
                    </BentoCard>

                    <BentoCard
                        title="Ringkasan Akun"
                        subtitle="Hak akses dan status keanggotaan kampus"
                        icon={
                            <ShieldCheck
                                aria-hidden="true"
                                className="h-4 w-4"
                            />
                        }
                    >
                        <dl className="space-y-3 text-[13px]">
                            <div className="flex items-center justify-between gap-3 rounded-[14px] bg-[#f6f8f9] px-3.5 py-2.5">
                                <dt className="text-[#566b72]">Peran Sistem</dt>
                                <dd className="font-medium text-[#17252c]">
                                    {user?.role_label ?? 'Pelapor'}
                                </dd>
                            </div>

                            {user?.specialty_label ? (
                                <div className="flex items-center justify-between gap-3 rounded-[14px] bg-[#f6f8f9] px-3.5 py-2.5">
                                    <dt className="text-[#566b72]">
                                        Bidang Teknisi
                                    </dt>
                                    <dd className="font-medium text-[#17252c]">
                                        {user.specialty_label}
                                    </dd>
                                </div>
                            ) : null}

                            <div className="flex items-center justify-between gap-3 rounded-[14px] bg-[#f6f8f9] px-3.5 py-2.5">
                                <dt className="text-[#566b72]">Status Akun</dt>
                                <dd>
                                    <span className="inline-flex items-center rounded-full bg-[#eaf6f6] px-2.5 py-0.5 text-[11.5px] font-medium text-[#176c74]">
                                        {user?.is_active ? 'Aktif' : 'Nonaktif'}
                                    </span>
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-3 rounded-[14px] bg-[#f6f8f9] px-3.5 py-2.5">
                                <dt className="text-[#566b72]">
                                    Notifikasi Belum Dibaca
                                </dt>
                                <dd className="font-medium text-[#17252c] tabular-nums">
                                    {unreadNotificationsCount}
                                </dd>
                            </div>
                        </dl>
                    </BentoCard>
                </div>
            </section>
        </RuangRawatShell>
    );
}
