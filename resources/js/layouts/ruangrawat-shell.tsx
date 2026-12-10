import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    CheckCheck,
    ChevronDown,
    Home,
    LogOut,
    Radio,
    Search,
    UserRound,
    X,
} from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { ToastBanner } from '@/components/ruangrawat/toast-banner';
import { getEcho } from '@/lib/echo';
import { cn } from '@/lib/utils';
import type {
    NotificationPreviewItem,
    SharedPageProps,
    UserRole,
} from '@/types/ruangrawat';

type NavItem = {
    label: string;
    href: string;
    isOverview?: boolean;
    matchPrefixes?: string[];
};

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
    pelapor: [
        { label: 'Ringkasan', href: '/dashboard', isOverview: true },
        {
            label: 'Laporan Saya',
            href: '/reports',
            matchPrefixes: ['/reports'],
        },
        {
            label: 'Buat Laporan',
            href: '/reports/create',
            matchPrefixes: ['/reports/create'],
        },
        {
            label: 'Fasilitas & QR',
            href: '/facilities',
            matchPrefixes: ['/facilities'],
        },
    ],
    admin: [
        { label: 'Ringkasan', href: '/dashboard', isOverview: true },
        {
            label: 'Laporan Masuk',
            href: '/reports',
            matchPrefixes: ['/reports'],
        },
        {
            label: 'Fasilitas & QR',
            href: '/admin/facilities',
            matchPrefixes: ['/admin/facilities'],
        },
        {
            label: 'Teknisi',
            href: '/admin/technicians',
            matchPrefixes: ['/admin/technicians'],
        },
        {
            label: 'Master Data',
            href: '/admin/buildings',
            matchPrefixes: [
                '/admin/buildings',
                '/admin/rooms',
                '/admin/categories',
                '/admin/users',
            ],
        },
    ],
    teknisi: [
        { label: 'Ringkasan', href: '/dashboard', isOverview: true },
        {
            label: 'Tugas Saya',
            href: '/technician/tasks',
            matchPrefixes: ['/technician/tasks'],
        },
        {
            label: 'Riwayat Selesai',
            href: '/technician/history',
            matchPrefixes: ['/technician/history'],
        },
    ],
};

function resolveActiveNavHref(
    items: NavItem[],
    pathname: string,
): string | null {
    let bestHref: string | null = null;
    let bestPrefixLength = -1;

    for (const item of items) {
        const prefixes =
            item.matchPrefixes && item.matchPrefixes.length > 0
                ? item.matchPrefixes
                : [item.href];

        for (const prefix of prefixes) {
            const matches =
                prefix === '/dashboard'
                    ? pathname === '/dashboard'
                    : pathname === prefix || pathname.startsWith(`${prefix}/`);

            if (matches && prefix.length > bestPrefixLength) {
                bestPrefixLength = prefix.length;
                bestHref = item.href;
            }
        }
    }

    return bestHref;
}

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

type RuangRawatShellProps = {
    title: string;
    headerSearchPlaceholder?: string;
    onSearch?: (query: string) => void;
    children: ReactNode;
};

type RealtimeEventPayload = {
    report_id?: number;
    report_code?: string;
    action?: string;
    title?: string;
    message?: string;
    url?: string;
    occurred_at?: string;
};

type LiveNotice = {
    key: string;
    title: string;
    message: string;
    url: string;
};

