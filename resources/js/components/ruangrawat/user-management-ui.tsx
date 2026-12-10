import { Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpRight,
    ClipboardList,
    Power,
} from 'lucide-react';
import { useState } from 'react';
import { ModalDialog } from '@/components/ruangrawat/modal-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import type { ManagedUserItem, UserRole } from '@/types/ruangrawat';

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) {
        return 'RR';
    }

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const ROLE_STYLES: Record<UserRole, string> = {
    admin: 'bg-[#e8eff7] text-[#1d4e89]',
    teknisi: 'bg-[#eaf6f6] text-[#176c74]',
    pelapor: 'bg-[#f1f5f9] text-[#334155]',
};

export function RoleBadge({ role, label }: { role: UserRole; label: string }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
                ROLE_STYLES[role],
            )}
        >
            {label}
        </span>
    );
}

export function UserIdentityCell({
    user,
    isSelf = false,
}: {
    user: ManagedUserItem;
    isSelf?: boolean;
}) {
    return (
        <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#d6e1e4] bg-[#eaf6f6] text-[12px] font-semibold text-[#176c74]">
                {user.avatar_url ? (
                    <img
                        src={user.avatar_url}
                        alt={user.name}
                        width={40}
                        height={40}
                        className="h-full w-full object-cover"
                    />
                ) : (
                    getInitials(user.name)
                )}
            </span>

            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-medium break-words text-[#17252c]">
                        {user.name}
                    </p>
                    {isSelf ? (
                        <span className="inline-flex items-center rounded-full bg-[#183842] px-2 py-0.5 text-[10px] font-medium text-white">
                            Akun Anda
                        </span>
                    ) : null}
                </div>
                <p className="mt-0.5 text-[12px] break-all text-[#566b72]">
                    {user.email}
                </p>
                {user.identity_number || user.phone ? (
                    <p className="mt-0.5 text-[11.5px] break-words text-[#64748b] tabular-nums">
                        {[user.identity_number, user.phone]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                ) : null}
            </div>
        </div>
    );
}

export function ActiveWorkloadBadge({
    userId,
    activeTasksCount,
}: {
    userId: number;
    activeTasksCount: number;
}) {
    const href = `/reports?technician_id=${userId}`;
    const hasActiveTasks = activeTasksCount > 0;

    return (
        <Link
            href={href}
            aria-label={`Lihat ${activeTasksCount} tugas aktif teknisi di daftar laporan`}
            className={cn(
                'inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium whitespace-nowrap tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                hasActiveTasks
                    ? 'bg-[#fef2e4] text-[#9a4a12] hover:bg-[#fde6c8]'
                    : 'bg-[#f1f5f9] text-[#475569] hover:bg-[#e2e8f0]',
            )}
        >
            <ClipboardList
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0"
            />
            <span>{activeTasksCount} tugas aktif</span>
            <ArrowUpRight aria-hidden="true" className="h-3 w-3 shrink-0" />
        </Link>
    );
}

export function ActiveTaskBlockerError({ message }: { message?: string }) {
    if (!message) {
        return null;
    }

    const match = message.match(/(\/reports\?technician_id=\d+)/);
    const reportsUrl = match?.[1] ?? null;
    const cleanText = reportsUrl
        ? message
              .replace(reportsUrl, '')
              .replace(/\s+di\s*$/u, '')
              .trim()
        : message;

    return (
        <div
            role="alert"
            className="rounded-[14px] border border-[#fecaca] bg-[#fef2f2] p-3.5 text-[12.5px] leading-relaxed text-[#991b1b]"
        >
            <div className="flex items-start gap-2.5">
                <AlertTriangle
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]"
                />
                <div className="min-w-0 space-y-2">
                    <p className="font-medium break-words">{cleanText}</p>
                    {reportsUrl ? (
                        <Link
                            href={reportsUrl}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#991b1b] px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#7f1d1d] focus-visible:ring-2 focus-visible:ring-[#dc2626] focus-visible:outline-none"
                        >
                            <span>Alihkan Tugas di Daftar Laporan</span>
                            <ArrowUpRight
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                            />
                        </Link>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

export function UserStatusToggleModal({
    targetUser,
    endpointBase,
    onClose,
}: {
    targetUser: ManagedUserItem | null;
    endpointBase: '/admin/technicians' | '/admin/users';
    onClose: () => void;
}) {
    const [processing, setProcessing] = useState(false);
    const [blockerError, setBlockerError] = useState<string | null>(null);

    const nextIsActive = targetUser ? !targetUser.is_active : true;
    const isDeactivating = targetUser !== null && !nextIsActive;

    function handleOpenChange(open: boolean) {
        if (!open && !processing) {
            setBlockerError(null);
            onClose();
        }
    }

    function handleConfirm() {
        if (!targetUser || processing) {
            return;
        }

        setBlockerError(null);

        router.patch(
            `${endpointBase}/${targetUser.id}`,
            { is_active: nextIsActive },
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onSuccess: () => {
                    setBlockerError(null);
                    onClose();
                },
                onError: (errors) => {
                    const msg =
                        errors.is_active ??
                        errors.role ??
                        Object.values(errors)[0] ??
                        'Status akun gagal diperbarui.';
                    setBlockerError(msg);
                },
                onFinish: () => setProcessing(false),
            },
        );
    }

    return (
        <ModalDialog
            open={targetUser !== null}
            onOpenChange={handleOpenChange}
            title={
                isDeactivating
                    ? 'Nonaktifkan Akun Pengguna'
                    : 'Aktifkan Akun Pengguna'
            }
            description={
                targetUser
                    ? `${targetUser.name} (${targetUser.email})`
                    : undefined
            }
            maxWidthClass="sm:max-w-md"
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={processing}
                        onClick={() => handleOpenChange(false)}
                        className="h-11 rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64] hover:bg-[#f1f5f6]"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        disabled={processing}
                        onClick={handleConfirm}
                        className={cn(
                            'h-11 rounded-full px-5 text-[13px] font-medium text-white',
                            isDeactivating
                                ? 'bg-[#b91c1c] hover:bg-[#991b1b]'
                                : 'bg-[#176c74] hover:bg-[#135a61]',
                        )}
                    >
                        {processing ? (
                            <Spinner aria-hidden="true" />
                        ) : (
                            <Power aria-hidden="true" className="h-4 w-4" />
                        )}
                        <span>
                            {processing
                                ? 'Memproses...'
                                : isDeactivating
                                  ? 'Nonaktifkan Akun'
                                  : 'Aktifkan Akun'}
                        </span>
                    </Button>
                </>
            }
        >
            {targetUser ? (
                <div className="space-y-3 text-[13.5px] leading-relaxed text-[#475d64]">
                    {isDeactivating ? (
                        <p>
                            Akun{' '}
                            <strong className="font-medium text-[#17252c]">
                                {targetUser.name}
                            </strong>{' '}
                            tidak akan bisa masuk ke RuangRawat selama statusnya
                            nonaktif.
                        </p>
                    ) : (
                        <p>
                            Akun{' '}
                            <strong className="font-medium text-[#17252c]">
                                {targetUser.name}
                            </strong>{' '}
                            akan diaktifkan kembali dan dapat masuk seperti
                            semula.
                        </p>
                    )}

                    {isDeactivating &&
                    targetUser.role === 'teknisi' &&
                    targetUser.active_tasks_count > 0 &&
                    !blockerError ? (
                        <div className="space-y-2 rounded-[14px] border border-[#fde68a] bg-[#fffbeb] p-3 text-[12.5px] text-[#92400e]">
                            <p>
                                Teknisi ini tercatat masih memegang{' '}
                                <strong>
                                    {targetUser.active_tasks_count} tugas aktif
                                </strong>
                                . Alihkan tugas tersebut terlebih dahulu sebelum
                                menonaktifkan akun.
                            </p>
                            <Link
                                href={`/reports?technician_id=${targetUser.id}`}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#92400e] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#78350f]"
                            >
                                <span>Lihat Tugas Teknisi</span>
                                <ArrowUpRight
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5"
                                />
                            </Link>
                        </div>
                    ) : null}

                    {blockerError ? (
                        <ActiveTaskBlockerError message={blockerError} />
                    ) : null}
                </div>
            ) : null}
        </ModalDialog>
    );
}
