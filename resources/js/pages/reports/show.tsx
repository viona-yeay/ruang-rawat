import { Link, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    BellOff,
    BellRing,
    Building2,
    Camera,
    CheckCircle2,
    Clock3,
    Eye,
    FileText,
    Flag,
    History,
    MapPin,
    PauseCircle,
    PlayCircle,
    RotateCcw,
    ShieldCheck,
    SlidersHorizontal,
    Star,
    Upload,
    UserCheck,
    UserPlus,
    UserRound,
    Wrench,
    X,
    XCircle,
} from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useEffect, useId, useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { DamageCategoryIcon } from '@/components/ruangrawat/damage-category-icon';
import { FacilityConditionBadge } from '@/components/ruangrawat/facility-condition-badge';
import { LiveStatusPill } from '@/components/ruangrawat/live-status-pill';
import {
    MASTER_ERROR_CLASS,
    MASTER_SELECT_CLASS,
    MASTER_TEXTAREA_CLASS,
} from '@/components/ruangrawat/master-data-ui';
import { ModalDialog } from '@/components/ruangrawat/modal-dialog';
import { PhotoLightboxModal } from '@/components/ruangrawat/photo-lightbox-modal';
import { PriorityBadge } from '@/components/ruangrawat/priority-badge';
import { StatusBadge } from '@/components/ruangrawat/status-badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { getEcho } from '@/lib/echo';
import { cn } from '@/lib/utils';
import type {
    ReportDetailPageProps,
    ReportPhotoItem,
    SharedPageProps,
} from '@/types/ruangrawat';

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

type PhotoGroupSectionProps = {
    title: string;
    emptyLabel: string;
    items: ReportPhotoItem[];
    onOpenPhoto: (photoId: number) => void;
};