export function RuangRawatShell({
    title,
    headerSearchPlaceholder = 'Cari laporan, fasilitas, teknisi...',
    onSearch,
    children,
}: RuangRawatShellProps) {
    const page = usePage<SharedPageProps>();
    const { auth, unreadNotificationsCount, recentNotifications } = page.props;
    const notificationItems = recentNotifications ?? [];
    const user = auth.user;
    const rawPathname = page.url.split(/[?#]/)[0] || '/dashboard';
    const currentPath =
        rawPathname.length > 1 && rawPathname.endsWith('/')
            ? rawPathname.slice(0, -1)
            : rawPathname;

    const [searchQuery, setSearchQuery] = useState('');
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [markingAllRead, setMarkingAllRead] = useState(false);
    const [liveNotice, setLiveNotice] = useState<LiveNotice | null>(null);

    const searchInputId = useId();
    const mobileSearchInputId = useId();
    const notificationsRef = useRef<HTMLDivElement>(null);
    const profileMenuRef = useRef<HTMLDivElement>(null);
    const lastRealtimeKeyRef = useRef<string | null>(null);
    const reloadTimerRef = useRef<number | null>(null);
    const noticeTimerRef = useRef<number | null>(null);

    const role: UserRole = user?.role ?? 'pelapor';
    const navItems = ROLE_NAV_ITEMS[role];
    const activeNavHref = resolveActiveNavHref(navItems, currentPath);

    useEffect(() => {
        if (typeof document === 'undefined') {
            return;
        }

        document.documentElement.classList.remove('dark');
        document.documentElement.style.colorScheme = 'light';
    }, []);

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setNotificationsOpen(false);
                setProfileMenuOpen(false);
            }
        }

        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;

            if (
                notificationsRef.current &&
                !notificationsRef.current.contains(target)
            ) {
                setNotificationsOpen(false);
            }

            if (
                profileMenuRef.current &&
                !profileMenuRef.current.contains(target)
            ) {
                setProfileMenuOpen(false);
            }
        }

        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    useEffect(() => {
        if (!user?.id) {
            return;
        }

        const echoInstance = getEcho();

        if (!echoInstance) {
            return;
        }

        const userChannelName = `App.Models.User.${user.id}`;
        const adminChannelName = 'admin.reports';
        const isAdminUser = user.role === 'admin';

        function scheduleReload() {
            if (reloadTimerRef.current !== null) {
                window.clearTimeout(reloadTimerRef.current);
            }

            reloadTimerRef.current = window.setTimeout(() => {
                reloadTimerRef.current = null;
                router.reload();
            }, 350);
        }

        function handleRealtimeEvent(
            payload: RealtimeEventPayload,
            fallbackTitle = 'Pembaruan Real-Time',
        ) {
            const reportId =
                typeof payload.report_id === 'number' ? payload.report_id : 0;
            const action =
                typeof payload.action === 'string' ? payload.action : 'update';
            const occurredAt =
                typeof payload.occurred_at === 'string'
                    ? payload.occurred_at
                    : '';
            const eventKey = `${reportId}:${action}:${occurredAt}:${payload.message ?? ''}`;

            if (lastRealtimeKeyRef.current !== eventKey) {
                lastRealtimeKeyRef.current = eventKey;

                if (
                    typeof payload.message === 'string' &&
                    payload.message !== ''
                ) {
                    setLiveNotice({
                        key: eventKey,
                        title:
                            typeof payload.title === 'string' &&
                            payload.title !== ''
                                ? payload.title
                                : fallbackTitle,
                        message: payload.message,
                        url:
                            typeof payload.url === 'string' &&
                            payload.url !== ''
                                ? payload.url
                                : reportId > 0
                                  ? `/reports/${reportId}`
                                  : '/notifications',
                    });

                    if (noticeTimerRef.current !== null) {
                        window.clearTimeout(noticeTimerRef.current);
                    }

                    noticeTimerRef.current = window.setTimeout(() => {
                        noticeTimerRef.current = null;
                        setLiveNotice(null);
                    }, 6500);
                }
            }

            scheduleReload();
        }

        const userChannel = echoInstance.private(userChannelName);
        userChannel.listen(
            '.report.updated',
            (payload: RealtimeEventPayload) => {
                handleRealtimeEvent(payload);
            },
        );
        userChannel.notification((payload: RealtimeEventPayload) => {
            handleRealtimeEvent(payload, 'Notifikasi Baru');
        });

        if (isAdminUser) {
            echoInstance
                .private(adminChannelName)
                .listen('.report.updated', (payload: RealtimeEventPayload) => {
                    handleRealtimeEvent(payload, 'Antrean Kampus Diperbarui');
                });
        }

        return () => {
            if (reloadTimerRef.current !== null) {
                window.clearTimeout(reloadTimerRef.current);
                reloadTimerRef.current = null;
            }

            if (noticeTimerRef.current !== null) {
                window.clearTimeout(noticeTimerRef.current);
                noticeTimerRef.current = null;
            }

            echoInstance.leave(userChannelName);

            if (isAdminUser) {
                echoInstance.leave(adminChannelName);
            }
        };
    }, [user?.id, user?.role]);

    function handleNotificationClick(item: NotificationPreviewItem) {
        setNotificationsOpen(false);

        if (item.is_read) {
            router.visit(item.url);

            return;
        }

        router.post(
            `/notifications/${item.id}/read`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    router.visit(item.url);
                },
            },
        );
    }

    function handleMarkAllNotificationsRead() {
        if (markingAllRead || unreadNotificationsCount <= 0) {
            return;
        }

        setMarkingAllRead(true);
        router.post(
            '/notifications/read-all',
            {},
            {
                preserveScroll: true,
                onFinish: () => setMarkingAllRead(false),
            },
        );
    }

    function handleSearchChange(value: string) {
        setSearchQuery(value);
        onSearch?.(value);
    }

    function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (onSearch) {
            onSearch(searchQuery);

            return;
        }

        const trimmed = searchQuery.trim();

        if (trimmed !== '') {
            router.get('/reports', { search: trimmed });
        }
    }

    function handleLogout() {
        setProfileMenuOpen(false);
        router.flushAll();
        router.post('/logout');
    }

    return (
        <>
            <Head title={title} />

            <div
                data-ui="ruangrawat-shell"
                className="bg-ruangrawat-shell min-h-screen w-full overflow-x-clip text-[#17252c] antialiased selection:bg-[#17878f]/20"
            >
                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-[#17252c] focus:shadow-md"
                >
                    Lewati ke konten utama
                </a>

                <div className="mx-auto w-full max-w-[1400px] px-4 pt-5 pb-10 sm:px-8">
                    <header
                        data-ui="top-nav"
                        className="flex flex-wrap items-center justify-between gap-3 sm:gap-4"
                    >
                        <Link
                            href="/dashboard"
                            className="order-1 flex items-center gap-3 rounded-full focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none"
                        >
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_2px_10px_rgba(12,35,42,0.16)]">
                                <svg
                                    viewBox="0 0 24 24"
                                    className="h-5 w-5 text-[#22525e]"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M4 20h16" />
                                    <path d="M6 20V8l6-4 6 4v12" />
                                    <path d="M10 12h4" />
                                    <path d="M10 16h4" />
                                </svg>
                            </span>
                            <span className="flex flex-col">
                                <span className="text-[19px] leading-none font-medium tracking-[-0.01em] text-white">
                                    RuangRawat
                                </span>
                                <span className="mt-1 text-[9px] leading-none font-medium tracking-[0.15em] text-white/80 uppercase">
                                    Campus Facility Care
                                </span>
                            </span>
                        </Link>

                        <nav
                            aria-label="Navigasi utama"
                            className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.15] bg-white/[0.11] p-1.5 backdrop-blur-md sm:justify-center lg:order-2 lg:w-auto"
                        >
                            {navItems.map((item) => {
                                const active = item.href === activeNavHref;

                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        aria-current={
                                            active ? 'page' : undefined
                                        }
                                        className={cn(
                                            'inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] transition-colors focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none',
                                            active
                                                ? 'bg-white font-medium text-[#1b3942] shadow-[0_2px_8px_rgba(10,32,38,0.12)]'
                                                : 'font-normal text-white/90 hover:bg-white/[0.12] hover:text-white',
                                        )}
                                    >
                                        {active && item.isOverview ? (
                                            <Home
                                                aria-hidden="true"
                                                className="h-3.5 w-3.5 text-[#1b5a64]"
                                            />
                                        ) : null}
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}
                        </nav>

                        <div className="order-2 flex items-center gap-2.5 lg:order-3">
                            <form
                                role="search"
                                onSubmit={handleSearchSubmit}
                                className="hidden items-center gap-2 rounded-full border border-white/[0.15] bg-white/[0.11] px-3.5 py-2 backdrop-blur-md sm:flex sm:w-[235px]"
                            >
                                <label
                                    htmlFor={searchInputId}
                                    className="sr-only"
                                >
                                    {headerSearchPlaceholder}
                                </label>
                                <Search
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5 shrink-0 text-white/80"
                                />
                                <input
                                    id={searchInputId}
                                    type="search"
                                    value={searchQuery}
                                    onChange={(event) =>
                                        handleSearchChange(event.target.value)
                                    }
                                    placeholder={headerSearchPlaceholder}
                                    className="w-full bg-transparent text-[12px] font-normal text-white placeholder:text-white/75 focus:outline-none"
                                />
                            </form>

                            <div ref={notificationsRef} className="relative">
                                <button
                                    type="button"
                                    aria-label={
                                        unreadNotificationsCount > 0
                                            ? `Notifikasi (${unreadNotificationsCount} belum dibaca)`
                                            : 'Notifikasi'
                                    }
                                    aria-expanded={notificationsOpen}
                                    aria-haspopup="dialog"
                                    onClick={() => {
                                        setProfileMenuOpen(false);
                                        setNotificationsOpen((prev) => !prev);
                                    }}
                                    className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.15] bg-white/[0.11] text-white/90 backdrop-blur-md transition-colors hover:bg-white/[0.18] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                                >
                                    <Bell
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    {unreadNotificationsCount > 0 ? (
                                        <span
                                            aria-hidden="true"
                                            className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#f87171] ring-2 ring-[#22525e]"
                                        />
                                    ) : null}
                                </button>

                                {notificationsOpen ? (
                                    <div
                                        role="dialog"
                                        aria-label="Ringkasan notifikasi"
                                        className="absolute right-0 z-40 mt-2 w-80 rounded-[20px] border border-white/85 bg-white p-4 text-[#17252c] shadow-[0_16px_40px_rgba(12,35,42,0.22)] sm:w-96"
                                    >
                                        <div className="flex items-center justify-between gap-2 border-b border-[#edf2f4] pb-2.5">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[13.5px] font-semibold text-[#17252c]">
                                                    Notifikasi
                                                </span>
                                                <span className="rounded-full bg-[#eaf6f6] px-2.5 py-0.5 text-[10.5px] font-medium text-[#176c74] tabular-nums">
                                                    {unreadNotificationsCount}{' '}
                                                    baru
                                                </span>
                                            </div>

                                            {unreadNotificationsCount > 0 ? (
                                                <button
                                                    type="button"
                                                    disabled={markingAllRead}
                                                    onClick={
                                                        handleMarkAllNotificationsRead
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[#176c74] transition-colors hover:bg-[#eaf6f6] disabled:opacity-60"
                                                >
                                                    <CheckCheck
                                                        aria-hidden="true"
                                                        className="h-3.5 w-3.5"
                                                    />
                                                    <span>Tandai Dibaca</span>
                                                </button>
                                            ) : null}
                                        </div>

                                        {notificationItems.length === 0 ? (
                                            <div className="py-5 text-center text-[12px] leading-relaxed text-[#566b72]">
                                                Belum ada riwayat notifikasi.
                                                Perubahan status laporan akan
                                                muncul otomatis di sini.
                                            </div>
                                        ) : (
                                            <ul className="mt-2 max-h-80 space-y-1.5 overflow-y-auto pr-0.5">
                                                {notificationItems.map(
                                                    (item) => (
                                                        <li key={item.id}>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleNotificationClick(
                                                                        item,
                                                                    )
                                                                }
                                                                className={cn(
                                                                    'flex w-full items-start gap-2.5 rounded-[14px] px-3 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                                                    item.is_read
                                                                        ? 'bg-white hover:bg-[#f5f8f9]'
                                                                        : 'bg-[#f2f9fa] hover:bg-[#e6f4f5]',
                                                                )}
                                                            >
                                                                <span
                                                                    aria-hidden="true"
                                                                    className={cn(
                                                                        'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                                                                        item.is_read
                                                                            ? 'bg-[#cbd5e1]'
                                                                            : 'bg-[#17878f]',
                                                                    )}
                                                                />
                                                                <span className="min-w-0 flex-1">
                                                                    <span className="block truncate text-[12.5px] font-medium text-[#17252c]">
                                                                        {
                                                                            item.title
                                                                        }
                                                                    </span>
                                                                    <span className="mt-0.5 line-clamp-2 block text-[11.5px] leading-relaxed text-[#566b72]">
                                                                        {
                                                                            item.message
                                                                        }
                                                                    </span>
                                                                    {item.created_at_human ? (
                                                                        <span className="mt-1 block text-[10.5px] text-[#7e9096]">
                                                                            {
                                                                                item.created_at_human
                                                                            }
                                                                        </span>
                                                                    ) : null}
                                                                </span>
                                                            </button>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        )}

                                        <div className="mt-2 flex items-center justify-between border-t border-[#edf2f4] pt-2.5">
                                            <Link
                                                href="/notifications"
                                                onClick={() =>
                                                    setNotificationsOpen(false)
                                                }
                                                className="text-[12px] font-medium text-[#176c74] hover:underline"
                                            >
                                                Lihat Semua
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setNotificationsOpen(false)
                                                }
                                                className="rounded-full px-2.5 py-1 text-[11px] font-medium text-[#566b72] hover:bg-[#f1f5f6]"
                                            >
                                                Tutup
                                            </button>
                                        </div>
                                    </div>
                                ) : null}
                            </div>

                            <div ref={profileMenuRef} className="relative">
                                <button
                                    type="button"
                                    aria-label={`Menu profil ${user?.name ?? 'Pengguna'}`}
                                    aria-expanded={profileMenuOpen}
                                    aria-haspopup="menu"
                                    onClick={() => {
                                        setNotificationsOpen(false);
                                        setProfileMenuOpen((prev) => !prev);
                                    }}
                                    className="flex h-10 items-center gap-2 rounded-full border border-white/25 bg-white/[0.12] pr-2.5 pl-1 text-white backdrop-blur-md transition-colors hover:bg-white/[0.2] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                                >
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/70 bg-[#dce6ea] text-[11.5px] font-semibold text-[#1b3942]">
                                        {user?.avatar_url ? (
                                            <img
                                                src={user.avatar_url}
                                                alt={user.name}
                                                width={32}
                                                height={32}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            getInitials(user?.name)
                                        )}
                                    </span>
                                    <span className="hidden max-w-[110px] truncate text-[12px] font-medium text-white md:inline">
                                        {user?.name ?? 'Pengguna'}
                                    </span>
                                    <ChevronDown
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5 text-white/80"
                                    />
                                </button>

                                {profileMenuOpen ? (
                                    <div
                                        role="menu"
                                        aria-label="Menu akun"
                                        className="absolute right-0 z-40 mt-2 w-60 rounded-[18px] border border-white/85 bg-white p-2 text-[#17252c] shadow-[0_16px_40px_rgba(12,35,42,0.2)]"
                                    >
                                        <div className="border-b border-[#edf2f4] px-3 py-2.5">
                                            <p className="truncate text-[13px] font-medium text-[#17252c]">
                                                {user?.name ?? 'Pengguna'}
                                            </p>
                                            <p className="truncate text-[11px] text-[#566b72]">
                                                {user?.email ?? ''}
                                            </p>
                                            <span className="mt-1.5 inline-flex items-center rounded-full bg-[#eaf6f6] px-2.5 py-0.5 text-[10px] font-medium text-[#176c74]">
                                                {user?.role_label ?? 'Pelapor'}
                                                {user?.specialty_label
                                                    ? ` · ${user.specialty_label}`
                                                    : ''}
                                            </span>
                                        </div>

                                        <div className="mt-1.5 space-y-1">
                                            <Link
                                                href="/profile"
                                                role="menuitem"
                                                onClick={() =>
                                                    setProfileMenuOpen(false)
                                                }
                                                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-[12px] px-3 py-2 text-[12.5px] font-medium text-[#1a2c33] transition-colors hover:bg-[#f3f6f7]"
                                            >
                                                <UserRound
                                                    aria-hidden="true"
                                                    className="h-4 w-4 text-[#1a7e86]"
                                                />
                                                <span>Profil Saya</span>
                                            </Link>

                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={handleLogout}
                                                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-[12px] px-3 py-2 text-left text-[12.5px] font-medium text-[#b91c1c] transition-colors hover:bg-[#fef2f2]"
                                            >
                                                <LogOut
                                                    aria-hidden="true"
                                                    className="h-4 w-4"
                                                />
                                                <span>Keluar</span>
                                            </button>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        </div>

                        <form
                            role="search"
                            onSubmit={handleSearchSubmit}
                            className="order-4 flex w-full items-center gap-2 rounded-full border border-white/[0.15] bg-white/[0.11] px-3.5 py-2 backdrop-blur-md sm:hidden"
                        >
                            <label
                                htmlFor={mobileSearchInputId}
                                className="sr-only"
                            >
                                {headerSearchPlaceholder}
                            </label>
                            <Search
                                aria-hidden="true"
                                className="h-3.5 w-3.5 shrink-0 text-white/80"
                            />
                            <input
                                id={mobileSearchInputId}
                                type="search"
                                value={searchQuery}
                                onChange={(event) =>
                                    handleSearchChange(event.target.value)
                                }
                                placeholder={headerSearchPlaceholder}
                                className="w-full bg-transparent text-[12.5px] font-normal text-white placeholder:text-white/75 focus:outline-none"
                            />
                        </form>
                    </header>

                    <main id="main-content" className="mt-6">
                        {liveNotice ? (
                            <div
                                role="status"
                                aria-live="polite"
                                className="mb-4 flex items-center justify-between gap-3 rounded-[16px] border border-[#bfe0e4] bg-white/95 px-4 py-3 text-[13px] text-[#17252c] shadow-[0_8px_24px_rgba(12,35,42,0.14)] backdrop-blur-md"
                            >
                                <Link
                                    href={liveNotice.url}
                                    onClick={() => setLiveNotice(null)}
                                    className="flex min-w-0 flex-1 items-center gap-2.5"
                                >
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eaf6f6] text-[#176c74]">
                                        <Radio
                                            aria-hidden="true"
                                            className="h-4 w-4"
                                        />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-[11.5px] font-semibold text-[#176c74]">
                                            {liveNotice.title}
                                        </span>
                                        <span className="block truncate font-medium text-[#17252c]">
                                            {liveNotice.message}
                                        </span>
                                    </span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setLiveNotice(null)}
                                    aria-label="Tutup pemberitahuan langsung"
                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#566b72] transition-colors hover:bg-[#edf2f4]"
                                >
                                    <X
                                        aria-hidden="true"
                                        className="h-3.5 w-3.5"
                                    />
                                </button>
                            </div>
                        ) : null}
                        <ToastBanner />
                        {children}
                    </main>
                </div>
            </div>
        </>
    );
}
