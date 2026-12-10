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
    History,
    MapPin,
    ShieldCheck,
    Star,
    UserCheck,
    UserRound,
    Wrench,
    XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useId, useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { DamageCategoryIcon } from '@/components/ruangrawat/damage-category-icon';
import { FacilityConditionBadge } from '@/components/ruangrawat/facility-condition-badge';
import {
    MASTER_ERROR_CLASS,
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

export default function ReportShowPage({
    report,
    photos,
    logs,
    permissions,
}: ReportDetailPageProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const role = auth.user?.role ?? 'pelapor';

    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState(0);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [watchPending, setWatchPending] = useState(false);

    const cancelNoteId = useId();
    const cancelForm = useForm<{ note: string; status?: string }>({
        note: '',
    });

    const allPhotos = useMemo(
        () => [...photos.before, ...photos.inspection, ...photos.after],
        [photos.before, photos.inspection, photos.after],
    );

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

    const backHref = role === 'teknisi' ? '/dashboard' : '/reports';
    const backLabel =
        role === 'teknisi'
            ? 'Kembali ke Ringkasan'
            : 'Kembali ke Daftar Laporan';

    const facilityLocationLabel = `${report.facility.building_code} · ${report.facility.building_name} · ${report.facility.room_name} (${report.facility.room_floor})`;
    const canViewFacility = report.facility.is_active || role === 'admin';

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

                    {canViewFacility ? (
                        <Link
                            href={`/facilities/${report.facility.id}`}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.2] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                        >
                            <Building2 aria-hidden="true" className="h-4 w-4" />
                            <span>Lihat Aset Fasilitas</span>
                        </Link>
                    ) : (
                        <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.08] px-4 text-[12.5px] font-medium text-white/85">
                            <Building2 aria-hidden="true" className="h-4 w-4" />
                            <span>Aset Fasilitas (Nonaktif)</span>
                        </span>
                    )}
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

            {report.is_invalid_flagged ? (
                <div
                    role="alert"
                    className="mt-4 flex items-start gap-2.5 rounded-[16px] border border-[#fde68a] bg-[#fffbeb] p-4 text-[13px] text-[#92400e]"
                >
                    <AlertTriangle
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#d97706]"
                    />
                    <div>
                        <p className="font-semibold">
                            Laporan Ditandai Berpotensi Tidak Valid oleh Teknisi
                        </p>
                        {report.invalid_flag_note ? (
                            <p className="mt-0.5 leading-relaxed">
                                {report.invalid_flag_note}
                            </p>
                        ) : null}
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

            {report.resolution_note ? (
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

            <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
                <div className="min-w-0 space-y-4">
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

                            <PhotoGroupSection
                                title="Foto Inspeksi"
                                emptyLabel="Belum ada foto inspeksi lapangan dari teknisi."
                                items={photos.inspection}
                                onOpenPhoto={openPhotoInLightbox}
                            />

                            <PhotoGroupSection
                                title="Foto Bukti Selesai"
                                emptyLabel="Belum ada foto bukti penyelesaian perbaikan."
                                items={photos.after}
                                onOpenPhoto={openPhotoInLightbox}
                            />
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
        </RuangRawatShell>
    );
}
