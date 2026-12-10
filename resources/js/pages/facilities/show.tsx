import { Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    Building2,
    Clock3,
    FilePlus2,
    Info,
    Lock,
    MapPin,
    QrCode,
    ScanLine,
    Settings2,
    ShieldCheck,
    Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { DamageCategoryIcon } from '@/components/ruangrawat/damage-category-icon';
import { FacilityConditionBadge } from '@/components/ruangrawat/facility-condition-badge';
import { PriorityBadge } from '@/components/ruangrawat/priority-badge';
import { QrCodeCard } from '@/components/ruangrawat/qr-code-card';
import { QrScannerModal } from '@/components/ruangrawat/qr-scanner-modal';
import { StatusBadge } from '@/components/ruangrawat/status-badge';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import type { FacilityShowProps, SharedPageProps } from '@/types/ruangrawat';

export default function FacilityShowPage({
    facility,
    activeReports,
}: FacilityShowProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const role = auth.user?.role ?? 'pelapor';

    const [scannerOpen, setScannerOpen] = useState(false);

    const locationLabel = `${facility.building_code} · ${facility.building_name} · ${facility.room_name} (${facility.room_floor})`;

    return (
        <RuangRawatShell title={`${facility.name} · ${facility.asset_code}`}>
            <section data-ui="hero-header">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <Link
                        href="/facilities"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.2] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                    >
                        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                        <span>Kembali ke Direktori Fasilitas</span>
                    </Link>

                    <button
                        type="button"
                        onClick={() => setScannerOpen(true)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.2] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                    >
                        <ScanLine aria-hidden="true" className="h-4 w-4" />
                        <span>Scan QR Lainnya</span>
                    </button>
                </div>

                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-[11.5px] font-semibold tracking-wide text-[#176c74] tabular-nums shadow-2xs">
                                {facility.asset_code}
                            </span>
                            <FacilityConditionBadge
                                condition={facility.condition_status}
                            />
                            {!facility.is_active ? (
                                <span className="inline-flex items-center rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[11px] font-medium text-[#b91c1c]">
                                    Nonaktif
                                </span>
                            ) : null}
                        </div>

                        <h1 className="mt-2.5 text-[30px] leading-[1.12] font-light tracking-[-0.02em] text-white sm:text-[36px]">
                            {facility.name}
                        </h1>
                        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[13px] font-normal text-white/90">
                            <MapPin
                                aria-hidden="true"
                                className="h-4 w-4 shrink-0 text-white/80"
                            />
                            <span>{locationLabel}</span>
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {role === 'pelapor' && facility.is_active ? (
                            <Link
                                href={`/reports/create?facility=${facility.id}`}
                                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                            >
                                <span>Buat Laporan di Aset Ini</span>
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                                    <FilePlus2
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5"
                                    />
                                </span>
                            </Link>
                        ) : null}

                        {role === 'admin' ? (
                            <Link
                                href={`/admin/facilities?q=${encodeURIComponent(facility.asset_code)}`}
                                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                            >
                                <span>Kelola Aset</span>
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                                    <Settings2
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5"
                                    />
                                </span>
                            </Link>
                        ) : null}

                        {role === 'teknisi' ? (
                            <Link
                                href="/technician/tasks"
                                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                            >
                                <span>Tugas Saya</span>
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                                    <Wrench
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5"
                                    />
                                </span>
                            </Link>
                        ) : null}
                    </div>
                </div>
            </section>

            {!facility.is_active ? (
                <div
                    role="status"
                    className="mt-4 flex items-start gap-2.5 rounded-[16px] border border-[#fde68a] bg-[#fffbeb] p-4 text-[13px] text-[#92400e]"
                >
                    <AlertTriangle
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#d97706]"
                    />
                    <span>
                        Fasilitas ini sedang berstatus nonaktif. Pemindaian QR
                        oleh pengguna mengembalikan halaman 404 hingga aset
                        diaktifkan kembali oleh Admin Sarpras.
                    </span>
                </div>
            ) : null}

            <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
                <div className="space-y-4">
                    <BentoCard
                        title="Informasi Fasilitas & Kondisi"
                        subtitle="Kondisi fasilitas diperbarui otomatis mengikuti status laporan aktif"
                        icon={
                            <Building2 aria-hidden="true" className="h-4 w-4" />
                        }
                        headerRight={
                            <FacilityConditionBadge
                                condition={facility.condition_status}
                            />
                        }
                    >
                        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Kode Aset
                                </dt>
                                <dd className="mt-1 text-[14px] font-semibold text-[#17252c] tabular-nums">
                                    {facility.asset_code}
                                </dd>
                            </div>

                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Gedung & Lokasi
                                </dt>
                                <dd className="mt-1 text-[13.5px] font-medium text-[#17252c]">
                                    {facility.building_code} ·{' '}
                                    {facility.building_name}
                                </dd>
                                <dd className="mt-0.5 text-[12px] text-[#566b72]">
                                    {facility.room_name} ({facility.room_floor})
                                </dd>
                            </div>

                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Kategori Kerusakan Default
                                </dt>
                                <dd className="mt-1.5">
                                    {facility.default_category_name ? (
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6e1e4] bg-white px-2.5 py-0.5 text-[12px] font-medium text-[#17252c]">
                                            <DamageCategoryIcon
                                                name={
                                                    facility.default_category_icon ??
                                                    'wrench'
                                                }
                                                className="h-3.5 w-3.5 text-[#176c74]"
                                            />
                                            <span>
                                                {facility.default_category_name}
                                            </span>
                                        </span>
                                    ) : (
                                        <span className="text-[13px] text-[#566b72]">
                                            Belum ditetapkan
                                        </span>
                                    )}
                                </dd>
                            </div>

                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Catatan Aset
                                </dt>
                                <dd className="mt-1 text-[13px] leading-relaxed text-[#374c54]">
                                    {facility.notes &&
                                    facility.notes.trim() !== ''
                                        ? facility.notes
                                        : 'Tidak ada catatan tambahan untuk fasilitas ini.'}
                                </dd>
                            </div>
                        </dl>
                    </BentoCard>

                    <BentoCard
                        title="Laporan Aktif pada Aset Ini"
                        subtitle={`${activeReports.length} tiket aktif sedang diproses`}
                        icon={<Wrench aria-hidden="true" className="h-4 w-4" />}
                    >
                        {role !== 'admin' && activeReports.length > 0 ? (
                            <div className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-[#dce8ea] bg-[#f4f9fa] p-3 text-[12px] text-[#475d64]">
                                <ShieldCheck
                                    aria-hidden="true"
                                    className="mt-0.5 h-4 w-4 shrink-0 text-[#176c74]"
                                />
                                <span>
                                    Demi privasi pelapor, identitas pelapor lain
                                    disamarkan dan Anda hanya dapat membuka
                                    detail tiket yang menjadi hak akses Anda.
                                </span>
                            </div>
                        ) : null}

                        {activeReports.length === 0 ? (
                            <div className="rounded-[16px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-5 py-8 text-center">
                                <Info
                                    aria-hidden="true"
                                    className="mx-auto h-7 w-7 text-[#176c74]"
                                />
                                <h3 className="mt-2.5 text-[14.5px] font-medium text-[#17252c]">
                                    Belum ada laporan aktif pada fasilitas ini
                                </h3>
                                <p className="mx-auto mt-1 max-w-md text-[12.5px] text-[#566b72]">
                                    Seluruh riwayat kerusakan sebelumnya telah
                                    selesai ditangani atau belum ada keluhan
                                    baru.
                                </p>
                                {role === 'pelapor' && facility.is_active ? (
                                    <div className="mt-4 flex justify-center">
                                        <Link
                                            href={`/reports/create?facility=${facility.id}`}
                                            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                        >
                                            <FilePlus2
                                                aria-hidden="true"
                                                className="h-4 w-4"
                                            />
                                            <span>
                                                Buat Laporan di Aset Ini
                                            </span>
                                        </Link>
                                    </div>
                                ) : null}
                            </div>
                        ) : (
                            <ul className="space-y-3">
                                {activeReports.map((report) => (
                                    <li
                                        key={report.id}
                                        className="rounded-[16px] border border-[#e3ecee] bg-[#f8fbfc] p-4"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-2.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="rounded-[8px] bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#176c74] tabular-nums ring-1 ring-[#dce6e9]">
                                                    {report.code}
                                                </span>
                                                <StatusBadge
                                                    status={report.status}
                                                />
                                                <PriorityBadge
                                                    priority={report.priority}
                                                />
                                                {report.is_overdue ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[10.5px] font-medium text-[#b91c1c]">
                                                        <Clock3
                                                            aria-hidden="true"
                                                            className="h-3 w-3"
                                                        />
                                                        <span>
                                                            Melewati SLA
                                                        </span>
                                                    </span>
                                                ) : null}
                                            </div>

                                            {report.created_at_human ? (
                                                <span className="text-[11px] text-[#566b72]">
                                                    {report.created_at_human}
                                                </span>
                                            ) : null}
                                        </div>

                                        <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-[#1a2c33]">
                                            {report.description}
                                        </p>

                                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#e8eff1] pt-3 text-[12px]">
                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#475d64]">
                                                <span>
                                                    Pelapor:{' '}
                                                    <strong className="font-medium text-[#17252c]">
                                                        {report.reporter_name}
                                                    </strong>
                                                </span>
                                                <span>
                                                    Teknisi:{' '}
                                                    <strong className="font-medium text-[#17252c]">
                                                        {report.assigned_technician_name ??
                                                            'Menunggu penugasan'}
                                                    </strong>
                                                </span>
                                                {report.sla_due_label ? (
                                                    <span className="tabular-nums">
                                                        Target SLA:{' '}
                                                        {report.sla_due_label}
                                                    </span>
                                                ) : null}
                                            </div>

                                            {report.can_open_report ? (
                                                <Link
                                                    href={`/reports/${report.id}`}
                                                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#183842] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[#1f4956] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                                >
                                                    <span>Buka Tiket</span>
                                                    <ArrowRight
                                                        aria-hidden="true"
                                                        className="h-3.5 w-3.5"
                                                    />
                                                </Link>
                                            ) : (
                                                <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#dce6e9] bg-white px-3 text-[11.5px] font-medium text-[#566b72]">
                                                    <Lock
                                                        aria-hidden="true"
                                                        className="h-3.5 w-3.5"
                                                    />
                                                    <span>
                                                        Ditangani oleh tim
                                                        teknis
                                                    </span>
                                                </span>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </BentoCard>
                </div>

                <div>
                    <BentoCard
                        title="Label QR Fasilitas"
                        subtitle="Pindai untuk akses cepat halaman aset atau pelaporan"
                        icon={<QrCode aria-hidden="true" className="h-4 w-4" />}
                    >
                        <QrCodeCard
                            assetCode={facility.asset_code}
                            facilityName={facility.name}
                            locationLabel={`${facility.building_code} · ${facility.room_name} (${facility.room_floor})`}
                            qrToken={facility.qr_token}
                            qrUrl={facility.qr_url}
                            showActions={role === 'admin'}
                        />
                    </BentoCard>
                </div>
            </section>

            <QrScannerModal open={scannerOpen} onOpenChange={setScannerOpen} />
        </RuangRawatShell>
    );
}
