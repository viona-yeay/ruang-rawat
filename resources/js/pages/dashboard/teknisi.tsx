import { Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    ClipboardList,
    Clock3,
    History,
    PauseCircle,
    Star,
    Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { DarkSpotlightCard } from '@/components/ruangrawat/dark-spotlight-card';
import { GlassKpiCard } from '@/components/ruangrawat/glass-kpi-card';
import { LiveStatusPill } from '@/components/ruangrawat/live-status-pill';
import { PriorityBadge } from '@/components/ruangrawat/priority-badge';
import { RadialGauge } from '@/components/ruangrawat/radial-gauge';
import { StatusBadge } from '@/components/ruangrawat/status-badge';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import type {
    SharedPageProps,
    TeknisiDashboardProps,
} from '@/types/ruangrawat';

export default function TeknisiDashboard({
    stats,
    assignedTasks,
    urgentTask,
    slaPerformance,
    categoryBreakdown,
    todayLogs,
    recentRatings,
}: TeknisiDashboardProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const user = auth.user;
    const [searchQuery, setSearchQuery] = useState('');

    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filteredTasks =
        normalizedQuery === ''
            ? assignedTasks
            : assignedTasks.filter((task) =>
                  [
                      task.code,
                      task.facility_name,
                      task.location_detail,
                      task.status_label,
                      task.priority_label,
                  ]
                      .join(' ')
                      .toLowerCase()
                      .includes(normalizedQuery),
              );

    return (
        <RuangRawatShell
            title="Ruang Kerja Teknisi"
            headerSearchPlaceholder="Cari kode tugas, fasilitas, lokasi..."
            onSearch={setSearchQuery}
        >
            <section
                data-ui="hero-header"
                className="flex flex-col justify-between gap-4 md:flex-row md:items-end"
            >
                <div>
                    <LiveStatusPill />
                    <h1 className="mt-2.5 text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                        Ruang Kerja Teknisi
                    </h1>
                    <p className="mt-1.5 text-[13px] font-normal text-white/85">
                        {user?.name ?? 'Teknisi'} · Bidang{' '}
                        {user?.specialty_label ?? 'Pemeliharaan Umum'}. Kelola
                        antrean tugas prioritas dan batas waktu SLA Anda.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                        href="/technician/history"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.22] bg-white/[0.14] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.22] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                    >
                        <History
                            aria-hidden="true"
                            className="h-4 w-4 text-white/90"
                        />
                        <span>Riwayat Selesai</span>
                    </Link>

                    <Link
                        href="/technician/tasks"
                        className="inline-flex min-h-[44px] items-center gap-3 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                    >
                        <span>Buka Tugas Saya</span>
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                            <Wrench
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                            />
                        </span>
                    </Link>
                </div>
            </section>

            <section
                data-ui="kpi-strip"
                aria-label="Metrik tugas teknisi"
                className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
            >
                <GlassKpiCard
                    label="Tugas Aktif Saya"
                    value={stats.aktif}
                    unit="tugas"
                    icon={<Wrench aria-hidden="true" className="h-4 w-4" />}
                    delta={stats.aktif > 0 ? 'Dalam antrean' : 'Kosong'}
                    sparkline={[20, 35, 50, Math.max(stats.aktif * 25, 20)]}
                />

                <GlassKpiCard
                    label="Perlu Dimulai"
                    value={stats.perlu_dimulai}
                    unit="baru"
                    icon={<Clock3 aria-hidden="true" className="h-4 w-4" />}
                    delta={
                        stats.perlu_dimulai > 0
                            ? 'Siap dikerjakan'
                            : 'Sudah jalan'
                    }
                    deltaTone={stats.perlu_dimulai > 0 ? 'danger' : 'positive'}
                    sparkline={[
                        20,
                        40,
                        30,
                        Math.max(stats.perlu_dimulai * 25, 20),
                    ]}
                />

                <GlassKpiCard
                    label="Tertunda"
                    value={stats.tertunda}
                    unit="kendala"
                    icon={
                        <PauseCircle aria-hidden="true" className="h-4 w-4" />
                    }
                    delta={
                        stats.tertunda > 0 ? 'Butuh tindak lanjut' : 'Lancar'
                    }
                    sparkline={[15, 25, 20, Math.max(stats.tertunda * 25, 18)]}
                />

                <GlassKpiCard
                    label="Selesai Bulan Ini"
                    value={stats.selesai_bulan_ini}
                    unit="tuntas"
                    icon={
                        <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                    }
                    delta={`Tepat SLA ${slaPerformance.on_time_rate}%`}
                    deltaTone="positive"
                    sparkline={[
                        25,
                        45,
                        65,
                        Math.max(stats.selesai_bulan_ini * 25, 22),
                    ]}
                />
            </section>

            <section
                data-ui="bento-row-main"
                className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1.46fr_1fr_1fr]"
            >
                <BentoCard
                    title="Antrean Tugas Prioritas"
                    subtitle="Diurutkan berdasarkan prioritas dan tenggat SLA terdekat"
                    icon={
                        <ClipboardList aria-hidden="true" className="h-4 w-4" />
                    }
                    headerRight={
                        <Link
                            href="/technician/tasks"
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#f1f5f6] px-3.5 py-1.5 text-[11.5px] font-medium text-[#183842] hover:bg-[#e5ecef]"
                        >
                            <span>Semua Tugas</span>
                            <ArrowRight
                                aria-hidden="true"
                                className="h-3 w-3"
                            />
                        </Link>
                    }
                >
                    {filteredTasks.length === 0 ? (
                        <div className="rounded-[16px] border border-dashed border-[#d9e4e7] bg-[#f8fbfc] px-4 py-8 text-center">
                            <p className="text-[13.5px] font-medium text-[#1a2c33]">
                                {normalizedQuery !== ''
                                    ? `Tidak ada tugas yang cocok dengan "${searchQuery}".`
                                    : 'Belum ada tugas aktif yang ditugaskan kepada Anda.'}
                            </p>
                            <p className="mt-1 text-[12px] text-[#566b72]">
                                {normalizedQuery !== ''
                                    ? 'Reset pencarian untuk melihat seluruh daftar tugas Anda.'
                                    : 'Tugas baru dari Admin Sarpras akan tampil otomatis di antrean ini.'}
                            </p>
                            {normalizedQuery !== '' ? (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="mt-4 inline-flex min-h-[40px] items-center rounded-full bg-[#183842] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#1f4956]"
                                >
                                    Reset Pencarian
                                </button>
                            ) : null}
                        </div>
                    ) : (
                        <ul className="space-y-2.5">
                            {filteredTasks.slice(0, 5).map((task) => (
                                <li
                                    key={task.id}
                                    className="flex flex-col justify-between gap-3 rounded-[16px] bg-[#f6f8f9] p-3.5 sm:flex-row sm:items-center"
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-[11px] font-semibold text-[#176c74] tabular-nums">
                                                {task.code}
                                            </span>
                                            <StatusBadge status={task.status} />
                                            <PriorityBadge
                                                priority={task.priority}
                                            />
                                        </div>
                                        <p className="mt-1.5 truncate text-[13.5px] font-medium text-[#1a2c33]">
                                            {task.facility_name}
                                        </p>
                                        <p className="mt-0.5 truncate text-[11.5px] text-[#566b72]">
                                            {task.location_detail}
                                            {task.sla_due_label
                                                ? ` · Tenggat ${task.sla_due_label}`
                                                : ''}
                                        </p>
                                    </div>

                                    <Link
                                        href={`/reports/${task.id}`}
                                        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#183842] px-4 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:bg-[#1f4956]"
                                    >
                                        <span>
                                            {task.status === 'ditugaskan'
                                                ? 'Mulai'
                                                : 'Tangani'}
                                        </span>
                                        <ArrowRight
                                            aria-hidden="true"
                                            className="h-3 w-3"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </BentoCard>

                <BentoCard
                    title="Kinerja Penyelesaian Saya"
                    subtitle="Ketepatan pengajuan selesai sebelum tenggat SLA"
                    icon={
                        <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                    }
                >
                    <RadialGauge
                        percentage={slaPerformance.on_time_rate}
                        caption="tepat batas SLA"
                        ariaLabel={`Kinerja ketepatan SLA ${slaPerformance.on_time_rate} persen`}
                    />

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-[14px] bg-[#f5f8f9] px-3.5 py-3">
                        <div>
                            <p className="text-[10.5px] text-[#54686f]">
                                Tepat SLA
                            </p>
                            <p className="mt-1 text-[15px] leading-none font-medium text-[#1a2c33] tabular-nums">
                                {slaPerformance.on_time_count}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10.5px] text-[#54686f]">
                                Menunggu Admin
                            </p>
                            <p className="mt-1 text-[15px] leading-none font-medium text-[#1a2c33] tabular-nums">
                                {slaPerformance.waiting_confirmation_count}
                            </p>
                        </div>
                        <div>
                            <p className="text-[10.5px] text-[#54686f]">
                                Rata Rating
                            </p>
                            <p className="mt-1 text-[15px] leading-none font-medium text-[#1a2c33] tabular-nums">
                                {slaPerformance.average_rating !== null
                                    ? `${slaPerformance.average_rating}/5`
                                    : '-'}
                            </p>
                        </div>
                    </div>
                </BentoCard>

                <DarkSpotlightCard
                    title="Sorotan Mendesak"
                    subtitle="Tugas prioritas utama yang perlu tindakan"
                    icon={
                        <AlertTriangle aria-hidden="true" className="h-4 w-4" />
                    }
                    badge={
                        urgentTask ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.18] bg-white/[0.13] px-2.5 py-1 text-[10.5px] text-white">
                                <span
                                    aria-hidden="true"
                                    className="h-1.5 w-1.5 rounded-full bg-[#f87171]"
                                />
                                <span>{urgentTask.priority_label}</span>
                            </span>
                        ) : null
                    }
                >
                    {urgentTask ? (
                        <div className="flex flex-1 flex-col justify-between gap-4">
                            <div className="rounded-[14px] border border-white/[0.12] bg-white/[0.09] p-3.5">
                                <p className="text-[11px] font-medium text-white/75 tabular-nums">
                                    {urgentTask.code} ·{' '}
                                    {urgentTask.facility_asset_code}
                                </p>
                                <p className="mt-1 text-[16px] leading-snug font-medium text-white">
                                    {urgentTask.facility_name}
                                </p>
                                <p className="mt-1 line-clamp-3 text-[12px] text-white/80">
                                    {urgentTask.description}
                                </p>
                                {urgentTask.latest_revision_note ? (
                                    <p className="mt-2 rounded-[10px] border border-[#fdba74]/40 bg-[#f97316]/20 px-2.5 py-1.5 text-[11px] text-[#fed7aa]">
                                        Revisi Admin:{' '}
                                        {urgentTask.latest_revision_note}
                                    </p>
                                ) : null}
                            </div>

                            <div className="flex items-center justify-between gap-2 rounded-[14px] bg-white px-3.5 py-2.5 text-[#1a2c33]">
                                <div className="min-w-0">
                                    <p className="truncate text-[11.5px] font-medium text-[#1a2c33]">
                                        {urgentTask.location_detail}
                                    </p>
                                    <p className="mt-0.5 truncate text-[10px] text-[#566b72]">
                                        {urgentTask.sla_due_label
                                            ? `Tenggat: ${urgentTask.sla_due_label}`
                                            : urgentTask.status_label}
                                    </p>
                                </div>
                                <Link
                                    href={`/reports/${urgentTask.id}`}
                                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-[#183842] px-3.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#1f4956]"
                                >
                                    <span>Tangani</span>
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
                                    Tidak ada tugas mendesak saat ini
                                </p>
                                <p className="mt-1 text-[12px] text-white/80">
                                    Semua tugas pada antrean Anda sudah
                                    ditangani atau belum ada penugasan baru.
                                </p>
                            </div>
                            <Link
                                href="/technician/history"
                                className="inline-flex min-h-[40px] items-center justify-center rounded-[14px] bg-white px-3.5 py-2.5 text-[12px] font-medium text-[#1a2c33] hover:bg-white/95"
                            >
                                Lihat Riwayat Pekerjaan
                            </Link>
                        </div>
                    )}
                </DarkSpotlightCard>
            </section>

            <section
                data-ui="bento-row-bottom"
                className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3"
            >
                <BentoCard
                    title="Distribusi Kategori Tugas"
                    subtitle="Bidang kerusakan yang Anda tangani"
                    icon={<Wrench aria-hidden="true" className="h-4 w-4" />}
                >
                    {categoryBreakdown.length === 0 ? (
                        <div className="rounded-[14px] bg-[#f5f8f9] p-4 text-[12px] text-[#566b72]">
                            Distribusi kategori akan muncul setelah Anda
                            menerima tugas perbaikan.
                        </div>
                    ) : (
                        <ul className="space-y-3">
                            {categoryBreakdown.map((item) => (
                                <li key={item.name}>
                                    <div className="flex items-center justify-between text-[12px]">
                                        <span className="font-medium text-[#1a2c33]">
                                            {item.name}
                                        </span>
                                        <span className="text-[#566b72] tabular-nums">
                                            {item.count} tugas (
                                            {item.percentage}%)
                                        </span>
                                    </div>
                                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#eef3f5]">
                                        <div
                                            style={{
                                                width: `${Math.max(item.percentage, 8)}%`,
                                            }}
                                            className="h-full rounded-full bg-[#17878f]"
                                        />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </BentoCard>

                <BentoCard
                    title="Progres Pekerjaan Hari Ini"
                    subtitle="Log aktivitas lapangan Anda hari ini"
                    icon={<Clock3 aria-hidden="true" className="h-4 w-4" />}
                >
                    {todayLogs.length === 0 ? (
                        <div className="rounded-[14px] bg-[#f5f8f9] p-4 text-[12px] text-[#566b72]">
                            Belum ada catatan progres yang dikirim hari ini.
                        </div>
                    ) : (
                        <ul className="space-y-2">
                            {todayLogs.map((log) => (
                                <li
                                    key={log.id}
                                    className="rounded-[14px] bg-[#f6f8f9] px-3 py-2.5"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-semibold text-[#176c74] tabular-nums">
                                            {log.report_code}
                                        </span>
                                        <span className="text-[10.5px] text-[#566b72] tabular-nums">
                                            {log.time_label} WIB
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[12.5px] font-medium text-[#1a2c33]">
                                        {log.facility_name} · {log.action_label}
                                    </p>
                                    {log.note ? (
                                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[#566b72]">
                                            {log.note}
                                        </p>
                                    ) : null}
                                </li>
                            ))}
                        </ul>
                    )}
                </BentoCard>

                <BentoCard
                    title="Ulasan Pelapor Terbaru"
                    subtitle="Penilaian kepuasan pada tugas selesai"
                    icon={<Star aria-hidden="true" className="h-4 w-4" />}
                >
                    {recentRatings.length === 0 ? (
                        <div className="rounded-[14px] bg-[#f5f8f9] p-4 text-[12px] text-[#566b72]">
                            Belum ada ulasan pelapor untuk tugas yang selesai.
                        </div>
                    ) : (
                        <ul className="space-y-2.5">
                            {recentRatings.map((item) => (
                                <li
                                    key={item.id}
                                    className="rounded-[14px] bg-[#f6f8f9] p-3"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="truncate text-[12.5px] font-medium text-[#1a2c33]">
                                            {item.facility_name}
                                        </span>
                                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10.5px] font-semibold text-[#92400e] tabular-nums">
                                            <Star
                                                aria-hidden="true"
                                                className="h-3 w-3 fill-[#d97706] text-[#d97706]"
                                            />
                                            <span>{item.rating}/5</span>
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[11.5px] text-[#475d64]">
                                        {item.rating_comment ??
                                            'Pelapor memberikan rating tanpa komentar.'}
                                    </p>
                                    {item.rated_at_human ? (
                                        <p className="mt-1 text-[10px] text-[#566b72]">
                                            {item.code} · {item.rated_at_human}
                                        </p>
                                    ) : null}
                                </li>
                            ))}
                        </ul>
                    )}
                </BentoCard>
            </section>
        </RuangRawatShell>
    );
}
