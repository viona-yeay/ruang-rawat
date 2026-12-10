import { Link } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    ArrowRight,
    BarChart3,
    CheckCircle2,
    Clock3,
    Download,
    FileText,
    QrCode,
    ShieldAlert,
    Users,
    Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { DarkSpotlightCard } from '@/components/ruangrawat/dark-spotlight-card';
import { GlassKpiCard } from '@/components/ruangrawat/glass-kpi-card';
import { LiveStatusPill } from '@/components/ruangrawat/live-status-pill';
import { RadialGauge } from '@/components/ruangrawat/radial-gauge';
import { StatusBadge } from '@/components/ruangrawat/status-badge';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type { AdminDashboardProps, ReportPriority } from '@/types/ruangrawat';

type TimeframeKey = 'day' | 'week' | 'month';

const TIMEFRAME_LABELS: Record<TimeframeKey, string> = {
    day: 'Hari',
    week: 'Minggu',
    month: 'Bulan',
};

const PRIORITY_DOT_COLORS: Record<ReportPriority, string> = {
    rendah: '#19858d',
    sedang: '#e6ae57',
    tinggi: '#a288e3',
};

const GROUP_TILE_STYLES: Record<string, { bg: string; accent: string }> = {
    elektronik_listrik: { bg: 'bg-[#f4effc]', accent: 'text-[#6c4eb0]' },
    ac_air_gedung: { bg: 'bg-[#e9f8f6]', accent: 'text-[#1b7a73]' },
    jaringan_umum: { bg: 'bg-[#fdf5e9]', accent: 'text-[#9c631c]' },
};

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) {
        return 'TK';
    }

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminDashboard({
    stats,
    recentReports,
    urgentReport,
    completionRate,
    slaComplianceRate,
    pendingConfirmationCount,
    invalidFlagCount,
    todayIncomingCount,
    todayCompletedCount,
    technicianCapacity,
    statusBreakdown,
    trendSeries,
    flowSeries,
}: AdminDashboardProps) {
    const [timeframe, setTimeframe] = useState<TimeframeKey>('day');
    const [searchQuery, setSearchQuery] = useState('');

    const activeTrend = trendSeries[timeframe];
    const trendMax = Math.max(...activeTrend.map((point) => point.total), 1);
    const trendTotal = activeTrend.reduce((sum, point) => sum + point.total, 0);
    const peakPoint = activeTrend.reduce(
        (best, point) => (point.total > best.total ? point : best),
        activeTrend[0] ?? { label: '-', total: 0, dominant_priority: 'rendah' },
    );

    const flowMax = Math.max(
        ...flowSeries.flatMap((point) => [point.incoming, point.completed]),
        1,
    );

    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filteredRecentReports =
        normalizedQuery === ''
            ? recentReports
            : recentReports.filter((report) =>
                  [
                      report.code,
                      report.facility_name,
                      report.reporter_name ?? '',
                      report.assigned_technician_name ?? '',
                      report.status_label,
                  ]
                      .join(' ')
                      .toLowerCase()
                      .includes(normalizedQuery),
              );

    const capacityRatio =
        technicianCapacity.maxSlots > 0
            ? Math.min(
                  100,
                  Math.round(
                      (technicianCapacity.activeTasks /
                          technicianCapacity.maxSlots) *
                          100,
                  ),
              )
            : 0;

    const netDailyDiff = todayIncomingCount - todayCompletedCount;

    return (
        <RuangRawatShell
            title="Ringkasan Fasilitas Kampus"
            headerSearchPlaceholder="Cari tiket, pelapor, teknisi..."
            onSearch={setSearchQuery}
        >
            <section
                data-ui="hero-header"
                className="flex flex-col justify-between gap-4 md:flex-row md:items-end"
            >
                <div>
                    <LiveStatusPill />
                    <h1 className="mt-2.5 text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                        Ringkasan Fasilitas Kampus
                    </h1>
                    <p className="mt-1.5 text-[13px] font-normal text-white/85">
                        Pantau laporan kerusakan masuk, kepatuhan SLA, dan beban
                        tugas teknisi Unit Sarpras secara langsung.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <a
                        href="/reports/export?format=pdf"
                        download
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.22] bg-white/[0.14] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.22] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                    >
                        <Download
                            aria-hidden="true"
                            className="h-4 w-4 text-white/90"
                        />
                        <span>Ekspor PDF</span>
                    </a>

                    <Link
                        href="/admin/facilities"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.22] bg-white/[0.14] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.22] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                    >
                        <QrCode
                            aria-hidden="true"
                            className="h-4 w-4 text-white/90"
                        />
                        <span>Cek Fasilitas & QR</span>
                    </Link>

                    <Link
                        href="/reports"
                        className="inline-flex min-h-[44px] items-center gap-3 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                    >
                        <span>Laporan Masuk</span>
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                            <ArrowRight
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                            />
                        </span>
                    </Link>
                </div>
            </section>

            <section
                data-ui="kpi-strip"
                aria-label="Metrik operasional kampus"
                className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
            >
                <GlassKpiCard
                    label="Total Laporan"
                    value={stats.total}
                    unit="tiket"
                    icon={<FileText aria-hidden="true" className="h-4 w-4" />}
                    delta={`${todayIncomingCount} hari ini`}
                    deltaTone="positive"
                    sparkline={trendSeries.day.map((d) => Math.max(d.total, 1))}
                />

                <GlassKpiCard
                    label="Sedang Ditangani"
                    value={stats.diproses}
                    unit="aktif"
                    icon={<Wrench aria-hidden="true" className="h-4 w-4" />}
                    delta={`${technicianCapacity.activeTasks} slot`}
                    deltaTone="neutral"
                    sparkline={[30, 50, 45, Math.max(stats.diproses * 20, 25)]}
                />

                <GlassKpiCard
                    label="Menunggu Tindakan"
                    value={stats.menunggu_tindakan}
                    unit="triage"
                    icon={<Clock3 aria-hidden="true" className="h-4 w-4" />}
                    delta={`${pendingConfirmationCount} konfirmasi`}
                    deltaTone="neutral"
                    sparkline={[
                        20,
                        40,
                        35,
                        Math.max(stats.menunggu_tindakan * 20, 25),
                    ]}
                />

                <GlassKpiCard
                    label="Kritis & Lewat SLA"
                    value={String(stats.kritis_sla).padStart(2, '0')}
                    unit="terbuka"
                    icon={
                        <ShieldAlert aria-hidden="true" className="h-4 w-4" />
                    }
                    delta={
                        invalidFlagCount > 0
                            ? `${invalidFlagCount} temuan invalid`
                            : 'Pantau SLA'
                    }
                    deltaTone={stats.kritis_sla > 0 ? 'danger' : 'positive'}
                    sparkline={[
                        22,
                        34,
                        28,
                        Math.max(stats.kritis_sla * 22, 20),
                    ]}
                />
            </section>

            <section
                data-ui="bento-row-main"
                className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1.46fr_1fr_1fr]"
            >
                <BentoCard
                    title="Tren Laporan Kerusakan"
                    subtitle="Prioritas Rendah · Sedang · Tinggi"
                    icon={<Activity aria-hidden="true" className="h-4 w-4" />}
                    headerRight={
                        <div
                            role="tablist"
                            aria-label="Rentang waktu tren laporan"
                            className="inline-flex items-center rounded-full bg-[#f1f5f6] p-1"
                        >
                            {(
                                Object.keys(TIMEFRAME_LABELS) as TimeframeKey[]
                            ).map((key) => {
                                const selected = timeframe === key;

                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        role="tab"
                                        aria-selected={selected}
                                        onClick={() => setTimeframe(key)}
                                        className={cn(
                                            'min-h-[30px] rounded-full px-3 py-1 text-[11px] transition-colors',
                                            selected
                                                ? 'bg-[#183842] font-medium text-white shadow-xs'
                                                : 'font-normal text-[#4e636a] hover:text-[#183842]',
                                        )}
                                    >
                                        {TIMEFRAME_LABELS[key]}
                                    </button>
                                );
                            })}
                        </div>
                    }
                >
                    <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-[32px] leading-none font-normal tracking-[-0.02em] text-[#17252c] tabular-nums">
                            {trendTotal}
                        </span>
                        <span className="text-[12px] font-normal text-[#566b72]">
                            laporan pada periode{' '}
                            {TIMEFRAME_LABELS[timeframe].toLowerCase()}
                        </span>
                        <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#e4f6ee] px-2.5 py-0.5 text-[10.5px] font-medium text-[#1b8a5a]">
                            Puncak: {peakPoint.total} ({peakPoint.label})
                        </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px] text-[#4e636a]">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#17848c]" />
                            <span>Rendah</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#e8b05c]" />
                            <span>Sedang</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#a78bfa]" />
                            <span>Tinggi</span>
                        </span>
                    </div>

                    <div className="relative mt-5 pt-2">
                        <div className="flex items-stretch gap-3">
                            <div className="flex h-[144px] w-6 shrink-0 flex-col justify-between pb-5 text-right text-[10px] text-[#5c7178] tabular-nums">
                                <span>{trendMax}</span>
                                <span>{Math.ceil(trendMax / 2)}</span>
                                <span>0</span>
                            </div>

                            <div className="relative flex-1">
                                <div className="pointer-events-none absolute inset-x-0 top-1.5 bottom-5 flex flex-col justify-between">
                                    <div className="border-t border-dashed border-[#ebf0f2]" />
                                    <div className="border-t border-dashed border-[#ebf0f2]" />
                                    <div className="border-t border-[#e9eef0]" />
                                </div>

                                <div
                                    style={{
                                        gridTemplateColumns: `repeat(${Math.max(activeTrend.length, 1)}, minmax(0, 1fr))`,
                                    }}
                                    className="relative grid h-[144px] items-end gap-1.5"
                                >
                                    {activeTrend.map((point) => {
                                        const heightPct =
                                            point.total === 0
                                                ? 10
                                                : Math.max(
                                                      18,
                                                      Math.round(
                                                          (point.total /
                                                              trendMax) *
                                                              100,
                                                      ),
                                                  );
                                        const dotColor =
                                            PRIORITY_DOT_COLORS[
                                                point.dominant_priority
                                            ];
                                        const isPeak =
                                            point.label === peakPoint.label &&
                                            point.total > 0;

                                        return (
                                            <div
                                                key={point.label}
                                                className="flex h-full flex-col items-center justify-end"
                                            >
                                                <div className="flex h-[124px] w-full flex-col items-center justify-end">
                                                    <div
                                                        style={{
                                                            height: `${heightPct}%`,
                                                        }}
                                                        className="flex flex-col items-center"
                                                        title={`${point.label}: ${point.total} laporan`}
                                                    >
                                                        <span
                                                            style={{
                                                                backgroundColor:
                                                                    dotColor,
                                                            }}
                                                            className={cn(
                                                                'h-2.5 w-2.5 shrink-0 rounded-full',
                                                                isPeak
                                                                    ? 'ring-4 ring-[#137f88]/20'
                                                                    : '',
                                                            )}
                                                        />
                                                        <span
                                                            style={{
                                                                backgroundColor: `${dotColor}66`,
                                                            }}
                                                            className="w-[2px] flex-1"
                                                        />
                                                    </div>
                                                </div>
                                                <span
                                                    className={cn(
                                                        'mt-1.5 text-[9.5px] tabular-nums',
                                                        isPeak
                                                            ? 'font-semibold text-[#18343d]'
                                                            : 'text-[#5c7178]',
                                                    )}
                                                >
                                                    {point.label}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </BentoCard>

                <BentoCard
                    title="Tingkat Penyelesaian"
                    subtitle={`Dari ${stats.total} laporan tercatat`}
                    icon={
                        <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                    }
                >
                    <RadialGauge
                        percentage={completionRate}
                        caption="tuntas terverifikasi"
                        ariaLabel={`Tingkat penyelesaian ${completionRate} persen`}
                    />

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-[14px] bg-[#f5f8f9] px-3.5 py-3">
                        <div>
                            <div className="flex items-center gap-1.5 text-[10.5px] text-[#54686f]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#17878f]" />
                                <span>Tuntas</span>
                            </div>
                            <p className="mt-1 text-[15px] leading-none font-medium text-[#1a2c33] tabular-nums">
                                {statusBreakdown.find(
                                    (s) => s.status === 'selesai',
                                )?.count ?? 0}
                            </p>
                        </div>

                        <div>
                            <div className="flex items-center gap-1.5 text-[10.5px] text-[#54686f]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#e6a650]" />
                                <span>Proses</span>
                            </div>
                            <p className="mt-1 text-[15px] leading-none font-medium text-[#1a2c33] tabular-nums">
                                {stats.diproses}
                            </p>
                        </div>

                        <div>
                            <div className="flex items-center gap-1.5 text-[10.5px] text-[#54686f]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#df6c73]" />
                                <span>Kritis</span>
                            </div>
                            <p className="mt-1 text-[15px] leading-none font-medium text-[#1a2c33] tabular-nums">
                                {stats.kritis_sla}
                            </p>
                        </div>
                    </div>
                </BentoCard>

                <DarkSpotlightCard
                    title="Prioritas Kritis & Kapasitas"
                    subtitle="Triage mendesak & beban slot teknisi"
                    icon={
                        <AlertTriangle aria-hidden="true" className="h-4 w-4" />
                    }
                    badge={
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.18] bg-white/[0.13] px-2.5 py-1 text-[10.5px] font-normal text-white/95">
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'h-1.5 w-1.5 rounded-full',
                                    stats.kritis_sla > 0
                                        ? 'bg-[#f87171]'
                                        : 'bg-[#4ade80]',
                                )}
                            />
                            <span>Live</span>
                        </span>
                    }
                >
                    <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-[14px] border border-white/[0.12] bg-white/[0.09] p-3">
                            <p className="text-[19px] leading-none font-normal tracking-[-0.01em] text-white tabular-nums">
                                {pendingConfirmationCount}
                            </p>
                            <p className="mt-2 text-[10.5px] font-normal text-white/80">
                                Menunggu konfirmasi
                            </p>
                        </div>

                        <div className="rounded-[14px] border border-white/[0.12] bg-white/[0.09] p-3">
                            <p className="text-[19px] leading-none font-normal tracking-[-0.01em] text-white tabular-nums">
                                {invalidFlagCount}
                            </p>
                            <p className="mt-2 text-[10.5px] font-normal text-white/80">
                                Temuan invalid teknisi
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 space-y-3">
                        <div>
                            <div className="flex items-center justify-between text-[11px]">
                                <span className="text-white/90">
                                    Kapasitas Teknisi (4 slot/orang)
                                </span>
                                <span className="font-medium text-white tabular-nums">
                                    {technicianCapacity.activeTasks} /{' '}
                                    {technicianCapacity.maxSlots} slot
                                </span>
                            </div>
                            <div className="mt-1.5 h-[5px] w-full overflow-hidden rounded-full bg-white/[0.15]">
                                <div
                                    style={{ width: `${capacityRatio}%` }}
                                    className="h-full rounded-full bg-gradient-to-r from-[#5eead4] via-[#7dd3fc] to-[#c4b5fd]"
                                />
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between text-[11px]">
                                <span className="text-white/90">
                                    Kepatuhan SLA
                                </span>
                                <span className="font-medium text-white tabular-nums">
                                    {slaComplianceRate}%
                                </span>
                            </div>
                            <div className="mt-1.5 h-[5px] w-full overflow-hidden rounded-full bg-white/[0.15]">
                                <div
                                    style={{ width: `${slaComplianceRate}%` }}
                                    className="h-full rounded-full bg-gradient-to-r from-[#2dd4bf] to-[#5eead4]"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 rounded-[14px] bg-white px-3.5 py-2.5 text-[#1a2c33] shadow-sm">
                        {urgentReport ? (
                            <>
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <AlertTriangle
                                        aria-hidden="true"
                                        className="h-4 w-4 shrink-0 text-[#d85a5a]"
                                    />
                                    <div className="min-w-0">
                                        <p className="truncate text-[11.5px] leading-tight font-medium text-[#1a2c33]">
                                            {urgentReport.is_invalid_flagged
                                                ? `Temuan Invalid: ${urgentReport.code}`
                                                : `${urgentReport.code} · ${urgentReport.facility_name}`}
                                        </p>
                                        <p className="mt-0.5 truncate text-[10px] text-[#566b72]">
                                            {urgentReport.is_overdue
                                                ? 'Melewati batas SLA'
                                                : `Prioritas ${urgentReport.priority_label}`}
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href={`/reports/${urgentReport.id}`}
                                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full bg-[#183842] px-3 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#1f4956]"
                                >
                                    <span>Tinjau</span>
                                    <ArrowRight
                                        aria-hidden="true"
                                        className="h-3 w-3"
                                    />
                                </Link>
                            </>
                        ) : (
                            <>
                                <p className="text-[11.5px] font-medium text-[#1a2c33]">
                                    Semua laporan dalam batas SLA aman.
                                </p>
                                <Link
                                    href="/reports"
                                    className="inline-flex min-h-[34px] shrink-0 items-center rounded-full bg-[#183842] px-3 py-1.5 text-[11px] font-medium text-white"
                                >
                                    Lihat
                                </Link>
                            </>
                        )}
                    </div>
                </DarkSpotlightCard>
            </section>

            <section
                data-ui="bento-row-bottom"
                className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3"
            >
                <BentoCard
                    title="Distribusi Status Laporan"
                    subtitle="Proporsi status operasional kampus"
                    icon={<FileText aria-hidden="true" className="h-4 w-4" />}
                    footer={
                        <div className="grid grid-cols-3 gap-2 rounded-[14px] bg-[#f5f8f9] px-3 py-2.5">
                            <div>
                                <p className="text-[13px] leading-none font-medium text-[#1a2c33] tabular-nums">
                                    {todayIncomingCount}
                                </p>
                                <p className="mt-1 text-[10px] text-[#54686f]">
                                    Masuk hari ini
                                </p>
                            </div>
                            <div>
                                <p className="text-[13px] leading-none font-medium text-[#1a2c33] tabular-nums">
                                    {todayCompletedCount}
                                </p>
                                <p className="mt-1 text-[10px] text-[#54686f]">
                                    Selesai hari ini
                                </p>
                            </div>
                            <div>
                                <p className="text-[13px] leading-none font-medium text-[#1a2c33] tabular-nums">
                                    {netDailyDiff >= 0
                                        ? `+${netDailyDiff}`
                                        : netDailyDiff}
                                </p>
                                <p className="mt-1 text-[10px] text-[#54686f]">
                                    Selisih antrean
                                </p>
                            </div>
                        </div>
                    }
                >
                    <div className="flex items-baseline gap-2">
                        <span className="text-[32px] leading-none font-normal tracking-[-0.02em] text-[#17252c] tabular-nums">
                            {stats.total}
                        </span>
                        <span className="text-[12px] font-normal text-[#566b72]">
                            total laporan
                        </span>
                    </div>

                    {statusBreakdown.length === 0 ? (
                        <p className="mt-4 text-[12px] text-[#566b72]">
                            Belum ada laporan terdaftar.
                        </p>
                    ) : (
                        <>
                            <div
                                className="mt-4 flex h-2.5 w-full items-center gap-1 overflow-hidden rounded-full bg-[#eef3f5]"
                                role="img"
                                aria-label="Bar distribusi status laporan"
                            >
                                {statusBreakdown.map((item) => (
                                    <div
                                        key={item.status}
                                        style={{
                                            width: `${Math.max(item.percentage, 5)}%`,
                                            backgroundColor: item.color,
                                        }}
                                        className="h-full rounded-full"
                                        title={`${item.label}: ${item.count}`}
                                    />
                                ))}
                            </div>

                            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                                {statusBreakdown.slice(0, 6).map((item) => (
                                    <div key={item.status}>
                                        <div className="flex items-center gap-1.5 text-[10.5px] text-[#54686f]">
                                            <span
                                                style={{
                                                    backgroundColor: item.color,
                                                }}
                                                className="h-1.5 w-1.5 rounded-full"
                                            />
                                            <span className="truncate">
                                                {item.label}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-[14px] leading-none font-medium text-[#1a2c33] tabular-nums">
                                            {item.count}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </BentoCard>

                <BentoCard
                    title="Teknisi Bertugas"
                    subtitle={`${technicianCapacity.technicians.length} teknisi aktif di lapangan`}
                    icon={<Users aria-hidden="true" className="h-4 w-4" />}
                    headerRight={
                        <div
                            className="flex items-center -space-x-2"
                            aria-label="Avatar teknisi aktif"
                        >
                            {technicianCapacity.technicians
                                .slice(0, 3)
                                .map((tech) => (
                                    <span
                                        key={tech.id}
                                        className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#d5e3e8] text-[9.5px] font-semibold text-[#1b3942]"
                                    >
                                        {tech.avatar_url ? (
                                            <img
                                                src={tech.avatar_url}
                                                alt={tech.name}
                                                width={28}
                                                height={28}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            getInitials(tech.name)
                                        )}
                                    </span>
                                ))}
                            {technicianCapacity.technicians.length > 3 ? (
                                <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#173640] text-[9.5px] font-medium text-white tabular-nums">
                                    +{technicianCapacity.technicians.length - 3}
                                </span>
                            ) : null}
                        </div>
                    }
                >
                    <div className="grid grid-cols-3 gap-2">
                        {technicianCapacity.groups.map((group) => {
                            const style = GROUP_TILE_STYLES[group.key] ?? {
                                bg: 'bg-[#f4f7f8]',
                                accent: 'text-[#1a2c33]',
                            };

                            return (
                                <div
                                    key={group.key}
                                    className={cn(
                                        'rounded-[14px] px-2.5 py-2.5',
                                        style.bg,
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'block truncate text-[10px] font-medium',
                                            style.accent,
                                        )}
                                    >
                                        {group.label}
                                    </span>
                                    <p className="mt-1.5 text-[20px] leading-none font-normal text-[#1a2c33] tabular-nums">
                                        {group.count}
                                    </p>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-3.5 space-y-2">
                        {technicianCapacity.technicians.length === 0 ? (
                            <p className="rounded-[14px] bg-[#f6f8f9] px-3 py-3 text-[12px] text-[#566b72]">
                                Belum ada akun teknisi aktif terdaftar.
                            </p>
                        ) : (
                            technicianCapacity.technicians
                                .slice(0, 3)
                                .map((tech) => (
                                    <div
                                        key={tech.id}
                                        className="flex items-center justify-between gap-2 rounded-[14px] bg-[#f6f8f9] px-3 py-2"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-[12.5px] leading-tight font-medium text-[#1a2c33]">
                                                {tech.name}
                                            </p>
                                            <p className="mt-0.5 truncate text-[10.5px] text-[#566b72]">
                                                {tech.specialty_label ?? 'Umum'}
                                            </p>
                                        </div>
                                        <span
                                            className={cn(
                                                'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium whitespace-nowrap',
                                                tech.load_status === 'tersedia'
                                                    ? 'bg-[#e4f6ee] text-[#1b8a5a]'
                                                    : tech.load_status ===
                                                        'aktif'
                                                      ? 'bg-[#fef2e4] text-[#9a4a12]'
                                                      : 'bg-[#fee2e2] text-[#b91c1c]',
                                            )}
                                        >
                                            {tech.load_label}
                                        </span>
                                    </div>
                                ))
                        )}
                    </div>
                </BentoCard>

                <BentoCard
                    title="Arus Penanganan Laporan"
                    subtitle="Laporan masuk vs selesai (5 hari terakhir)"
                    icon={<BarChart3 aria-hidden="true" className="h-4 w-4" />}
                >
                    <div className="flex items-center gap-4 text-[11px] text-[#4e636a]">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-[3px] bg-[#15848c]" />
                            <span>Laporan Masuk</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-[3px] bg-[#a68ee8]" />
                            <span>Laporan Selesai</span>
                        </span>
                    </div>

                    <div className="mt-5 flex items-stretch gap-3">
                        <div className="flex h-[132px] w-6 shrink-0 flex-col justify-between pb-5 text-right text-[10px] text-[#5c7178] tabular-nums">
                            <span>{flowMax}</span>
                            <span>{Math.ceil(flowMax / 2)}</span>
                            <span>0</span>
                        </div>

                        <div className="relative flex-1">
                            <div className="pointer-events-none absolute inset-x-0 top-1.5 bottom-5 flex flex-col justify-between">
                                <div className="border-t border-dashed border-[#ebf0f2]" />
                                <div className="border-t border-dashed border-[#ebf0f2]" />
                                <div className="border-t border-[#e9eef0]" />
                            </div>

                            <div className="relative grid h-[132px] grid-cols-5 items-end gap-2">
                                {flowSeries.map((point, index) => {
                                    const inPct =
                                        point.incoming === 0
                                            ? 8
                                            : Math.max(
                                                  16,
                                                  Math.round(
                                                      (point.incoming /
                                                          flowMax) *
                                                          100,
                                                  ),
                                              );
                                    const outPct =
                                        point.completed === 0
                                            ? 8
                                            : Math.max(
                                                  16,
                                                  Math.round(
                                                      (point.completed /
                                                          flowMax) *
                                                          100,
                                                  ),
                                              );
                                    const isLatest =
                                        index === flowSeries.length - 1;

                                    return (
                                        <div
                                            key={point.label}
                                            className="flex h-full flex-col items-center justify-end"
                                        >
                                            <div className="flex h-[112px] items-end gap-1">
                                                <span
                                                    style={{
                                                        height: `${inPct}%`,
                                                    }}
                                                    className={cn(
                                                        'w-3 rounded-[4px]',
                                                        isLatest
                                                            ? 'bg-[#15848c]'
                                                            : 'bg-[#cbe0df]',
                                                    )}
                                                    title={`${point.label} masuk: ${point.incoming}`}
                                                />
                                                <span
                                                    style={{
                                                        height: `${outPct}%`,
                                                    }}
                                                    className={cn(
                                                        'w-3 rounded-[4px]',
                                                        isLatest
                                                            ? 'bg-[#a68ee8]'
                                                            : 'bg-[#e3ddf7]',
                                                    )}
                                                    title={`${point.label} selesai: ${point.completed}`}
                                                />
                                            </div>
                                            <span className="mt-1.5 text-[9.5px] text-[#5c7178] tabular-nums">
                                                {point.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {filteredRecentReports.length > 0 ? (
                        <div className="mt-4 border-t border-[#edf2f4] pt-3">
                            <div className="flex items-center justify-between text-[11.5px]">
                                <span className="font-medium text-[#1a2c33]">
                                    Tiket Terbaru (
                                    {filteredRecentReports.length})
                                </span>
                                <Link
                                    href="/reports"
                                    className="font-medium text-[#176c74] hover:underline"
                                >
                                    Buka Daftar
                                </Link>
                            </div>
                            <div className="mt-2 flex items-center justify-between gap-2 rounded-[12px] bg-[#f6f8f9] px-3 py-2">
                                <div className="min-w-0">
                                    <p className="truncate text-[12px] font-medium text-[#1a2c33]">
                                        {filteredRecentReports[0].code} ·{' '}
                                        {filteredRecentReports[0].facility_name}
                                    </p>
                                    <p className="truncate text-[10.5px] text-[#566b72]">
                                        Pelapor:{' '}
                                        {filteredRecentReports[0]
                                            .reporter_name ?? '-'}
                                    </p>
                                </div>
                                <StatusBadge
                                    status={filteredRecentReports[0].status}
                                />
                            </div>
                        </div>
                    ) : normalizedQuery !== '' ? (
                        <div className="mt-4 rounded-[12px] bg-[#f6f8f9] px-3 py-2.5 text-[11.5px] text-[#566b72]">
                            Tidak ada tiket terbaru yang cocok dengan "
                            {searchQuery}".
                        </div>
                    ) : null}
                </BentoCard>
            </section>
        </RuangRawatShell>
    );
}
