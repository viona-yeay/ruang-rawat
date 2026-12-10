import { Link, router } from '@inertiajs/react';
import { ArrowRight, Bell, Check, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { LiveStatusPill } from '@/components/ruangrawat/live-status-pill';
import { ReportPagination } from '@/components/ruangrawat/report-pagination';
import { Button } from '@/components/ui/button';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type {
    NotificationListItem,
    NotificationsPageProps,
} from '@/types/ruangrawat';

export default function NotificationsIndexPage({
    notifications,
    filter,
    counts,
}: NotificationsPageProps) {
    const [pendingAll, setPendingAll] = useState(false);
    const [pendingId, setPendingId] = useState<string | null>(null);

    function handleFilterChange(nextFilter: 'all' | 'unread') {
        router.get(
            '/notifications',
            nextFilter === 'unread' ? { filter: 'unread' } : {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    }

    function handleMarkAllRead() {
        if (pendingAll || counts.unread === 0) {
            return;
        }

        setPendingAll(true);
        router.post(
            '/notifications/read-all',
            {},
            {
                preserveScroll: true,
                onFinish: () => setPendingAll(false),
            },
        );
    }

    function handleMarkSingleRead(id: string) {
        if (pendingId !== null) {
            return;
        }

        setPendingId(id);
        router.post(
            `/notifications/${id}/read`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setPendingId(null),
            },
        );
    }

    function handleOpenNotification(item: NotificationListItem) {
        if (item.is_read) {
            router.visit(item.url);

            return;
        }

        setPendingId(item.id);
        router.post(
            `/notifications/${item.id}/read`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setPendingId(null);
                    router.visit(item.url);
                },
            },
        );
    }

    return (
        <RuangRawatShell title="Pusat Notifikasi">
            <section data-ui="hero-header">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <LiveStatusPill />

                    {counts.unread > 0 ? (
                        <Button
                            type="button"
                            disabled={pendingAll}
                            onClick={handleMarkAllRead}
                            className="min-h-[44px] rounded-full bg-white px-5 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] hover:bg-white/95"
                        >
                            <CheckCheck
                                aria-hidden="true"
                                className="h-4 w-4 text-[#176c74]"
                            />
                            <span>Tandai Semua Dibaca</span>
                        </Button>
                    ) : null}
                </div>

                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <h1 className="text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                            Pusat Notifikasi
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-[13px] font-normal text-white/90">
                            Seluruh pembaruan laporan, penugasan teknisi, dan
                            konfirmasi penyelesaian tersimpan di sini meskipun
                            Anda sempat keluar dari aplikasi.
                        </p>
                    </div>

                    <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-4 py-2 text-[12px] text-white/95 backdrop-blur-md">
                        <span className="tabular-nums">
                            {counts.unread} belum dibaca
                        </span>
                        <span aria-hidden="true" className="text-white/45">
                            ·
                        </span>
                        <span className="tabular-nums">{counts.all} total</span>
                    </div>
                </div>
            </section>

            <section className="mt-5">
                <BentoCard
                    title="Riwayat Pemberitahuan"
                    subtitle="Klik notifikasi untuk langsung membuka laporan terkait"
                    icon={<Bell aria-hidden="true" className="h-4 w-4" />}
                    headerRight={
                        <div className="inline-flex items-center gap-1 rounded-full bg-[#eff4f5] p-1">
                            <button
                                type="button"
                                onClick={() => handleFilterChange('all')}
                                className={cn(
                                    'min-h-[36px] rounded-full px-3.5 text-[12px] font-medium transition-colors',
                                    filter === 'all'
                                        ? 'bg-white text-[#17252c] shadow-2xs'
                                        : 'text-[#566b72] hover:text-[#17252c]',
                                )}
                            >
                                Semua ({counts.all})
                            </button>
                            <button
                                type="button"
                                onClick={() => handleFilterChange('unread')}
                                className={cn(
                                    'min-h-[36px] rounded-full px-3.5 text-[12px] font-medium transition-colors',
                                    filter === 'unread'
                                        ? 'bg-white text-[#176c74] shadow-2xs'
                                        : 'text-[#566b72] hover:text-[#17252c]',
                                )}
                            >
                                Belum Dibaca ({counts.unread})
                            </button>
                        </div>
                    }
                >
                    {notifications.data.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <Bell
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {filter === 'unread'
                                    ? 'Semua notifikasi sudah dibaca'
                                    : 'Belum ada notifikasi'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                Pemberitahuan real-time akan muncul dan tercatat
                                otomatis setiap ada aktivitas laporan.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {notifications.data.map((item) => (
                                <article
                                    key={item.id}
                                    className={cn(
                                        'flex flex-col justify-between gap-3 rounded-[16px] border p-4 transition-colors sm:flex-row sm:items-center',
                                        item.is_read
                                            ? 'border-[#e3ecee] bg-white'
                                            : 'border-[#bfe0e4] bg-[#f2f9fa]',
                                    )}
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleOpenNotification(item)
                                        }
                                        className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-none"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full',
                                                item.is_read
                                                    ? 'bg-[#cbd5e1]'
                                                    : 'bg-[#17878f]',
                                            )}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-[13.5px] font-semibold text-[#17252c]">
                                                    {item.title}
                                                </span>
                                                {item.report_code ? (
                                                    <span className="rounded-[8px] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#176c74] tabular-nums ring-1 ring-[#dce6e9]">
                                                        {item.report_code}
                                                    </span>
                                                ) : null}
                                            </div>
                                            <p className="mt-1 text-[13px] leading-relaxed text-[#475d64]">
                                                {item.message}
                                            </p>
                                            <p className="mt-1.5 text-[11.5px] text-[#7e9096] tabular-nums">
                                                {item.created_at_label ?? ''}
                                                {item.created_at_human
                                                    ? ` · ${item.created_at_human}`
                                                    : ''}
                                            </p>
                                        </div>
                                    </button>

                                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                                        {!item.is_read ? (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                disabled={pendingId === item.id}
                                                onClick={() =>
                                                    handleMarkSingleRead(
                                                        item.id,
                                                    )
                                                }
                                                className="min-h-[44px] rounded-full border-[#d6e1e4] bg-white px-4 text-[12px] font-medium text-[#1b3942] hover:bg-[#eaf6f6]"
                                            >
                                                <Check
                                                    aria-hidden="true"
                                                    className="h-3.5 w-3.5"
                                                />
                                                <span>Tandai Dibaca</span>
                                            </Button>
                                        ) : null}

                                        <Link
                                            href={item.url}
                                            onClick={() => {
                                                if (!item.is_read) {
                                                    router.post(
                                                        `/notifications/${item.id}/read`,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    );
                                                }
                                            }}
                                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#183842] px-4 text-[12px] font-medium text-white hover:bg-[#1f4956]"
                                        >
                                            <span>Buka</span>
                                            <ArrowRight
                                                aria-hidden="true"
                                                className="h-3.5 w-3.5"
                                            />
                                        </Link>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    <ReportPagination paginator={notifications} />
                </BentoCard>
            </section>
        </RuangRawatShell>
    );
}