function PhotoGroupSection({
    title,
    emptyLabel,
    items,
    onOpenPhoto,
}: PhotoGroupSectionProps) {
    return (
        <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="text-[13px] font-medium text-[#17252c]">
                    {title}
                </h3>
                <span className="text-[11.5px] text-[#566b72] tabular-nums">
                    {items.length} foto
                </span>
            </div>

            {items.length === 0 ? (
                <p className="rounded-[12px] border border-dashed border-[#dce6e9] bg-[#f8fbfc] px-3.5 py-2.5 text-[12px] text-[#566b72]">
                    {emptyLabel}
                </p>
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {items.map((photo, index) => (
                        <button
                            key={photo.id}
                            type="button"
                            onClick={() => onOpenPhoto(photo.id)}
                            aria-label={`Perbesar ${title}: ${photo.original_name ?? `Foto ${index + 1}`}`}
                            className="group flex flex-col overflow-hidden rounded-[14px] border border-[#dce6e9] bg-[#f8fbfc] text-left transition-colors hover:border-[#17878f] hover:bg-white focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                        >
                            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#e7eff1]">
                                <img
                                    src={photo.url}
                                    alt={
                                        photo.original_name ||
                                        `${title} ${index + 1}`
                                    }
                                    width={400}
                                    height={300}
                                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                />
                            </div>
                            <div className="w-full px-2.5 py-2">
                                <p className="truncate text-[11.5px] font-medium text-[#17252c]">
                                    {photo.original_name ??
                                        `${title} ${index + 1}`}
                                </p>
                                <p className="mt-0.5 truncate text-[10.5px] text-[#566b72]">
                                    {photo.uploader_name}
                                    {photo.created_at_label
                                        ? ` · ${photo.created_at_label}`
                                        : ''}
                                </p>
                            </div>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

type MultiPhotoPickerProps = {
    inputId: string;
    label: string;
    helperText: string;
    files: File[];
    onFilesChange: (files: File[]) => void;
    errorMessage?: string;
    disabled?: boolean;
};

function MultiPhotoPicker({
    inputId,
    label,
    helperText,
    files,
    onFilesChange,
    errorMessage,
    disabled = false,
}: MultiPhotoPickerProps) {
    const [previews, setPreviews] = useState<string[]>([]);

    useEffect(() => {
        const urls = files.map((file) => URL.createObjectURL(file));
        setPreviews(urls);

        return () => {
            for (const url of urls) {
                URL.revokeObjectURL(url);
            }
        };
    }, [files]);

    function handleSelect(event: ChangeEvent<HTMLInputElement>) {
        const selected = Array.from(event.target.files ?? []);

        if (selected.length === 0) {
            return;
        }

        const merged = [...files, ...selected].slice(0, 3);
        onFilesChange(merged);
        event.target.value = '';
    }

    function handleRemove(indexToRemove: number) {
        onFilesChange(files.filter((_, index) => index !== indexToRemove));
    }

    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
                <Label
                    htmlFor={inputId}
                    className="text-[12.5px] font-medium text-[#1a2c33]"
                >
                    {label}
                </Label>
                <span className="text-[11px] text-[#566b72] tabular-nums">
                    {files.length} / 3 foto
                </span>
            </div>

            {previews.length > 0 ? (
                <div className="mb-2.5 grid grid-cols-3 gap-2">
                    {previews.map((url, index) => (
                        <div
                            key={`${files[index]?.name ?? 'photo'}-${index}`}
                            className="relative aspect-[4/3] overflow-hidden rounded-[12px] border border-[#dce6e9] bg-[#f8fbfc]"
                        >
                            <img
                                src={url}
                                alt={files[index]?.name ?? `Foto ${index + 1}`}
                                className="h-full w-full object-cover"
                            />
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => handleRemove(index)}
                                aria-label={`Hapus foto ${index + 1}`}
                                className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#17252c]/80 text-white hover:bg-[#b91c1c]"
                            >
                                <X aria-hidden="true" className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            ) : null}

            {files.length < 3 ? (
                <label
                    htmlFor={inputId}
                    className={cn(
                        'flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-dashed border-[#bfe0e4] bg-[#f4f9fa] px-4 py-3 text-[12.5px] font-medium text-[#176c74] transition-colors hover:border-[#17878f] hover:bg-[#eaf6f6]',
                        disabled && 'pointer-events-none opacity-60',
                    )}
                >
                    <Upload aria-hidden="true" className="h-4 w-4 shrink-0" />
                    <span>Ambil Foto Kamera / Pilih Galeri</span>
                    <input
                        id={inputId}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/*"
                        capture="environment"
                        multiple
                        disabled={disabled}
                        onChange={handleSelect}
                        className="sr-only"
                    />
                </label>
            ) : null}

            <p className="mt-1 text-[11px] text-[#566b72]">{helperText}</p>
            <InputError
                message={errorMessage}
                className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
            />
        </div>
    );
}

export default function ReportShowPage({
    report,
    photos,
    logs,
    latestRevisionNote,
    adminTriage,
    permissions,
}: ReportDetailPageProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const role = auth.user?.role ?? 'pelapor';

    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState(0);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [watchPending, setWatchPending] = useState(false);

    // Admin triage modal states
    const [assignModalOpen, setAssignModalOpen] = useState(false);
    const [priorityModalOpen, setPriorityModalOpen] = useState(false);
    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [dismissFlagModalOpen, setDismissFlagModalOpen] = useState(false);
    const [confirmModalOpen, setConfirmModalOpen] = useState(false);
    const [revisionModalOpen, setRevisionModalOpen] = useState(false);

    // Technician action states
    const [fieldPendingAction, setFieldPendingAction] = useState<
        'start' | 'resume' | null
    >(null);
    const [pauseModalOpen, setPauseModalOpen] = useState(false);
    const [flagInvalidModalOpen, setFlagInvalidModalOpen] = useState(false);
    const [submitCompletionModalOpen, setSubmitCompletionModalOpen] =
        useState(false);

    const cancelNoteId = useId();
    const assignTechId = useId();
    const assignPriorityId = useId();
    const assignNoteId = useId();
    const prioritySelectId = useId();
    const priorityNoteId = useId();
    const rejectReasonId = useId();
    const dismissFlagNoteId = useId();
    const confirmNoteId = useId();
    const revisionNoteId = useId();
    const pauseNoteId = useId();
    const flagNoteId = useId();
    const flagPhotosId = useId();
    const completionNoteId = useId();
    const completionPhotosId = useId();
    const rateCommentId = useId();

    const cancelForm = useForm<{ note: string; status?: string }>({
        note: '',
    });
    const assignForm = useForm<{
        technician_id: string;
        priority: string;
        note: string;
        status?: string;
    }>({
        technician_id: '',
        priority: report.priority,
        note: '',
    });
    const priorityForm = useForm<{
        priority: string;
        note: string;
        status?: string;
    }>({
        priority: report.priority,
        note: '',
    });
    const rejectForm = useForm<{ reason: string; status?: string }>({
        reason: '',
    });
    const dismissFlagForm = useForm<{
        note: string;
        invalid_flag?: string;
    }>({
        note: '',
    });
    const confirmForm = useForm<{ note: string; status?: string }>({
        note: '',
    });
    const revisionForm = useForm<{ note: string; status?: string }>({
        note: '',
    });
    const pauseForm = useForm<{ note: string; status?: string }>({
        note: '',
    });
    const flagInvalidForm = useForm<{
        note: string;
        photos: File[];
        status?: string;
    }>({
        note: '',
        photos: [],
    });
    const completionForm = useForm<{
        resolution_note: string;
        photos: File[];
        status?: string;
    }>({
        resolution_note: '',
        photos: [],
    });
    const rateForm = useForm<{
        rating: number;
        rating_comment: string;
        status?: string;
    }>({
        rating: 5,
        rating_comment: '',
    });

    useEffect(() => {
        const echoInstance = getEcho();

        if (!echoInstance) {
            return;
        }

        const channelName = `report.${report.id}`;

        echoInstance.private(channelName).listen('.report.updated', () => {
            router.reload();
        });

        return () => {
            echoInstance.leave(channelName);
        };
    }, [report.id]);

    const allPhotos = useMemo(
        () => [...photos.before, ...photos.inspection, ...photos.after],
        [photos.before, photos.inspection, photos.after],
    );

    const availableTechnicians = useMemo(() => {
        const list = adminTriage?.technicians ?? [];

        if (permissions.canReassign && report.assigned_technician) {
            return list.filter(
                (tech) => tech.id !== report.assigned_technician?.id,
            );
        }

        return list;
    }, [
        adminTriage?.technicians,
        permissions.canReassign,
        report.assigned_technician,
    ]);

    function openPhotoInLightbox(photoId: number) {
        const index = allPhotos.findIndex((item) => item.id === photoId);
        setLightboxIndex(index >= 0 ? index : 0);
        setLightboxOpen(true);
    }

    function handleCancelSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        cancelForm.transform((data) => ({
            note: data.note,
        }));

        cancelForm.post(`/reports/${report.id}/cancel`, {
            preserveScroll: true,
            onSuccess: () => {
                setCancelModalOpen(false);
                cancelForm.reset();
            },
        });
    }

    function handleWatch() {
        if (watchPending) {
            return;
        }

        setWatchPending(true);
        router.post(
            `/reports/${report.id}/watch`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setWatchPending(false),
            },
        );
    }

    function handleUnwatch() {
        if (watchPending) {
            return;
        }

        setWatchPending(true);
        router.delete(`/reports/${report.id}/watch`, {
            preserveScroll: true,
            onFinish: () => setWatchPending(false),
        });
    }

    function openAssignModal() {
        assignForm.clearErrors();
        assignForm.setData({
            technician_id: availableTechnicians[0]
                ? String(availableTechnicians[0].id)
                : '',
            priority: report.priority,
            note: '',
        });
        setAssignModalOpen(true);
    }

    function openPriorityModal() {
        priorityForm.clearErrors();
        priorityForm.setData({
            priority: report.priority,
            note: '',
        });
        setPriorityModalOpen(true);
    }

    function openRejectModal(prefillReason = '') {
        rejectForm.clearErrors();
        rejectForm.setData({
            reason: prefillReason,
        });
        setRejectModalOpen(true);
    }

    function openDismissFlagModal() {
        dismissFlagForm.clearErrors();
        dismissFlagForm.setData({ note: '' });
        setDismissFlagModalOpen(true);
    }

    function openConfirmModal() {
        confirmForm.clearErrors();
        confirmForm.setData({ note: '' });
        setConfirmModalOpen(true);
    }

    function openRevisionModal() {
        revisionForm.clearErrors();
        revisionForm.setData({ note: '' });
        setRevisionModalOpen(true);
    }

    function openPauseModal() {
        pauseForm.clearErrors();
        pauseForm.setData({ note: '' });
        setPauseModalOpen(true);
    }

    function openFlagInvalidModal() {
        flagInvalidForm.clearErrors();
        flagInvalidForm.setData({ note: '', photos: [] });
        setFlagInvalidModalOpen(true);
    }

    function openCompletionModal() {
        completionForm.clearErrors();
        completionForm.setData({ resolution_note: '', photos: [] });
        setSubmitCompletionModalOpen(true);
    }

    function handleAssignSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        assignForm.transform((data) => ({
            technician_id: data.technician_id ? Number(data.technician_id) : '',
            priority: data.priority || undefined,
            note: data.note,
        }));

        assignForm.post(`/reports/${report.id}/assign`, {
            preserveScroll: true,
            onSuccess: () => {
                setAssignModalOpen(false);
                assignForm.reset();
            },
        });
    }

    function handlePrioritySubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        priorityForm.patch(`/reports/${report.id}/priority`, {
            preserveScroll: true,
            onSuccess: () => {
                setPriorityModalOpen(false);
                priorityForm.reset();
            },
        });
    }

    function handleRejectSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        rejectForm.post(`/reports/${report.id}/reject`, {
            preserveScroll: true,
            onSuccess: () => {
                setRejectModalOpen(false);
                rejectForm.reset();
            },
        });
    }

    function handleDismissFlagSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        dismissFlagForm.post(`/reports/${report.id}/dismiss-invalid-flag`, {
            preserveScroll: true,
            onSuccess: () => {
                setDismissFlagModalOpen(false);
                dismissFlagForm.reset();
            },
        });
    }

    function handleConfirmSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        confirmForm.post(`/reports/${report.id}/confirm`, {
            preserveScroll: true,
            onSuccess: () => {
                setConfirmModalOpen(false);
                confirmForm.reset();
            },
        });
    }

    function handleRevisionSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        revisionForm.post(`/reports/${report.id}/request-revision`, {
            preserveScroll: true,
            onSuccess: () => {
                setRevisionModalOpen(false);
                revisionForm.reset();
            },
        });
    }

    function handleStartWork() {
        if (fieldPendingAction !== null) {
            return;
        }

        setFieldPendingAction('start');
        router.post(
            `/reports/${report.id}/start`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setFieldPendingAction(null),
            },
        );
    }

    function handleResumeWork() {
        if (fieldPendingAction !== null) {
            return;
        }

        setFieldPendingAction('resume');
        router.post(
            `/reports/${report.id}/resume`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setFieldPendingAction(null),
            },
        );
    }

    function handlePauseSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        pauseForm.post(`/reports/${report.id}/pause`, {
            preserveScroll: true,
            onSuccess: () => {
                setPauseModalOpen(false);
                pauseForm.reset();
            },
        });
    }

    function handleFlagInvalidSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        flagInvalidForm.post(`/reports/${report.id}/flag-invalid`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setFlagInvalidModalOpen(false);
                flagInvalidForm.reset();
            },
        });
    }

    function handleCompletionSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        completionForm.post(`/reports/${report.id}/submit-completion`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setSubmitCompletionModalOpen(false);
                completionForm.reset();
            },
        });
    }

    function handleRateSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        rateForm.post(`/reports/${report.id}/rate`, {
            preserveScroll: true,
            onSuccess: () => {
                rateForm.reset();
            },
        });
    }

    const backHref = role === 'teknisi' ? '/technician/tasks' : '/reports';
    const backLabel =
        role === 'teknisi'
            ? 'Kembali ke Tugas Saya'
            : 'Kembali ke Daftar Laporan';

    const facilityLocationLabel = `${report.facility.building_code} · ${report.facility.building_name} · ${report.facility.room_name} (${report.facility.room_floor})`;
    const canViewFacility = report.facility.is_active || role === 'admin';
    const hasAdminActions =
        permissions.canAssign ||
        permissions.canReassign ||
        permissions.canChangePriority ||
        permissions.canReject ||
        permissions.canDismissInvalidFlag ||
        permissions.canConfirm ||
        permissions.canRequestRevision;
    const hasTechnicianActions =
        permissions.canStartWork ||
        permissions.canPauseWork ||
        permissions.canResumeWork ||
        permissions.canFlagInvalid ||
        permissions.canSubmitCompletion;
    const flagPhotoError =
        flagInvalidForm.errors.photos ??
        (Object.entries(flagInvalidForm.errors).find(([key]) =>
            key.startsWith('photos.'),
        )?.[1] as string | undefined);
    const completionPhotoError =
        completionForm.errors.photos ??
        (Object.entries(completionForm.errors).find(([key]) =>
            key.startsWith('photos.'),
        )?.[1] as string | undefined);

    return (
        <RuangRawatShell title={`Detail Laporan ${report.code}`}>
            <section data-ui="hero-header">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <Link
                        href={backHref}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.2] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                    >
                        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                        <span>{backLabel}</span>
                    </Link>

                    <div className="flex flex-wrap items-center gap-2">
                        <LiveStatusPill />
                        {canViewFacility ? (
                            <Link
                                href={`/facilities/${report.facility.id}`}
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.2] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                            >
                                <Building2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                                <span>Lihat Aset Fasilitas</span>
                            </Link>
                        ) : (
                            <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.08] px-4 text-[12.5px] font-medium text-white/85">
                                <Building2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                                <span>Aset Fasilitas (Nonaktif)</span>
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-[11.5px] font-semibold tracking-wide text-[#176c74] tabular-nums shadow-2xs">
                                {report.code}
                            </span>
                            <StatusBadge status={report.status} />
                            <PriorityBadge priority={report.priority} />
                            {report.is_overdue ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[11px] font-medium text-[#b91c1c]">
                                    <Clock3
                                        aria-hidden="true"
                                        className="h-3 w-3"
                                    />
                                    <span>Melewati SLA</span>
                                </span>
                            ) : null}
                            {report.is_invalid_flagged ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[11px] font-medium text-[#92400e]">
                                    <AlertTriangle
                                        aria-hidden="true"
                                        className="h-3 w-3"
                                    />
                                    <span>Ditandai Tidak Valid</span>
                                </span>
                            ) : null}
                        </div>

                        <h1 className="mt-2.5 text-[28px] leading-[1.15] font-light tracking-[-0.02em] text-white sm:text-[36px]">
                            {report.facility.name}
                        </h1>
                        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[13px] font-normal text-white/90">
                            <MapPin
                                aria-hidden="true"
                                className="h-4 w-4 shrink-0 text-white/80"
                            />
                            {canViewFacility ? (
                                <Link
                                    href={`/facilities/${report.facility.id}`}
                                    className="hover:underline focus-visible:underline focus-visible:outline-none"
                                >
                                    {facilityLocationLabel}
                                </Link>
                            ) : (
                                <span>{facilityLocationLabel}</span>
                            )}
                            {!report.facility.is_active ? (
                                <span className="inline-flex items-center rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white">
                                    (Nonaktif)
                                </span>
                            ) : null}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {permissions.canWatch ? (
                            <Button
                                type="button"
                                disabled={watchPending}
                                onClick={handleWatch}
                                className="min-h-[44px] rounded-full bg-white px-5 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] hover:bg-white/95"
                            >
                                {watchPending ? (
                                    <Spinner aria-hidden="true" />
                                ) : (
                                    <BellRing
                                        aria-hidden="true"
                                        className="h-4 w-4 text-[#176c74]"
                                    />
                                )}
                                <span>Ikuti Laporan Ini</span>
                            </Button>
                        ) : null}

                        {permissions.canUnwatch ? (
                            <Button
                                type="button"
                                variant="outline"
                                disabled={watchPending}
                                onClick={handleUnwatch}
                                className="min-h-[44px] rounded-full border-white/30 bg-white/15 px-5 text-[12.5px] font-medium text-white backdrop-blur-md hover:bg-white/25 hover:text-white"
                            >
                                {watchPending ? (
                                    <Spinner aria-hidden="true" />
                                ) : (
                                    <BellOff
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                )}
                                <span>Berhenti Mengikuti</span>
                            </Button>
                        ) : null}

                        {permissions.canCancel ? (
                            <Button
                                type="button"
                                onClick={() => {
                                    cancelForm.clearErrors();
                                    setCancelModalOpen(true);
                                }}
                                className="min-h-[44px] rounded-full bg-[#b91c1c] px-5 text-[12.5px] font-medium text-white shadow-[0_4px_14px_rgba(127,29,29,0.28)] hover:bg-[#991b1b]"
                            >
                                <XCircle
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                                <span>Batalkan Laporan</span>
                            </Button>
                        ) : null}
                    </div>
                </div>
            </section>

            {permissions.isMaskedWatcher ? (
                <div
                    role="status"
                    className="mt-4 flex items-start gap-2.5 rounded-[16px] border border-[#cfe5e8] bg-[#eff8f9] p-4 text-[13px] text-[#174851]"
                >
                    <ShieldCheck
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#176c74]"
                    />
                    <span>
                        Anda memantau laporan ini sebagai pengikut. Untuk
                        melindungi privasi pengguna, identitas pelapor utama dan
                        aktivitasnya pada linimasa disamarkan sebagai{' '}
                        <strong className="font-semibold">
                            Pelapor Terdaftar
                        </strong>
                        .
                    </span>
                </div>
            ) : null}

            {latestRevisionNote ? (
                <div
                    role="alert"
                    className="mt-4 flex items-start gap-2.5 rounded-[16px] border border-[#fdba74] bg-[#fff7ed] p-4 text-[13px] text-[#9a3412]"
                >
                    <RotateCcw
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#ea580c]"
                    />
                    <div>
                        <p className="font-semibold">
                            Permintaan Perbaikan Ulang dari Admin Sarpras
                        </p>
                        <p className="mt-0.5 leading-relaxed">
                            {latestRevisionNote}
                        </p>
                    </div>
                </div>
            ) : null}

            {report.is_invalid_flagged ? (
                <div
                    role="alert"
                    className="mt-4 rounded-[16px] border border-[#fde68a] bg-[#fffbeb] p-4 text-[13px] text-[#92400e]"
                >
                    <div className="flex items-start gap-2.5">
                        <AlertTriangle
                            aria-hidden="true"
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#d97706]"
                        />
                        <div className="min-w-0 flex-1">
                            <p className="font-semibold">
                                Laporan Ditandai Berpotensi Tidak Valid oleh
                                Teknisi
                            </p>
                            {report.invalid_flag_note ? (
                                <p className="mt-0.5 leading-relaxed">
                                    {report.invalid_flag_note}
                                </p>
                            ) : null}

                            {role === 'admin' &&
                            (permissions.canReject ||
                                permissions.canDismissInvalidFlag) ? (
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {permissions.canReject ? (
                                        <Button
                                            type="button"
                                            onClick={() =>
                                                openRejectModal(
                                                    report.invalid_flag_note ??
                                                        '',
                                                )
                                            }
                                            className="min-h-[44px] rounded-full bg-[#b91c1c] px-4 text-[12.5px] font-medium text-white hover:bg-[#991b1b]"
                                        >
                                            <XCircle
                                                aria-hidden="true"
                                                className="h-4 w-4"
                                            />
                                            <span>Tolak Laporan</span>
                                        </Button>
                                    ) : null}

                                    {permissions.canDismissInvalidFlag ? (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={openDismissFlagModal}
                                            className="min-h-[44px] rounded-full border-[#d97706] bg-white px-4 text-[12.5px] font-medium text-[#92400e] hover:bg-[#fef3c7]"
                                        >
                                            <CheckCircle2
                                                aria-hidden="true"
                                                className="h-4 w-4"
                                            />
                                            <span>
                                                Abaikan Temuan & Lanjutkan Kerja
                                            </span>
                                        </Button>
                                    ) : null}
                                </div>
                            ) : null}
                        </div>
                    </div>
                </div>
            ) : null}

            {report.status === 'ditolak' && report.rejection_reason ? (
                <div
                    role="status"
                    className="mt-4 flex items-start gap-2.5 rounded-[16px] border border-[#fecaca] bg-[#fef2f2] p-4 text-[13px] text-[#991b1b]"
                >
                    <XCircle
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]"
                    />
                    <div>
                        <p className="font-semibold">Alasan Penolakan</p>
                        <p className="mt-0.5 leading-relaxed">
                            {report.rejection_reason}
                        </p>
                    </div>
                </div>
            ) : null}

            {role !== 'pelapor' && report.resolution_note ? (
                <div
                    role="status"
                    className="mt-4 flex items-start gap-2.5 rounded-[16px] border border-[#bbf7d0] bg-[#f0fdf4] p-4 text-[13px] text-[#166534]"
                >
                    <CheckCircle2
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#16a34a]"
                    />
                    <div>
                        <p className="font-semibold">Catatan Penyelesaian</p>
                        <p className="mt-0.5 leading-relaxed">
                            {report.resolution_note}
                        </p>
                    </div>
                </div>
            ) : null}

            {role === 'pelapor' &&
            report.status === 'selesai' &&
            photos.after.length > 0 ? (
                <section className="mt-4">
                    <BentoCard
                        title="Bukti Foto Telah Diperbaiki"
                        subtitle="Perbaikan telah diverifikasi dan disetujui oleh Admin Sarpras"
                        icon={
                            <CheckCircle2
                                aria-hidden="true"
                                className="h-4 w-4"
                            />
                        }
                        headerRight={
                            <span className="rounded-full bg-[#e4f6ee] px-2.5 py-0.5 text-[11px] font-medium text-[#1b8a5a] tabular-nums">
                                {photos.after.length} foto bukti
                            </span>
                        }
                    >
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {photos.after.map((photo, index) => (
                                <button
                                    key={photo.id}
                                    type="button"
                                    onClick={() =>
                                        openPhotoInLightbox(photo.id)
                                    }
                                    aria-label={`Perbesar bukti perbaikan ${index + 1}`}
                                    className="group flex flex-col overflow-hidden rounded-[14px] border border-[#bfe0e4] bg-[#f4f9fa] text-left transition-colors hover:border-[#17878f] hover:bg-white focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                >
                                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#e7eff1]">
                                        <img
                                            src={photo.url}
                                            alt={
                                                photo.original_name ||
                                                `Bukti perbaikan ${index + 1}`
                                            }
                                            width={400}
                                            height={300}
                                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                        />
                                    </div>
                                    <div className="w-full px-2.5 py-2">
                                        <p className="truncate text-[11.5px] font-medium text-[#17252c]">
                                            {photo.original_name ??
                                                `Bukti Perbaikan ${index + 1}`}
                                        </p>
                                        {photo.created_at_label ? (
                                            <p className="mt-0.5 truncate text-[10.5px] text-[#566b72]">
                                                {photo.created_at_label}
                                            </p>
                                        ) : null}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </BentoCard>
                </section>
            ) : null}

            {permissions.canRate ? (
                <section className="mt-4">
                    <BentoCard
                        title="Beri Penilaian Kepuasan Perbaikan"
                        subtitle="Bagaimana hasil perbaikan fasilitas ini? Penilaian hanya dapat dikirim satu kali."
                        icon={<Star aria-hidden="true" className="h-4 w-4" />}
                    >
                        <form onSubmit={handleRateSubmit} className="space-y-4">
                            <div>
                                <p className="mb-2 text-[12.5px] font-medium text-[#1a2c33]">
                                    Pilih Bintang Kepuasan (1–5)
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                    {[
                                        { value: 1, label: 'Sangat Kurang' },
                                        { value: 2, label: 'Kurang' },
                                        { value: 3, label: 'Cukup' },
                                        { value: 4, label: 'Baik' },
                                        { value: 5, label: 'Sangat Puas' },
                                    ].map((option) => {
                                        const selected =
                                            rateForm.data.rating >=
                                            option.value;
                                        const exact =
                                            rateForm.data.rating ===
                                            option.value;

                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                aria-pressed={exact}
                                                aria-label={`Pilih ${option.value} bintang (${option.label})`}
                                                onClick={() => {
                                                    rateForm.setData(
                                                        'rating',
                                                        option.value,
                                                    );
                                                    rateForm.clearErrors(
                                                        'rating',
                                                        'status',
                                                    );
                                                }}
                                                className={cn(
                                                    'inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                                    exact
                                                        ? 'border-[#d97706] bg-[#fffbeb] text-[#92400e]'
                                                        : selected
                                                          ? 'border-[#fde68a] bg-[#fefcf2] text-[#92400e]'
                                                          : 'border-[#d6e1e4] bg-white text-[#475d64] hover:bg-[#f8fbfc]',
                                                )}
                                            >
                                                <Star
                                                    aria-hidden="true"
                                                    className={cn(
                                                        'h-4 w-4',
                                                        selected
                                                            ? 'fill-[#f59e0b] text-[#f59e0b]'
                                                            : 'text-[#94a3b8]',
                                                    )}
                                                />
                                                <span className="tabular-nums">
                                                    {option.value} ·{' '}
                                                    {option.label}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <InputError
                                    message={
                                        rateForm.errors.rating ??
                                        rateForm.errors.status
                                    }
                                    className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                                />
                            </div>

                            <div>
                                <Label
                                    htmlFor={rateCommentId}
                                    className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                                >
                                    Ulasan / Masukan Tambahan (Opsional)
                                </Label>
                                <textarea
                                    id={rateCommentId}
                                    rows={3}
                                    maxLength={1000}
                                    value={rateForm.data.rating_comment}
                                    onChange={(event) => {
                                        rateForm.setData(
                                            'rating_comment',
                                            event.target.value,
                                        );
                                        rateForm.clearErrors('rating_comment');
                                    }}
                                    placeholder="Contoh: Teknisi datang tepat waktu dan unit kembali dingin maksimal."
                                    className={MASTER_TEXTAREA_CLASS}
                                />
                                <div className="mt-1 flex items-center justify-between text-[11px] text-[#566b72] tabular-nums">
                                    <span>Maksimal 1.000 karakter</span>
                                    <span>
                                        {rateForm.data.rating_comment.length} /
                                        1000
                                    </span>
                                </div>
                                <InputError
                                    message={rateForm.errors.rating_comment}
                                    className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                                />
                            </div>

                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={rateForm.processing}
                                    className="min-h-[44px] rounded-full bg-[#183842] px-6 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                >
                                    {rateForm.processing ? (
                                        <Spinner aria-hidden="true" />
                                    ) : (
                                        <Star
                                            aria-hidden="true"
                                            className="h-4 w-4 fill-[#fbbf24] text-[#fbbf24]"
                                        />
                                    )}
                                    <span>
                                        {rateForm.processing
                                            ? 'Mengirim Penilaian...'
                                            : 'Kirim Penilaian'}
                                    </span>
                                </Button>
                            </div>
                        </form>
                    </BentoCard>
                </section>
            ) : null}

            <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
                <div className="min-w-0 space-y-4">
                    {permissions.canConfirm ||
                    permissions.canRequestRevision ? (
                        <BentoCard
                            title="Verifikasi Hasil Perbaikan (Before vs After)"
                            subtitle="Bandingkan foto kondisi awal kerusakan dengan bukti hasil perbaikan sebelum menutup laporan"
                            icon={
                                <CheckCircle2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            }
                            headerRight={<StatusBadge status={report.status} />}
                        >
                            {report.resolution_note ? (
                                <div className="mb-4 rounded-[14px] border border-[#bbf7d0] bg-[#f0fdf4] p-3.5 text-[13px] text-[#166534]">
                                    <p className="font-semibold">
                                        Catatan Perbaikan dari Teknisi
                                    </p>
                                    <p className="mt-1 leading-relaxed whitespace-pre-line">
                                        {report.resolution_note}
                                    </p>
                                </div>
                            ) : null}

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="rounded-[16px] border border-[#dce6e9] bg-[#f8fbfc] p-3.5">
                                    <p className="mb-2 text-[12px] font-semibold tracking-wide text-[#566b72] uppercase">
                                        Foto Sebelum ({photos.before.length})
                                    </p>
                                    {photos.before.length === 0 ? (
                                        <p className="text-[12px] text-[#566b72]">
                                            Pelapor tidak melampirkan foto
                                            kerusakan awal.
                                        </p>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-2">
                                            {photos.before.map((photo, idx) => (
                                                <button
                                                    key={photo.id}
                                                    type="button"
                                                    onClick={() =>
                                                        openPhotoInLightbox(
                                                            photo.id,
                                                        )
                                                    }
                                                    className="group aspect-[4/3] overflow-hidden rounded-[12px] border border-[#dce6e9] bg-white"
                                                >
                                                    <img
                                                        src={photo.url}
                                                        alt={
                                                            photo.original_name ||
                                                            `Before ${idx + 1}`
                                                        }
                                                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="rounded-[16px] border border-[#bfe0e4] bg-[#eff8f9] p-3.5">
                                    <p className="mb-2 text-[12px] font-semibold tracking-wide text-[#176c74] uppercase">
                                        Foto Sesudah / Bukti Selesai (
                                        {photos.after.length})
                                    </p>
                                    {photos.after.length === 0 ? (
                                        <p className="text-[12px] text-[#566b72]">
                                            Belum ada foto bukti penyelesaian.
                                        </p>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-2">
                                            {photos.after.map((photo, idx) => (
                                                <button
                                                    key={photo.id}
                                                    type="button"
                                                    onClick={() =>
                                                        openPhotoInLightbox(
                                                            photo.id,
                                                        )
                                                    }
                                                    className="group aspect-[4/3] overflow-hidden rounded-[12px] border border-[#bfe0e4] bg-white"
                                                >
                                                    <img
                                                        src={photo.url}
                                                        alt={
                                                            photo.original_name ||
                                                            `After ${idx + 1}`
                                                        }
                                                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2.5">
                                {permissions.canConfirm ? (
                                    <Button
                                        type="button"
                                        onClick={openConfirmModal}
                                        className="min-h-[44px] flex-1 rounded-full bg-[#1b8a5a] px-5 text-[13px] font-medium text-white hover:bg-[#157149]"
                                    >
                                        <CheckCircle2
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Konfirmasi Selesai</span>
                                    </Button>
                                ) : null}

                                {permissions.canRequestRevision ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={openRevisionModal}
                                        className="min-h-[44px] flex-1 rounded-full border-[#fdba74] bg-[#fff7ed] px-5 text-[13px] font-medium text-[#9a3412] hover:bg-[#ffedd5]"
                                    >
                                        <RotateCcw
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Minta Perbaikan Ulang</span>
                                    </Button>
                                ) : null}
                            </div>
                        </BentoCard>
                    ) : null}

                    <BentoCard
                        title="Ringkasan Keluhan & Fasilitas"
                        subtitle={`Dilaporkan ${report.created_at_label ?? '-'}${report.created_at_human ? ` (${report.created_at_human})` : ''}`}
                        icon={
                            <FileText aria-hidden="true" className="h-4 w-4" />
                        }
                        headerRight={<StatusBadge status={report.status} />}
                    >
                        <div className="rounded-[16px] bg-[#f5f8f9] p-4">
                            <p className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                Kronologi & Deskripsi Kerusakan
                            </p>
                            <p className="mt-1.5 text-[14px] leading-relaxed break-words whitespace-pre-line text-[#17252c]">
                                {report.description}
                            </p>
                        </div>

                        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Aset Fasilitas
                                </dt>
                                <dd className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {canViewFacility ? (
                                            <Link
                                                href={`/facilities/${report.facility.id}`}
                                                className="text-[13.5px] font-semibold text-[#176c74] hover:underline"
                                            >
                                                {report.facility.asset_code} ·{' '}
                                                {report.facility.name}
                                            </Link>
                                        ) : (
                                            <span className="text-[13.5px] font-semibold text-[#17252c]">
                                                {report.facility.asset_code} ·{' '}
                                                {report.facility.name}
                                            </span>
                                        )}
                                        {!report.facility.is_active ? (
                                            <span className="inline-flex items-center rounded-full bg-[#fee2e2] px-2 py-0.5 text-[10.5px] font-medium text-[#b91c1c]">
                                                (Nonaktif)
                                            </span>
                                        ) : null}
                                    </div>
                                    <FacilityConditionBadge
                                        condition={
                                            report.facility.condition_status
                                        }
                                    />
                                </dd>
                                <dd className="mt-1 text-[12px] text-[#566b72]">
                                    {facilityLocationLabel}
                                </dd>
                            </div>

                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Lokasi Spesifik & Kategori
                                </dt>
                                <dd className="mt-1 text-[13.5px] font-medium text-[#17252c]">
                                    {report.location_detail}
                                </dd>
                                {report.category ? (
                                    <dd className="mt-1.5">
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6e1e4] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#17252c]">
                                            <DamageCategoryIcon
                                                name={report.category.icon}
                                                className="h-3.5 w-3.5 text-[#176c74]"
                                            />
                                            <span>{report.category.name}</span>
                                        </span>
                                    </dd>
                                ) : null}
                            </div>

                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Target Batas SLA
                                </dt>
                                <dd
                                    className={cn(
                                        'mt-1 text-[13.5px] font-medium tabular-nums',
                                        report.is_overdue
                                            ? 'text-[#b91c1c]'
                                            : 'text-[#17252c]',
                                    )}
                                >
                                    {report.sla_due_label ?? '-'}
                                </dd>
                                <dd className="mt-0.5 text-[12px] text-[#566b72]">
                                    Prioritas {report.priority_label}
                                    {report.is_overdue
                                        ? ' · Melewati batas waktu'
                                        : ''}
                                </dd>
                            </div>

                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Pengikut Laporan
                                </dt>
                                <dd className="mt-1 flex items-center gap-2 text-[13.5px] font-medium text-[#17252c] tabular-nums">
                                    <Eye
                                        aria-hidden="true"
                                        className="h-4 w-4 text-[#176c74]"
                                    />
                                    <span>
                                        {report.watchers_count} pengguna
                                        mengikuti
                                    </span>
                                </dd>
                                {report.cancelled_at_label ? (
                                    <dd className="mt-0.5 text-[12px] text-[#566b72] tabular-nums">
                                        Dibatalkan: {report.cancelled_at_label}
                                    </dd>
                                ) : null}
                            </div>
                        </dl>

                        {report.rating !== null ? (
                            <div className="mt-4 rounded-[14px] border border-[#fde68a] bg-[#fffbeb] p-3.5">
                                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#92400e]">
                                    <Star
                                        aria-hidden="true"
                                        className="h-4 w-4 fill-[#f59e0b] text-[#f59e0b]"
                                    />
                                    <span className="tabular-nums">
                                        Penilaian Pelapor: {report.rating} / 5
                                    </span>
                                    {report.rated_at_label ? (
                                        <span className="text-[11.5px] font-normal text-[#b45309]">
                                            ({report.rated_at_label})
                                        </span>
                                    ) : null}
                                </div>
                                {report.rating_comment ? (
                                    <p className="mt-1 text-[12.5px] text-[#78350f]">
                                        "{report.rating_comment}"
                                    </p>
                                ) : null}
                            </div>
                        ) : null}
                    </BentoCard>

                    <BentoCard
                        title="Galeri Foto Laporan"
                        subtitle="Klik gambar mana saja untuk membuka pratinjau ukuran penuh"
                        icon={<Camera aria-hidden="true" className="h-4 w-4" />}
                        headerRight={
                            <span className="rounded-full bg-[#eaf6f6] px-2.5 py-0.5 text-[11px] font-medium text-[#176c74] tabular-nums">
                                {allPhotos.length} total foto
                            </span>
                        }
                    >
                        <div className="space-y-5">
                            <PhotoGroupSection
                                title="Foto Kerusakan"
                                emptyLabel="Tidak ada foto kerusakan yang dilampirkan pada laporan ini."
                                items={photos.before}
                                onOpenPhoto={openPhotoInLightbox}
                            />

                            {role !== 'pelapor' ? (
                                <PhotoGroupSection
                                    title="Foto Inspeksi"
                                    emptyLabel="Belum ada foto inspeksi lapangan dari teknisi."
                                    items={photos.inspection}
                                    onOpenPhoto={openPhotoInLightbox}
                                />
                            ) : null}

                            {role !== 'pelapor' ||
                            report.status === 'selesai' ? (
                                <PhotoGroupSection
                                    title="Foto Bukti Selesai"
                                    emptyLabel="Belum ada foto bukti penyelesaian perbaikan."
                                    items={photos.after}
                                    onOpenPhoto={openPhotoInLightbox}
                                />
                            ) : null}
                        </div>
                    </BentoCard>

                    <BentoCard
                        title="Linimasa Riwayat Laporan"
                        subtitle="Catatan kronologis setiap perubahan status dan penanganan"
                        icon={
                            <History aria-hidden="true" className="h-4 w-4" />
                        }
                    >
                        {logs.length === 0 ? (
                            <p className="rounded-[14px] border border-dashed border-[#dce6e9] bg-[#f8fbfc] px-4 py-6 text-center text-[13px] text-[#566b72]">
                                Belum ada catatan aktivitas pada laporan ini.
                            </p>
                        ) : (
                            <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:w-[2px] before:bg-[#dce6e9]">
                                {logs.map((log) => (
                                    <li key={log.id} className="relative pl-10">
                                        <span
                                            aria-hidden="true"
                                            className="absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#17878f] shadow-2xs"
                                        >
                                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                        </span>

                                        <div className="rounded-[14px] border border-[#e3ecee] bg-[#f9fcfc] p-3.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-[13px] font-semibold text-[#17252c]">
                                                        {log.action_label}
                                                    </span>
                                                    {log.from_status_label &&
                                                    log.to_status_label ? (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#475d64] ring-1 ring-[#dce6e9]">
                                                            <span>
                                                                {
                                                                    log.from_status_label
                                                                }
                                                            </span>
                                                            <ArrowRight
                                                                aria-hidden="true"
                                                                className="h-3 w-3 text-[#176c74]"
                                                            />
                                                            <span className="text-[#176c74]">
                                                                {
                                                                    log.to_status_label
                                                                }
                                                            </span>
                                                        </span>
                                                    ) : log.to_status_label ? (
                                                        <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#176c74] ring-1 ring-[#dce6e9]">
                                                            {
                                                                log.to_status_label
                                                            }
                                                        </span>
                                                    ) : null}
                                                </div>

                                                {log.created_at_label ? (
                                                    <span className="text-[11px] text-[#566b72] tabular-nums">
                                                        {log.created_at_label}
                                                    </span>
                                                ) : null}
                                            </div>

                                            <p className="mt-1 text-[12px] text-[#475d64]">
                                                Oleh{' '}
                                                <strong className="font-medium text-[#17252c]">
                                                    {log.actor_name}
                                                </strong>{' '}
                                                ({log.actor_role_label})
                                                {log.created_at_human
                                                    ? ` · ${log.created_at_human}`
                                                    : ''}
                                            </p>

                                            {log.note ? (
                                                <p className="mt-2 rounded-[10px] bg-white px-3 py-2 text-[12.5px] leading-relaxed break-words text-[#1a2c33] ring-1 ring-[#edf2f4]">
                                                    {log.note}
                                                </p>
                                            ) : null}
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </BentoCard>
                </div>

                <div className="min-w-0 space-y-4">
                    {role === 'admin' && hasAdminActions ? (
                        <BentoCard
                            title="Panel Triage Admin Sarpras"
                            subtitle="Tugaskan teknisi, sesuaikan prioritas SLA, atau putuskan tindak lanjut laporan"
                            icon={
                                <SlidersHorizontal
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            }
                        >
                            <div className="space-y-2.5">
                                {permissions.canAssign ||
                                permissions.canReassign ? (
                                    <Button
                                        type="button"
                                        onClick={openAssignModal}
                                        className="min-h-[44px] w-full rounded-full bg-[#183842] px-4 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        <UserPlus
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>
                                            {permissions.canReassign
                                                ? 'Alihkan Teknisi'
                                                : 'Tugaskan Teknisi'}
                                        </span>
                                    </Button>
                                ) : null}

                                {permissions.canChangePriority ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={openPriorityModal}
                                        className="min-h-[44px] w-full rounded-full border-[#d6e1e4] bg-white px-4 text-[13px] font-medium text-[#1b3942] hover:bg-[#eaf6f6]"
                                    >
                                        <Clock3
                                            aria-hidden="true"
                                            className="h-4 w-4 text-[#176c74]"
                                        />
                                        <span>Ubah Prioritas & SLA</span>
                                    </Button>
                                ) : null}

                                {permissions.canConfirm ? (
                                    <Button
                                        type="button"
                                        onClick={openConfirmModal}
                                        className="min-h-[44px] w-full rounded-full bg-[#1b8a5a] px-4 text-[13px] font-medium text-white hover:bg-[#157149]"
                                    >
                                        <CheckCircle2
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Konfirmasi Selesai</span>
                                    </Button>
                                ) : null}

                                {permissions.canRequestRevision ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={openRevisionModal}
                                        className="min-h-[44px] w-full rounded-full border-[#fdba74] bg-[#fff7ed] px-4 text-[13px] font-medium text-[#9a3412] hover:bg-[#ffedd5]"
                                    >
                                        <RotateCcw
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Minta Perbaikan Ulang</span>
                                    </Button>
                                ) : null}

                                {permissions.canReject ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => openRejectModal()}
                                        className="min-h-[44px] w-full rounded-full border-[#fecaca] bg-[#fef2f2] px-4 text-[13px] font-medium text-[#b91c1c] hover:bg-[#fee2e2]"
                                    >
                                        <XCircle
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Tolak Laporan</span>
                                    </Button>
                                ) : null}
                            </div>
                        </BentoCard>
                    ) : null}

                    {role === 'teknisi' && hasTechnicianActions ? (
                        <BentoCard
                            title="Aksi Penanganan Lapangan"
                            subtitle="Perbarui progres pekerjaan secara langsung dari lokasi"
                            icon={
                                <Wrench
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            }
                        >
                            <div className="space-y-2.5">
                                {permissions.canStartWork ? (
                                    <Button
                                        type="button"
                                        disabled={fieldPendingAction !== null}
                                        onClick={handleStartWork}
                                        className="min-h-[44px] w-full rounded-full bg-[#183842] px-4 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        {fieldPendingAction === 'start' ? (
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

                                {permissions.canResumeWork ? (
                                    <Button
                                        type="button"
                                        disabled={fieldPendingAction !== null}
                                        onClick={handleResumeWork}
                                        className="min-h-[44px] w-full rounded-full bg-[#183842] px-4 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        {fieldPendingAction === 'resume' ? (
                                            <Spinner aria-hidden="true" />
                                        ) : (
                                            <PlayCircle
                                                aria-hidden="true"
                                                className="h-4 w-4"
                                            />
                                        )}
                                        <span>Lanjutkan Perbaikan</span>
                                    </Button>
                                ) : null}

                                {permissions.canSubmitCompletion ? (
                                    <Button
                                        type="button"
                                        onClick={openCompletionModal}
                                        className="min-h-[44px] w-full rounded-full bg-[#1b8a5a] px-4 text-[13px] font-medium text-white hover:bg-[#157149]"
                                    >
                                        <CheckCircle2
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Ajukan Selesai</span>
                                    </Button>
                                ) : null}

                                {permissions.canPauseWork ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={openPauseModal}
                                        className="min-h-[44px] w-full rounded-full border-[#d8b4fe] bg-[#faf5ff] px-4 text-[13px] font-medium text-[#6b21a8] hover:bg-[#f3e8ff]"
                                    >
                                        <PauseCircle
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Tandai Tertunda</span>
                                    </Button>
                                ) : null}

                                {permissions.canFlagInvalid ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={openFlagInvalidModal}
                                        className="min-h-[44px] w-full rounded-full border-[#fde68a] bg-[#fffbeb] px-4 text-[13px] font-medium text-[#92400e] hover:bg-[#fef3c7]"
                                    >
                                        <Flag
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>
                                            Laporkan Tidak Valid / Duplikat
                                        </span>
                                    </Button>
                                ) : null}
                            </div>
                        </BentoCard>
                    ) : null}

                    <BentoCard
                        title="Teknisi Penanggung Jawab"
                        subtitle="Status penugasan dan jadwal pengerjaan"
                        icon={<Wrench aria-hidden="true" className="h-4 w-4" />}
                    >
                        {report.assigned_technician ? (
                            <div className="space-y-3">
                                <div className="flex items-center gap-3 rounded-[14px] bg-[#f5f8f9] p-3.5">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#d6e1e4] bg-[#eaf6f6] text-[13px] font-semibold text-[#176c74]">
                                        {report.assigned_technician
                                            .avatar_url ? (
                                            <img
                                                src={
                                                    report.assigned_technician
                                                        .avatar_url
                                                }
                                                alt={
                                                    report.assigned_technician
                                                        .name
                                                }
                                                width={44}
                                                height={44}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            getInitials(
                                                report.assigned_technician.name,
                                            )
                                        )}
                                    </span>

                                    <div className="min-w-0">
                                        <p className="truncate text-[14px] font-semibold text-[#17252c]">
                                            {report.assigned_technician.name}
                                        </p>
                                        <span className="mt-1 inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#176c74] ring-1 ring-[#dce6e9]">
                                            {
                                                report.assigned_technician
                                                    .specialty_label
                                            }
                                        </span>
                                    </div>
                                </div>

                                <dl className="space-y-2 text-[12px]">
                                    {report.assigned_at_label ? (
                                        <div className="flex items-center justify-between gap-2 rounded-[12px] bg-[#f9fcfc] px-3 py-2 ring-1 ring-[#edf2f4]">
                                            <dt className="text-[#566b72]">
                                                Ditugaskan pada
                                            </dt>
                                            <dd className="font-medium text-[#17252c] tabular-nums">
                                                {report.assigned_at_label}
                                            </dd>
                                        </div>
                                    ) : null}
                                    {report.started_at_label ? (
                                        <div className="flex items-center justify-between gap-2 rounded-[12px] bg-[#f9fcfc] px-3 py-2 ring-1 ring-[#edf2f4]">
                                            <dt className="text-[#566b72]">
                                                Mulai dikerjakan
                                            </dt>
                                            <dd className="font-medium text-[#17252c] tabular-nums">
                                                {report.started_at_label}
                                            </dd>
                                        </div>
                                    ) : null}
                                    {report.submitted_at_label ? (
                                        <div className="flex items-center justify-between gap-2 rounded-[12px] bg-[#f9fcfc] px-3 py-2 ring-1 ring-[#edf2f4]">
                                            <dt className="text-[#566b72]">
                                                Diajukan selesai
                                            </dt>
                                            <dd className="font-medium text-[#17252c] tabular-nums">
                                                {report.submitted_at_label}
                                            </dd>
                                        </div>
                                    ) : null}
                                    {report.resolved_at_label ? (
                                        <div className="flex items-center justify-between gap-2 rounded-[12px] bg-[#f9fcfc] px-3 py-2 ring-1 ring-[#edf2f4]">
                                            <dt className="text-[#566b72]">
                                                Dinyatakan selesai
                                            </dt>
                                            <dd className="font-medium text-[#17252c] tabular-nums">
                                                {report.resolved_at_label}
                                            </dd>
                                        </div>
                                    ) : null}
                                </dl>
                            </div>
                        ) : report.is_terminal ? (
                            <div className="rounded-[14px] border border-dashed border-[#d6e1e4] bg-[#f8fbfc] p-4">
                                <div className="flex items-start gap-2.5">
                                    <UserRound
                                        aria-hidden="true"
                                        className="mt-0.5 h-4 w-4 shrink-0 text-[#64748b]"
                                    />
                                    <div>
                                        <p className="text-[13.5px] font-medium text-[#17252c]">
                                            Tidak ada teknisi ditugaskan
                                        </p>
                                        <p className="mt-1 text-[12px] leading-relaxed text-[#566b72]">
                                            Laporan telah ditutup sebelum
                                            penugasan teknisi.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-[14px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] p-4">
                                <div className="flex items-start gap-2.5">
                                    <Clock3
                                        aria-hidden="true"
                                        className="mt-0.5 h-4 w-4 shrink-0 text-[#ea580c]"
                                    />
                                    <div>
                                        <p className="text-[13.5px] font-medium text-[#17252c]">
                                            Menunggu penugasan Admin Sarpras
                                        </p>
                                        <p className="mt-1 text-[12px] leading-relaxed text-[#566b72]">
                                            Admin Sarpras akan meninjau tingkat
                                            prioritas laporan dan menugaskan
                                            teknisi sesuai bidang keahliannya.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </BentoCard>

                    <BentoCard
                        title="Informasi Pelapor"
                        subtitle={
                            report.reporter.is_masked
                                ? 'Identitas pelapor dilindungi untuk pengikut'
                                : 'Identitas pengirim laporan'
                        }
                        icon={
                            report.reporter.is_masked ? (
                                <ShieldCheck
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            ) : (
                                <UserRound
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            )
                        }
                    >
                        <div className="flex items-center gap-3 rounded-[14px] bg-[#f5f8f9] p-3.5">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#d6e1e4] bg-[#eaf6f6] text-[13px] font-semibold text-[#176c74]">
                                {report.reporter.is_masked ? (
                                    <UserCheck
                                        aria-hidden="true"
                                        className="h-5 w-5 text-[#176c74]"
                                    />
                                ) : report.reporter.avatar_url ? (
                                    <img
                                        src={report.reporter.avatar_url}
                                        alt={report.reporter.name}
                                        width={44}
                                        height={44}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    getInitials(report.reporter.name)
                                )}
                            </span>

                            <div className="min-w-0">
                                <p className="truncate text-[14px] font-semibold text-[#17252c]">
                                    {report.reporter.name}
                                </p>
                                {report.reporter.is_masked ? (
                                    <p className="mt-0.5 text-[11.5px] text-[#566b72]">
                                        Identitas pribadi disamarkan
                                    </p>
                                ) : (
                                    <>
                                        {report.reporter.email ? (
                                            <p className="mt-0.5 truncate text-[12px] text-[#566b72]">
                                                {report.reporter.email}
                                            </p>
                                        ) : null}
                                        {report.reporter.identity_number ||
                                        report.reporter.phone ? (
                                            <p className="mt-0.5 text-[11.5px] text-[#64748b] tabular-nums">
                                                {[
                                                    report.reporter
                                                        .identity_number,
                                                    report.reporter.phone,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </p>
                                        ) : null}
                                    </>
                                )}
                            </div>
                        </div>
                    </BentoCard>

                    <BentoCard
                        title="Aksi & Tautan Terkait"
                        subtitle="Kelola status pantauan atau pembatalan tiket"
                        icon={<Eye aria-hidden="true" className="h-4 w-4" />}
                    >
                        <div className="space-y-2.5">
                            {permissions.canCancel ? (
                                <div className="rounded-[14px] border border-[#fecaca] bg-[#fef2f2] p-3.5">
                                    <p className="text-[12px] leading-relaxed text-[#991b1b]">
                                        Laporan masih berstatus{' '}
                                        <strong>Menunggu</strong>. Anda dapat
                                        membatalkannya jika kendala sudah
                                        teratasi atau salah kirim.
                                    </p>
                                    <Button
                                        type="button"
                                        onClick={() => {
                                            cancelForm.clearErrors();
                                            setCancelModalOpen(true);
                                        }}
                                        className="mt-3 min-h-[44px] w-full rounded-full bg-[#b91c1c] text-[13px] font-medium text-white hover:bg-[#991b1b]"
                                    >
                                        <XCircle
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                        <span>Batalkan Laporan</span>
                                    </Button>
                                </div>
                            ) : null}

                            {permissions.canWatch ? (
                                <Button
                                    type="button"
                                    disabled={watchPending}
                                    onClick={handleWatch}
                                    className="min-h-[44px] w-full rounded-full bg-[#183842] text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                >
                                    {watchPending ? (
                                        <Spinner aria-hidden="true" />
                                    ) : (
                                        <BellRing
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                    )}
                                    <span>Ikuti Laporan Ini</span>
                                </Button>
                            ) : null}

                            {permissions.canUnwatch ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={watchPending}
                                    onClick={handleUnwatch}
                                    className="min-h-[44px] w-full rounded-full border-[#d6e1e4] bg-white text-[13px] font-medium text-[#1b3942] hover:bg-[#f1f5f6]"
                                >
                                    {watchPending ? (
                                        <Spinner aria-hidden="true" />
                                    ) : (
                                        <BellOff
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                    )}
                                    <span>Berhenti Mengikuti</span>
                                </Button>
                            ) : null}

                            {canViewFacility ? (
                                <Link
                                    href={`/facilities/${report.facility.id}`}
                                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#d6e1e4] bg-white px-4 text-[13px] font-medium text-[#1b3942] transition-colors hover:bg-[#eaf6f6] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                >
                                    <Building2
                                        aria-hidden="true"
                                        className="h-4 w-4 text-[#176c74]"
                                    />
                                    <span>Lihat Detail Fasilitas</span>
                                </Link>
                            ) : (
                                <div className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#e2eaec] bg-[#f8fbfc] px-4 text-[13px] font-medium text-[#566b72]">
                                    <Building2
                                        aria-hidden="true"
                                        className="h-4 w-4 text-[#64748b]"
                                    />
                                    <span>Detail Fasilitas (Nonaktif)</span>
                                </div>
                            )}
                        </div>
                    </BentoCard>
                </div>
            </section>

            <PhotoLightboxModal
                open={lightboxOpen}
                onOpenChange={setLightboxOpen}
                photos={allPhotos}
                activeIndex={lightboxIndex}
                onSelectIndex={setLightboxIndex}
            />

            <ModalDialog
                open={cancelModalOpen}
                onOpenChange={(open) => {
                    if (!cancelForm.processing) {
                        setCancelModalOpen(open);
                    }
                }}
                title={`Batalkan Laporan ${report.code}?`}
                description="Laporan yang dibatalkan berstatus akhir (Dibatalkan) dan tidak dapat dibuka kembali."
                maxWidthClass="sm:max-w-md"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={cancelForm.processing}
                            onClick={() => setCancelModalOpen(false)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64] hover:bg-[#f1f5f6]"
                        >
                            Kembali
                        </Button>
                        <Button
                            type="submit"
                            form="cancel-report-form"
                            disabled={cancelForm.processing}
                            className="min-h-[44px] rounded-full bg-[#b91c1c] px-5 text-[13px] font-medium text-white hover:bg-[#991b1b]"
                        >
                            {cancelForm.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <XCircle
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            )}
                            <span>
                                {cancelForm.processing
                                    ? 'Membatalkan...'
                                    : 'Ya, Batalkan Laporan'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="cancel-report-form"
                    onSubmit={handleCancelSubmit}
                    className="space-y-3"
                >
                    <p className="text-[13px] leading-relaxed text-[#475d64]">
                        Apakah Anda yakin ingin membatalkan laporan kerusakan
                        pada{' '}
                        <strong className="font-medium text-[#17252c]">
                            {report.facility.name}
                        </strong>
                        ? Status kondisi fasilitas akan diselaraskan kembali
                        secara otomatis.
                    </p>

                    <div>
                        <Label
                            htmlFor={cancelNoteId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Alasan Pembatalan (Opsional)
                        </Label>
                        <textarea
                            id={cancelNoteId}
                            name="note"
                            rows={3}
                            maxLength={500}
                            value={cancelForm.data.note}
                            onChange={(event) => {
                                cancelForm.setData('note', event.target.value);
                                cancelForm.clearErrors('note', 'status');
                            }}
                            placeholder="Contoh: Perangkat sudah kembali menyala atau laporan ganda."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#566b72] tabular-nums">
                            <span>Maksimal 500 karakter</span>
                            <span>{cancelForm.data.note.length} / 500</span>
                        </div>
                        <InputError
                            message={
                                cancelForm.errors.note ??
                                cancelForm.errors.status
                            }
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>
                </form>
            </ModalDialog>

            {/* Admin: Assign / Reassign Technician */}
            <ModalDialog
                open={assignModalOpen}
                onOpenChange={(open) => {
                    if (!open && !assignForm.processing) {
                        setAssignModalOpen(false);
                    }
                }}
                title={
                    permissions.canReassign
                        ? `Alihkan Teknisi (${report.code})`
                        : `Tugaskan Teknisi (${report.code})`
                }
                description="Pilih teknisi aktif sesuai spesialisasi bidang dan beban tugas saat ini."
                maxWidthClass="sm:max-w-lg"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={assignForm.processing}
                            onClick={() => setAssignModalOpen(false)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="detail-assign-form"
                            disabled={
                                assignForm.processing ||
                                availableTechnicians.length === 0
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
                                    ? 'Menyimpan...'
                                    : permissions.canReassign
                                      ? 'Alihkan Penugasan'
                                      : 'Tugaskan Teknisi'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="detail-assign-form"
                    onSubmit={handleAssignSubmit}
                    className="space-y-4"
                >
                    <div>
                        <Label
                            htmlFor={assignTechId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Teknisi Tujuan
                        </Label>
                        <select
                            id={assignTechId}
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
                                {availableTechnicians.length === 0
                                    ? 'Tidak ada teknisi lain yang aktif'
                                    : '-- Pilih teknisi --'}
                            </option>
                            {availableTechnicians.map((tech) => (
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
                            htmlFor={assignPriorityId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Prioritas SLA
                        </Label>
                        <select
                            id={assignPriorityId}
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
                            {(adminTriage?.priorityOptions ?? []).map(
                                (option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        Prioritas {option.label}
                                    </option>
                                ),
                            )}
                        </select>
                        <InputError
                            message={assignForm.errors.priority}
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>

                    <div>
                        <Label
                            htmlFor={assignNoteId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Catatan Penugasan (Opsional)
                        </Label>
                        <textarea
                            id={assignNoteId}
                            rows={3}
                            maxLength={500}
                            value={assignForm.data.note}
                            onChange={(event) => {
                                assignForm.setData('note', event.target.value);
                                assignForm.clearErrors('note');
                            }}
                            placeholder="Contoh: Prioritaskan pengecekan modul daya di lantai 1."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <InputError
                            message={assignForm.errors.note}
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>
                </form>
            </ModalDialog>

            {/* Admin: Update Priority */}
            <ModalDialog
                open={priorityModalOpen}
                onOpenChange={(open) => {
                    if (!open && !priorityForm.processing) {
                        setPriorityModalOpen(false);
                    }
                }}
                title={`Ubah Prioritas (${report.code})`}
                description="Batas SLA akan dihitung ulang mulai dari waktu perubahan disimpan."
                maxWidthClass="sm:max-w-md"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={priorityForm.processing}
                            onClick={() => setPriorityModalOpen(false)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="detail-priority-form"
                            disabled={priorityForm.processing}
                            className="min-h-[44px] rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                        >
                            {priorityForm.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <Clock3
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            )}
                            <span>
                                {priorityForm.processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Prioritas'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="detail-priority-form"
                    onSubmit={handlePrioritySubmit}
                    className="space-y-4"
                >
                    <div>
                        <Label
                            htmlFor={prioritySelectId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Tingkat Prioritas Baru
                        </Label>
                        <select
                            id={prioritySelectId}
                            value={priorityForm.data.priority}
                            onChange={(event) => {
                                priorityForm.setData(
                                    'priority',
                                    event.target.value,
                                );
                                priorityForm.clearErrors('priority', 'status');
                            }}
                            className={MASTER_SELECT_CLASS}
                        >
                            {(adminTriage?.priorityOptions ?? []).map(
                                (option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        Prioritas {option.label}
                                    </option>
                                ),
                            )}
                        </select>
                        <InputError
                            message={
                                priorityForm.errors.priority ??
                                priorityForm.errors.status
                            }
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>

                    <div>
                        <Label
                            htmlFor={priorityNoteId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Alasan / Catatan (Opsional)
                        </Label>
                        <textarea
                            id={priorityNoteId}
                            rows={2}
                            maxLength={500}
                            value={priorityForm.data.note}
                            onChange={(event) => {
                                priorityForm.setData(
                                    'note',
                                    event.target.value,
                                );
                                priorityForm.clearErrors('note');
                            }}
                            placeholder="Contoh: Ruangan akan digunakan untuk ujian siang ini."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <InputError
                            message={priorityForm.errors.note}
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>
                </form>
            </ModalDialog>

            {/* Admin: Reject Report */}
            <ModalDialog
                open={rejectModalOpen}
                onOpenChange={(open) => {
                    if (!open && !rejectForm.processing) {
                        setRejectModalOpen(false);
                    }
                }}
                title={`Tolak Laporan ${report.code}`}
                description="Status laporan akan ditutup sebagai Ditolak dan kondisi fasilitas diselaraskan kembali."
                maxWidthClass="sm:max-w-md"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={rejectForm.processing}
                            onClick={() => setRejectModalOpen(false)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="detail-reject-form"
                            disabled={rejectForm.processing}
                            className="min-h-[44px] rounded-full bg-[#b91c1c] px-5 text-[13px] font-medium text-white hover:bg-[#991b1b]"
                        >
                            {rejectForm.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <XCircle
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            )}
                            <span>
                                {rejectForm.processing
                                    ? 'Menolak...'
                                    : 'Ya, Tolak Laporan'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="detail-reject-form"
                    onSubmit={handleRejectSubmit}
                    className="space-y-3"
                >
                    <div>
                        <Label
                            htmlFor={rejectReasonId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Alasan Penolakan (Wajib, minimal 10 karakter)
                        </Label>
                        <textarea
                            id={rejectReasonId}
                            rows={4}
                            maxLength={1000}
                            value={rejectForm.data.reason}
                            onChange={(event) => {
                                rejectForm.setData(
                                    'reason',
                                    event.target.value,
                                );
                                rejectForm.clearErrors('reason', 'status');
                            }}
                            placeholder="Contoh: Setelah inspeksi lapangan oleh teknisi, perangkat berfungsi normal atau duplikat tiket lain."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#566b72] tabular-nums">
                            <span>Minimal 10 karakter</span>
                            <span>{rejectForm.data.reason.length} / 1000</span>
                        </div>
                        <InputError
                            message={
                                rejectForm.errors.reason ??
                                rejectForm.errors.status
                            }
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>
                </form>
            </ModalDialog>

            {/* Admin: Dismiss Invalid Flag */}
            <ModalDialog
                open={dismissFlagModalOpen}
                onOpenChange={(open) => {
                    if (!open && !dismissFlagForm.processing) {
                        setDismissFlagModalOpen(false);
                    }
                }}
                title={`Abaikan Temuan Tidak Valid (${report.code})`}
                description="Bendera temuan invalid akan dihapus dan teknisi akan menerima pemberitahuan untuk melanjutkan perbaikan."
                maxWidthClass="sm:max-w-md"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={dismissFlagForm.processing}
                            onClick={() => setDismissFlagModalOpen(false)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="detail-dismiss-flag-form"
                            disabled={dismissFlagForm.processing}
                            className="min-h-[44px] rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                        >
                            {dismissFlagForm.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <CheckCircle2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            )}
                            <span>
                                {dismissFlagForm.processing
                                    ? 'Memproses...'
                                    : 'Abaikan & Lanjutkan Kerja'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="detail-dismiss-flag-form"
                    onSubmit={handleDismissFlagSubmit}
                    className="space-y-3"
                >
                    <div>
                        <Label
                            htmlFor={dismissFlagNoteId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Instruksi Lanjutan untuk Teknisi (Opsional)
                        </Label>
                        <textarea
                            id={dismissFlagNoteId}
                            rows={3}
                            maxLength={500}
                            value={dismissFlagForm.data.note}
                            onChange={(event) => {
                                dismissFlagForm.setData(
                                    'note',
                                    event.target.value,
                                );
                                dismissFlagForm.clearErrors(
                                    'note',
                                    'invalid_flag',
                                );
                            }}
                            placeholder="Contoh: Pengelola gedung mengonfirmasi kerusakan masih terjadi di sisi belakang unit."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <InputError
                            message={
                                dismissFlagForm.errors.note ??
                                dismissFlagForm.errors.invalid_flag
                            }
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>
                </form>
            </ModalDialog>

            {/* Admin: Confirm Completion */}
            <ModalDialog
                open={confirmModalOpen}
                onOpenChange={(open) => {
                    if (!open && !confirmForm.processing) {
                        setConfirmModalOpen(false);
                    }
                }}
                title={`Konfirmasi Selesai (${report.code})`}
                description="Status laporan akan ditutup sebagai Selesai dan fasilitas dinyatakan normal jika tidak ada keluhan aktif lainnya."
                maxWidthClass="sm:max-w-md"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={confirmForm.processing}
                            onClick={() => setConfirmModalOpen(false)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="detail-confirm-form"
                            disabled={confirmForm.processing}
                            className="min-h-[44px] rounded-full bg-[#1b8a5a] px-5 text-[13px] font-medium text-white hover:bg-[#157149]"
                        >
                            {confirmForm.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <CheckCircle2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            )}
                            <span>
                                {confirmForm.processing
                                    ? 'Menyimpan...'
                                    : 'Konfirmasi Selesai'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="detail-confirm-form"
                    onSubmit={handleConfirmSubmit}
                    className="space-y-3"
                >
                    <div>
                        <Label
                            htmlFor={confirmNoteId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Catatan Penutupan Admin (Opsional)
                        </Label>
                        <textarea
                            id={confirmNoteId}
                            rows={3}
                            maxLength={500}
                            value={confirmForm.data.note}
                            onChange={(event) => {
                                confirmForm.setData('note', event.target.value);
                                confirmForm.clearErrors('note', 'status');
                            }}
                            placeholder="Contoh: Foto bukti telah diverifikasi, unit beroperasi dengan baik."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <InputError
                            message={
                                confirmForm.errors.note ??
                                confirmForm.errors.status
                            }
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>
                </form>
            </ModalDialog>

            {/* Admin: Request Revision */}
            <ModalDialog
                open={revisionModalOpen}
                onOpenChange={(open) => {
                    if (!open && !revisionForm.processing) {
                        setRevisionModalOpen(false);
                    }
                }}
                title={`Minta Perbaikan Ulang (${report.code})`}
                description="Status laporan akan kembali ke Dalam Perbaikan dan teknisi harus mengunggah bukti ulang."
                maxWidthClass="sm:max-w-md"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={revisionForm.processing}
                            onClick={() => setRevisionModalOpen(false)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="detail-revision-form"
                            disabled={revisionForm.processing}
                            className="min-h-[44px] rounded-full bg-[#c2410c] px-5 text-[13px] font-medium text-white hover:bg-[#9a3412]"
                        >
                            {revisionForm.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <RotateCcw
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            )}
                            <span>
                                {revisionForm.processing
                                    ? 'Mengirim...'
                                    : 'Kirim Permintaan Revisi'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="detail-revision-form"
                    onSubmit={handleRevisionSubmit}
                    className="space-y-3"
                >
                    <div>
                        <Label
                            htmlFor={revisionNoteId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Catatan Kekurangan / Instruksi Perbaikan Ulang
                        </Label>
                        <textarea
                            id={revisionNoteId}
                            rows={4}
                            maxLength={1000}
                            value={revisionForm.data.note}
                            onChange={(event) => {
                                revisionForm.setData(
                                    'note',
                                    event.target.value,
                                );
                                revisionForm.clearErrors('note', 'status');
                            }}
                            placeholder="Contoh: Lampu indikator layar masih belum menyala penuh pada foto bukti terakhir."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#566b72] tabular-nums">
                            <span>Minimal 10 karakter</span>
                            <span>{revisionForm.data.note.length} / 1000</span>
                        </div>
                        <InputError
                            message={
                                revisionForm.errors.note ??
                                revisionForm.errors.status
                            }
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>
                </form>
            </ModalDialog>

            {/* Technician: Pause Work */}
            <ModalDialog
                open={pauseModalOpen}
                onOpenChange={(open) => {
                    if (!open && !pauseForm.processing) {
                        setPauseModalOpen(false);
                    }
                }}
                title={`Tandai Tertunda (${report.code})`}
                description="Catat kendala lapangan seperti menunggu komponen atau izin akses ruangan."
                maxWidthClass="sm:max-w-md"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={pauseForm.processing}
                            onClick={() => setPauseModalOpen(false)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="tech-pause-form"
                            disabled={pauseForm.processing}
                            className="min-h-[44px] rounded-full bg-[#6b21a8] px-5 text-[13px] font-medium text-white hover:bg-[#581c87]"
                        >
                            {pauseForm.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <PauseCircle
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            )}
                            <span>
                                {pauseForm.processing
                                    ? 'Menyimpan...'
                                    : 'Tandai Tertunda'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="tech-pause-form"
                    onSubmit={handlePauseSubmit}
                    className="space-y-3"
                >
                    <div>
                        <Label
                            htmlFor={pauseNoteId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Alasan Penundaan (Wajib)
                        </Label>
                        <textarea
                            id={pauseNoteId}
                            rows={3}
                            maxLength={1000}
                            value={pauseForm.data.note}
                            onChange={(event) => {
                                pauseForm.setData('note', event.target.value);
                                pauseForm.clearErrors('note', 'status');
                            }}
                            placeholder="Contoh: Menunggu pengadaan sensor coin acceptor pengganti dari gudang sarpras."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#566b72] tabular-nums">
                            <span>Minimal 5 karakter</span>
                            <span>{pauseForm.data.note.length} / 1000</span>
                        </div>
                        <InputError
                            message={
                                pauseForm.errors.note ?? pauseForm.errors.status
                            }
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>
                </form>
            </ModalDialog>

            {/* Technician: Flag Invalid */}
            <ModalDialog
                open={flagInvalidModalOpen}
                onOpenChange={(open) => {
                    if (!open && !flagInvalidForm.processing) {
                        setFlagInvalidModalOpen(false);
                    }
                }}
                title={`Laporkan Tidak Valid / Duplikat (${report.code})`}
                description="Temuan akan diteruskan ke Admin Sarpras untuk ditinjau apakah laporan ditolak atau dilanjutkan."
                maxWidthClass="sm:max-w-lg"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={flagInvalidForm.processing}
                            onClick={() => setFlagInvalidModalOpen(false)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="tech-flag-invalid-form"
                            disabled={flagInvalidForm.processing}
                            className="min-h-[44px] rounded-full bg-[#d97706] px-5 text-[13px] font-medium text-white hover:bg-[#b45309]"
                        >
                            {flagInvalidForm.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <Flag aria-hidden="true" className="h-4 w-4" />
                            )}
                            <span>
                                {flagInvalidForm.processing
                                    ? 'Mengirim...'
                                    : 'Kirim Temuan ke Admin'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="tech-flag-invalid-form"
                    onSubmit={handleFlagInvalidSubmit}
                    className="space-y-4"
                >
                    <div>
                        <Label
                            htmlFor={flagNoteId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Penjelasan Temuan Lapangan (Wajib, minimal 10
                            karakter)
                        </Label>
                        <textarea
                            id={flagNoteId}
                            rows={3}
                            maxLength={1000}
                            value={flagInvalidForm.data.note}
                            onChange={(event) => {
                                flagInvalidForm.setData(
                                    'note',
                                    event.target.value,
                                );
                                flagInvalidForm.clearErrors('note', 'status');
                            }}
                            placeholder="Contoh: Setelah dicek langsung, fasilitas dalam kondisi normal atau keluhan identik dengan laporan lain."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#566b72] tabular-nums">
                            <span>Minimal 10 karakter</span>
                            <span>
                                {flagInvalidForm.data.note.length} / 1000
                            </span>
                        </div>
                        <InputError
                            message={
                                flagInvalidForm.errors.note ??
                                flagInvalidForm.errors.status
                            }
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>

                    <MultiPhotoPicker
                        inputId={flagPhotosId}
                        label="Foto Bukti Inspeksi (Opsional, 0–3 foto)"
                        helperText="Format JPG, JPEG, PNG, atau WEBP (maksimal 5 MB per foto)."
                        files={flagInvalidForm.data.photos}
                        onFilesChange={(nextFiles) => {
                            flagInvalidForm.setData('photos', nextFiles);
                            flagInvalidForm.clearErrors(
                                'photos',
                                'photos.0',
                                'photos.1',
                                'photos.2',
                            );
                        }}
                        errorMessage={flagPhotoError}
                        disabled={flagInvalidForm.processing}
                    />
                </form>
            </ModalDialog>

            {/* Technician: Submit Completion */}
            <ModalDialog
                open={submitCompletionModalOpen}
                onOpenChange={(open) => {
                    if (!open && !completionForm.processing) {
                        setSubmitCompletionModalOpen(false);
                    }
                }}
                title={`Ajukan Selesai (${report.code})`}
                description="Lampirkan foto bukti perbaikan selesai (wajib minimal 1 foto) agar Admin dapat melakukan verifikasi."
                maxWidthClass="sm:max-w-lg"
                footer={
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={completionForm.processing}
                            onClick={() => setSubmitCompletionModalOpen(false)}
                            className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            form="tech-completion-form"
                            disabled={completionForm.processing}
                            className="min-h-[44px] rounded-full bg-[#1b8a5a] px-5 text-[13px] font-medium text-white hover:bg-[#157149]"
                        >
                            {completionForm.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <CheckCircle2
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                />
                            )}
                            <span>
                                {completionForm.processing
                                    ? 'Mengirim...'
                                    : 'Kirim Bukti Selesai'}
                            </span>
                        </Button>
                    </>
                }
            >
                <form
                    id="tech-completion-form"
                    onSubmit={handleCompletionSubmit}
                    className="space-y-4"
                >
                    <div>
                        <Label
                            htmlFor={completionNoteId}
                            className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                        >
                            Catatan Tindakan Perbaikan (Wajib, minimal 10
                            karakter)
                        </Label>
                        <textarea
                            id={completionNoteId}
                            rows={4}
                            maxLength={2000}
                            value={completionForm.data.resolution_note}
                            onChange={(event) => {
                                completionForm.setData(
                                    'resolution_note',
                                    event.target.value,
                                );
                                completionForm.clearErrors(
                                    'resolution_note',
                                    'status',
                                );
                            }}
                            placeholder="Contoh: Penggantian modul catu daya selesai dilakukan dan seluruh slot diuji kembali normal."
                            className={MASTER_TEXTAREA_CLASS}
                        />
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#566b72] tabular-nums">
                            <span>Minimal 10 karakter</span>
                            <span>
                                {completionForm.data.resolution_note.length} /
                                2000
                            </span>
                        </div>
                        <InputError
                            message={
                                completionForm.errors.resolution_note ??
                                completionForm.errors.status
                            }
                            className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                        />
                    </div>

                    <MultiPhotoPicker
                        inputId={completionPhotosId}
                        label="Foto Bukti Perbaikan Selesai (Wajib 1–3 foto)"
                        helperText="Wajib unggah 1–3 foto hasil akhir (JPG, JPEG, PNG, atau WEBP, maks. 5 MB/foto)."
                        files={completionForm.data.photos}
                        onFilesChange={(nextFiles) => {
                            completionForm.setData('photos', nextFiles);
                            completionForm.clearErrors(
                                'photos',
                                'photos.0',
                                'photos.1',
                                'photos.2',
                            );
                        }}
                        errorMessage={completionPhotoError}
                        disabled={completionForm.processing}
                    />
                </form>
            </ModalDialog>
        </RuangRawatShell>
    );
}
