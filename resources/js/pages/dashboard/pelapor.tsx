import { Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    Clock3,
    Eye,
    FilePlus2,
    FileText,
    QrCode,
    Star,
    Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { DarkSpotlightCard } from '@/components/ruangrawat/dark-spotlight-card';
import { GlassKpiCard } from '@/components/ruangrawat/glass-kpi-card';
import { LiveStatusPill } from '@/components/ruangrawat/live-status-pill';
import { PriorityBadge } from '@/components/ruangrawat/priority-badge';
import { StatusBadge } from '@/components/ruangrawat/status-badge';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type {
    PelaporDashboardProps,
    ReportStatus,
    SharedPageProps,
} from '@/types/ruangrawat';

const SPOTLIGHT_STAGES: Array<{
    key: string;
    label: string;
    statuses: ReportStatus[];
}> = [
    { key: 'menunggu', label: 'Menunggu', statuses: ['menunggu'] },
    { key: 'ditugaskan', label: 'Ditugaskan', statuses: ['ditugaskan'] },
    {
        key: 'diproses',
        label: 'Diperbaiki',
        statuses: ['dalam_perbaikan', 'tertunda', 'menunggu_konfirmasi'],
    },
    { key: 'selesai', label: 'Selesai', statuses: ['selesai'] },
];

function resolveStageIndex(status: ReportStatus): number {
    const idx = SPOTLIGHT_STAGES.findIndex((stage) =>
        stage.statuses.includes(status),
    );

    return idx === -1 ? 0 : idx;
}

export default function PelaporDashboard({
    stats,
    recentReports,
    spotlightReport,
    watchedReports,
    popularFacilities,
    statusSummary,
}: PelaporDashboardProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const userName = auth.user?.name ?? 'Pelapor';
    const [searchQuery, setSearchQuery] = useState('');

    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filteredReports =
        normalizedQuery === ''
            ? recentReports
            : recentReports.filter((report) =>
                  [
                      report.code,
                      report.facility_name,
                      report.location_detail,
                      report.assigned_technician_name ?? '',
                      report.status_label,
                  ]
                      .join(' ')
                      .toLowerCase()
                      .includes(normalizedQuery),
              );

    const spotlightStageIndex = spotlightReport
        ? resolveStageIndex(spotlightReport.status)
        : 0;

    return (
        <RuangRawatShell
            title="Portal Pelapor Kampus"
            headerSearchPlaceholder="Cari kode tiket, fasilitas, lokasi..."
            onSearch={setSearchQuery}
        >
            <section
                data-ui="hero-header"
                className="flex flex-col justify-between gap-4 md:flex-row md:items-end"
            >
                <div>
                    <LiveStatusPill />
                    <h1 className="mt-2.5 text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                        Portal Pelapor Kampus
                    </h1>
                    <p className="mt-1.5 text-[13px] font-normal text-white/85">
                        Selamat datang, {userName}. Pantau progres laporan
                        kerusakan fasilitas kampus secara langsung.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                        href="/facilities"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.22] bg-white/[0.14] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.22] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                    >
                        <QrCode
                            aria-hidden="true"
                            className="h-4 w-4 text-white/90"
                        />
                        <span>Scan QR Fasilitas</span>
                    </Link>

                    <Link
                        href="/reports/create"
                        className="inline-flex min-h-[44px] items-center gap-3 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                    >
                        <span>Buat Laporan</span>
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                            <FilePlus2
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                            />
                        </span>
                    </Link>
                </div>
            </section>

            <section
                data-ui="kpi-strip"
                aria-label="Ringkasan laporan saya"
                className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
            >
                <GlassKpiCard
                    label="Total Laporan Saya"
                    value={stats.total}
                    unit="tiket"
                    icon={<FileText aria-hidden="true" className="h-4 w-4" />}
                    delta="Riwayat akun"
                    sparkline={[
                        Math.max(stats.menunggu, 1),
                        Math.max(stats.diproses, 1),
                        Math.max(stats.selesai, 1),
                        Math.max(stats.total, 1),
                    ]}
                />

                <GlassKpiCard
                    label="Menunggu Admin"
                    value={stats.menunggu}
                    unit="antrean"
                    icon={<Clock3 aria-hidden="true" className="h-4 w-4" />}
                    delta={stats.menunggu > 0 ? 'Perlu tinjauan' : 'Kosong'}
                    deltaTone={stats.menunggu > 0 ? 'neutral' : 'positive'}
                    sparkline={[25, 45, 35, Math.max(stats.menunggu * 25, 20)]}
                />

                <GlassKpiCard
                    label="Sedang Diperbaiki"
                    value={stats.diproses}
                    unit="aktif"
                    icon={<Wrench aria-hidden="true" className="h-4 w-4" />}
                    delta={stats.diproses > 0 ? 'Ditangani' : 'Stabil'}
                    deltaTone="positive"
                    sparkline={[30, 50, 65, Math.max(stats.diproses * 25, 20)]}
                />

                <GlassKpiCard
                    label="Selesai"
                    value={stats.selesai}
                    unit="tuntas"
                    icon={
                        <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                    }
                    delta={
                        statusSummary.unratedCount > 0
                            ? `${statusSummary.unratedCount} belum dinilai`
                            : 'Terverifikasi'
                    }
                    deltaTone={
                        statusSummary.unratedCount > 0 ? 'danger' : 'positive'
                    }
                    sparkline={[20, 40, 70, Math.max(stats.selesai * 25, 20)]}
                />
            </section>

            <section
                data-ui="bento-row-main"
                className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1.46fr_1fr]"
            >
                <BentoCard
                    title="Laporan Aktif Saya"
                    subtitle="Pembaruan status dan penugasan teknisi terbaru"
                    icon={<FileText aria-hidden="true" className="h-4 w-4" />}
                    headerRight={
                        <Link
                            href="/reports"
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#f1f5f6] px-3.5 py-1.5 text-[11.5px] font-medium text-[#183842] transition-colors hover:bg-[#e5ecef]"
                        >
                            <span>Semua Laporan</span>
                            <ArrowRight
                                aria-hidden="true"
                                className="h-3 w-3"
                            />
                        </Link>
                    }
                >
                    {filteredReports.length === 0 ? (
                        <div className="rounded-[16px] border border-dashed border-[#d9e4e7] bg-[#f8fbfc] px-4 py-8 text-center">
                            <p className="text-[13.5px] font-medium text-[#1a2c33]">
                                {normalizedQuery !== ''
                                    ? `Tidak ada laporan yang cocok dengan "${searchQuery}".`
                                    : 'Anda belum mengirim laporan kerusakan fasilitas.'}
                            </p>
                            <p className="mt-1 text-[12px] text-[#566b72]">
                                {normalizedQuery !== ''
                                    ? 'Ubah kata kunci pencarian atau tampilkan semua laporan Anda.'
                                    : 'Laporkan fasilitas yang rusak atau pindai QR pada aset di sekitar kampus.'}
                            </p>
                            <div className="mt-4 flex justify-center">
                                {normalizedQuery !== '' ? (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        className="inline-flex min-h-[40px] items-center rounded-full bg-[#183842] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        Reset Pencarian
                                    </button>
                                ) : (
                                    <Link
                                        href="/reports/create"
                                        className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#183842] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        <FilePlus2
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5"
                                        />
                                        <span>Buat Laporan Pertama</span>
                                    </Link>
                                )}
                            </div>
                        </div>
                    ) : (
                        <ul className="space-y-2.5">
                            {filteredReports.map((report) => (
                                <li
                                    key={report.id}
                                    className="flex flex-col justify-between gap-3 rounded-[16px] bg-[#f6f8f9] p-3.5 sm:flex-row sm:items-center"
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-[11px] font-semibold text-[#176c74] tabular-nums">
                                                {report.code}
                                            </span>
                                            <StatusBadge
                                                status={report.status}
                                            />
                                            <PriorityBadge
                                                priority={report.priority}
                                            />
                                        </div>

                                        <p className="mt-1.5 truncate text-[13.5px] font-medium text-[#1a2c33]">
                                            {report.facility_name}
                                        </p>
                                        <p className="mt-0.5 truncate text-[11.5px] text-[#566b72]">
                                            {report.location_detail}
                                            {report.created_at_human
                                                ? ` · ${report.created_at_human}`
                                                : ''}
                                        </p>
                                    </div>

                                    <div className="flex shrink-0 items-center justify-between gap-2.5 sm:flex-col sm:items-end">
                                        <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#1a2c33] shadow-2xs">
                                            {report.assigned_technician_name
                                                ? `Teknisi: ${report.assigned_technician_name}`
                                                : 'Menunggu penugasan'}
                                        </span>

                                        <Link
                                            href={`/reports/${report.id}`}
                                            className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-white px-3 py-1 text-[11.5px] font-medium text-[#183842] shadow-2xs transition-colors hover:bg-[#eaf6f6]"
                                        >
                                            <span>Detail</span>
                                            <ArrowRight
                                                aria-hidden="true"
                                                className="h-3 w-3"
                                            />
                                        </Link>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </BentoCard>

                <DarkSpotlightCard
                    title="Pantauan Tiket Terkini"
                    subtitle="Progres penanganan laporan utama Anda"
                    icon={<Wrench aria-hidden="true" className="h-4 w-4" />}
                    badge={
                        spotlightReport ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.18] bg-white/[0.13] px-2.5 py-1 text-[10.5px] font-normal text-white/95">
                                <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 rounded-full bg-[#4ade80]"
                                />
                                <span>{spotlightReport.status_label}</span>
                            </span>
                        ) : null
                    }
                >
                    {spotlightReport ? (
                        <div className="flex flex-1 flex-col justify-between gap-4">
                            <div>
                                <div className="rounded-[14px] border border-white/[0.12] bg-white/[0.09] p-3.5">
                                    <p className="text-[11px] font-medium text-white/75 tabular-nums">
                                        {spotlightReport.code} ·{' '}
                                        {spotlightReport.facility_asset_code}
                                    </p>
                                    <p className="mt-1 text-[16px] leading-snug font-medium text-white">
                                        {spotlightReport.facility_name}
                                    </p>
                                    <p className="mt-1 line-clamp-2 text-[12px] text-white/80">
                                        {spotlightReport.description}
                                    </p>
                                </div>

                                <div className="mt-4">
                                    <div className="flex items-center justify-between text-[11px] text-white/85">
                                        <span>Tahapan Penanganan</span>
                                        <span className="font-medium tabular-nums">
                                            Tahap {spotlightStageIndex + 1} dari{' '}
                                            {SPOTLIGHT_STAGES.length}
                                        </span>
                                    </div>
                                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                                        {SPOTLIGHT_STAGES.map((stage, idx) => {
                                            const active =
                                                idx <= spotlightStageIndex;

                                            return (
                                                <div
                                                    key={stage.key}
                                                    className="flex flex-col gap-1.5"
                                                >
                                                    <div
                                                        className={cn(
                                                            'h-1.5 rounded-full',
                                                            active
                                                                ? 'bg-gradient-to-r from-[#5eead4] to-[#7dd3fc]'
                                                                : 'bg-white/[0.16]',
                                                        )}
                                                    />
                                                    <span
                                                        className={cn(
                                                            'text-[10px]',
                                                            active
                                                                ? 'font-medium text-white'
                                                                : 'text-white/65',
                                                        )}
                                                    >
                                                        {stage.label}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 rounded-[14px] bg-white px-3.5 py-2.5 text-[#1a2c33] shadow-sm">
                                <div className="min-w-0">
                                    <p className="truncate text-[12px] font-medium text-[#1a2c33]">
                                        {spotlightReport.assigned_technician_name
                                            ? `Teknisi: ${spotlightReport.assigned_technician_name}`
                                            : 'Menunggu penugasan Admin'}
                                    </p>
                                    <p className="mt-0.5 truncate text-[10.5px] text-[#566b72]">
                                        {spotlightReport.sla_due_label
                                            ? `Target SLA: ${spotlightReport.sla_due_label}`
                                            : spotlightReport.location_detail}
                                    </p>
                                </div>
                                <Link
                                    href={`/reports/${spotlightReport.id}`}
                                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-[#183842] px-3 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#1f4956]"
                                >
                                    <span>Pantau</span>
                                    <ArrowRight
                                        aria-hidden="true"
                                        className="h-3 w-3"
                                    />
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-1 flex-col justify-between gap-4">
                            <div className="rounded-[14px] border border-white/[0.12] bg-white/[0.09] p-4">
                                <p className="text-[13.5px] font-medium text-white">
                                    Belum ada tiket aktif untuk dipantau
                                </p>
                                <p className="mt-1 text-[12px] text-white/80">
                                    Buat laporan baru atau ikuti laporan
                                    fasilitas yang sudah ada agar Anda
                                    mendapatkan pembaruan langsung.
                                </p>
                            </div>

                            <div className="flex items-center justify-between gap-2 rounded-[14px] bg-white px-3.5 py-2.5 text-[#1a2c33]">
                                <span className="text-[12px] font-medium">
                                    Temukan kerusakan fasilitas?
                                </span>
                                <Link
                                    href="/reports/create"
                                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-[#183842] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#1f4956]"
                                >
                                    <span>Lapor Sekarang</span>
                                </Link>
                            </div>
                        </div>
                    )}
                </DarkSpotlightCard>
            </section>

            <section
                data-ui="bento-row-bottom"
                className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3"
            >
                <BentoCard
                    title="Laporan yang Saya Ikuti"
                    subtitle="Tiket fasilitas bersama yang Anda pantau"
                    icon={<Eye aria-hidden="true" className="h-4 w-4" />}
                >
                    {watchedReports.length === 0 ? (
                        <div className="rounded-[14px] bg-[#f5f8f9] p-4">
                            <p className="text-[12.5px] font-medium text-[#1a2c33]">
                                Belum ada laporan yang diikuti
                            </p>
                            <p className="mt-1 text-[11.5px] text-[#566b72]">
                                Saat Anda memilih fasilitas yang sudah memiliki
                                tiket aktif, Anda dapat menekan Ikuti Laporan
                                untuk menerima pembaruan.
                            </p>
                        </div>
                    ) : (
                        <ul className="space-y-2">
                            {watchedReports.map((report) => (
                                <li
                                    key={report.id}
                                    className="flex items-center justify-between gap-2 rounded-[14px] bg-[#f6f8f9] px-3 py-2.5"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-[12.5px] font-medium text-[#1a2c33]">
                                            {report.facility_name}
                                        </p>
                                        <p className="mt-0.5 truncate text-[11px] text-[#566b72]">
                                            {report.code} ·{' '}
                                            {report.reporter_name ??
                                                'Pelapor Terdaftar'}
                                        </p>
                                    </div>
                                    <StatusBadge status={report.status} />
                                </li>
                            ))}
                        </ul>
                    )}
                </BentoCard>

                <BentoCard
                    title="Akses Cepat Fasilitas"
                    subtitle="Shortcut pelaporan aset kampus terdaftar"
                    icon={<QrCode aria-hidden="true" className="h-4 w-4" />}
                >
                    {popularFacilities.length === 0 ? (
                        <div className="rounded-[14px] bg-[#f5f8f9] p-4 text-[12px] text-[#566b72]">
                            Belum ada fasilitas aktif yang terdaftar.
                        </div>
                    ) : (
                        <ul className="space-y-2">
                            {popularFacilities.map((facility) => (
                                <li
                                    key={facility.id}
                                    className="flex items-center justify-between gap-2 rounded-[14px] bg-[#f6f8f9] px-3 py-2.5"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-[12.5px] font-medium text-[#1a2c33]">
                                            {facility.name}
                                        </p>
                                        <p className="mt-0.5 truncate text-[11px] text-[#566b72]">
                                            {facility.asset_code} ·{' '}
                                            {facility.location}
                                        </p>
                                    </div>
                                    <Link
                                        href={`/reports/create?facility=${facility.id}`}
                                        className="inline-flex min-h-[34px] shrink-0 items-center rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#176c74] shadow-2xs transition-colors hover:bg-[#eaf6f6]"
                                    >
                                        Lapor
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </BentoCard>

                <BentoCard
                    title="Ringkasan Riwayat & Rating"
                    subtitle="Proporsi status laporan Anda"
                    icon={<Star aria-hidden="true" className="h-4 w-4" />}
                >
                    {statusSummary.breakdown.length === 0 ? (
                        <div className="rounded-[14px] bg-[#f5f8f9] p-4 text-[12px] text-[#566b72]">
                            Statistik status akan tampil setelah Anda mengirim
                            laporan pertama.
                        </div>
                    ) : (
                        <>
                            <div
                                className="flex h-2.5 w-full items-center gap-1 overflow-hidden rounded-full bg-[#eef3f5]"
                                role="img"
                                aria-label="Proporsi status laporan saya"
                            >
                                {statusSummary.breakdown.map((item) => (
                                    <div
                                        key={item.status}
                                        style={{
                                            width: `${Math.max(item.percentage, 6)}%`,
                                            backgroundColor: item.color,
                                        }}
                                        className="h-full rounded-full"
                                        title={`${item.label}: ${item.count}`}
                                    />
                                ))}
                            </div>

                            <ul className="mt-4 space-y-2">
                                {statusSummary.breakdown.map((item) => (
                                    <li
                                        key={item.status}
                                        className="flex items-center justify-between text-[12px]"
                                    >
                                        <span className="inline-flex items-center gap-2 text-[#475d64]">
                                            <span
                                                aria-hidden="true"
                                                style={{
                                                    backgroundColor: item.color,
                                                }}
                                                className="h-2 w-2 rounded-full"
                                            />
                                            <span>{item.label}</span>
                                        </span>
                                        <span className="font-medium text-[#1a2c33] tabular-nums">
                                            {item.count} ({item.percentage}%)
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}

                    {statusSummary.unratedCount > 0 ? (
                        <div className="mt-4 flex items-center justify-between gap-2 rounded-[14px] bg-[#fff7ed] px-3.5 py-2.5 text-[#9a3412]">
                            <span className="text-[11.5px] font-medium">
                                {statusSummary.unratedCount} laporan selesai
                                menunggu ulasan Anda.
                            </span>
                            <Link
                                href={
                                    statusSummary.firstUnratedReportId
                                        ? `/reports/${statusSummary.firstUnratedReportId}`
                                        : '/reports'
                                }
                                className="shrink-0 text-[11px] font-semibold underline"
                            >
                                Beri Nilai
                            </Link>
                        </div>
                    ) : null}
                </BentoCard>
            </section>
        </RuangRawatShell>
    );
}
