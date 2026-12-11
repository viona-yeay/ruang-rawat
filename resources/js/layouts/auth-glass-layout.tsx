import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { RuangRawatSymbol } from '@/components/ruangrawat/ruangrawat-logo';
import { ToastBanner } from '@/components/ruangrawat/toast-banner';
import { cn } from '@/lib/utils';

type AuthGlassLayoutProps = {
    title: string;
    description: string;
    children: ReactNode;
    footer?: ReactNode;
    maxWidthClass?: string;
};

const SLA_TARGETS = [
    { tier: 'Prioritas Tinggi', target: '4 Jam' },
    { tier: 'Prioritas Sedang', target: '24 Jam' },
    { tier: 'Prioritas Rendah', target: '72 Jam' },
] as const;

const CONNECTED_ROLES = [
    { initial: 'P', label: 'Pelapor', bgClass: 'bg-[#183842]' },
    { initial: 'A', label: 'Admin Sarpras', bgClass: 'bg-[#15757d]' },
    { initial: 'T', label: 'Teknisi', bgClass: 'bg-[#214f5c]' },
] as const;

const ISO_TAN = 0.57735;

function isoPrismPaths(
    cx: number,
    cy: number,
    wL: number,
    wR: number,
    h: number,
) {
    const top = [cx, cy] as const;
    const right = [cx + wR, cy + wR * ISO_TAN] as const;
    const front = [cx + wR - wL, cy + (wR + wL) * ISO_TAN] as const;
    const left = [cx - wL, cy + wL * ISO_TAN] as const;

    const pt = ([x, y]: readonly [number, number]) =>
        `${x.toFixed(1)} ${y.toFixed(1)}`;

    return {
        topFace: `M ${pt(top)} L ${pt(right)} L ${pt(front)} L ${pt(left)} Z`,
        leftFace: `M ${pt(left)} L ${pt(front)} V ${(front[1] + h).toFixed(1)} L ${left[0].toFixed(1)} ${(left[1] + h).toFixed(1)} Z`,
        rightFace: `M ${pt(front)} L ${pt(right)} V ${(right[1] + h).toFixed(1)} L ${front[0].toFixed(1)} ${(front[1] + h).toFixed(1)} Z`,
    };
}

const TERRACE_SLAB = isoPrismPaths(492, 392, 236, 214, 20);
const MAIN_HALL = isoPrismPaths(428, 224, 96, 86, 214);
const EAST_WING = isoPrismPaths(576, 304, 72, 108, 152);
const WEST_PLINTH = isoPrismPaths(352, 358, 68, 62, 88);

function ArchitecturalCampusSvg() {
    return (
        <svg
            viewBox="0 0 800 900"
            fill="none"
            aria-hidden="true"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 h-full w-full select-none"
        >
            <defs>
                <linearGradient
                    id="rr-panel-bg"
                    x1="80"
                    y1="40"
                    x2="740"
                    y2="880"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#1a414d" />
                    <stop offset="52%" stopColor="#15353f" />
                    <stop offset="100%" stopColor="#0f272f" />
                </linearGradient>
                <linearGradient
                    id="rr-teal-face"
                    x1="430"
                    y1="380"
                    x2="590"
                    y2="520"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#20969e" />
                    <stop offset="100%" stopColor="#15757d" />
                </linearGradient>
                <linearGradient
                    id="rr-hall-top"
                    x1="340"
                    y1="224"
                    x2="514"
                    y2="330"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#285d6c" />
                    <stop offset="100%" stopColor="#1f4b57" />
                </linearGradient>
            </defs>

            <rect width="800" height="900" fill="url(#rr-panel-bg)" />

            {/* Quiet large architectural arcs for subtle spatial depth */}
            <circle
                cx="510"
                cy="430"
                r="290"
                stroke="#5eead4"
                strokeOpacity="0.08"
                strokeWidth="1"
            />
            <circle
                cx="510"
                cy="430"
                r="390"
                stroke="#ffffff"
                strokeOpacity="0.05"
                strokeWidth="1"
            />

            {/* Hairline 30-degree isometric architectural axes */}
            <path
                d="M 180 610 L 730 292.5 M 240 284.5 L 740 573.2"
                stroke="#cbeeed"
                strokeOpacity="0.09"
                strokeWidth="1"
            />

            {/* Base courtyard terrace slab */}
            <g>
                <path d={TERRACE_SLAB.topFace} fill="#1b434f" />
                <path d={TERRACE_SLAB.leftFace} fill="#112c35" />
                <path d={TERRACE_SLAB.rightFace} fill="#153640" />
                <path
                    d={TERRACE_SLAB.topFace}
                    stroke="#8fd6d2"
                    strokeOpacity="0.16"
                    strokeWidth="1"
                />
            </g>

            {/* Back main academic hall */}
            <g>
                <path d={MAIN_HALL.topFace} fill="url(#rr-hall-top)" />
                <path d={MAIN_HALL.leftFace} fill="#14343e" />
                <path d={MAIN_HALL.rightFace} fill="#1b4350" />
                <path
                    d={MAIN_HALL.topFace}
                    stroke="#cbeeed"
                    strokeOpacity="0.18"
                    strokeWidth="1"
                />
                {/* Minimalist recessed architectural window slits on hall facade */}
                <path
                    d="M 356 306 L 356 418 M 378 318.7 L 378 430.7 M 400 331.4 L 400 443.4"
                    stroke="#5eead4"
                    strokeOpacity="0.2"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
            </g>

            {/* West low plinth */}
            <g>
                <path d={WEST_PLINTH.topFace} fill="#235260" />
                <path d={WEST_PLINTH.leftFace} fill="#13313a" />
                <path d={WEST_PLINTH.rightFace} fill="#193e4a" />
                <path
                    d={WEST_PLINTH.topFace}
                    stroke="#cbeeed"
                    strokeOpacity="0.16"
                    strokeWidth="1"
                />
            </g>

            {/* East facility wing */}
            <g>
                <path d={EAST_WING.topFace} fill="#245563" />
                <path d={EAST_WING.leftFace} fill="#153741" />
                <path d={EAST_WING.rightFace} fill="#1c4552" />
                <path
                    d={EAST_WING.topFace}
                    stroke="#cbeeed"
                    strokeOpacity="0.18"
                    strokeWidth="1"
                />
            </g>

            {/* Central sculptural "Sudut Rawat" architectural pavilion (30° isometric mark) */}
            <g transform="translate(362 316) scale(1.05)">
                {/* Outer architectural room wall ("Ruang") */}
                <path
                    fill="#e6f5f4"
                    fillOpacity="0.94"
                    d="M 128 30 L 40 80.81 V 172 L 81.57 196 V 104.81 L 128 78 L 169.57 102 V 54 L 128 30 Z"
                />
                {/* Subtle inner wall return shade */}
                <path
                    fill="#9ec7c9"
                    fillOpacity="0.38"
                    d="M 81.57 104.81 L 128 78 V 124 L 81.57 150.81 Z"
                />
                {/* 3D restoration checkmark ("Rawat") */}
                <path
                    fill="url(#rr-teal-face)"
                    d="M 102 134 L 128 149.01 L 216 98.2 V 175.19 L 128 226 L 102 210.99 V 134 Z"
                />
                {/* Luminous mint top bevel highlight on checkmark */}
                <path
                    fill="#5eead4"
                    d="M 102 134 L 128 149.01 L 216 98.2 L 204 91.27 L 128 135.15 L 114 127.07 Z"
                />
            </g>

            {/* Three calm isometric node markers connecting QR -> Admin -> Teknisi */}
            <g>
                <path
                    d="M 346 432 L 420 474.7 L 496 430.8"
                    stroke="#5eead4"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                    strokeDasharray="4 5"
                />
                <circle cx="346" cy="432" r="4" fill="#cbeeed" />
                <circle cx="420" cy="474.7" r="4.5" fill="#5eead4" />
            </g>
        </svg>
    );
}

export function AuthGlassLayout({
    title,
    description,
    children,
    footer,
    maxWidthClass = 'max-w-[400px]',
}: AuthGlassLayoutProps) {
    useEffect(() => {
        if (typeof document === 'undefined') {
            return;
        }

        document.documentElement.classList.remove('dark');
        document.documentElement.style.colorScheme = 'light';
    }, []);

    return (
        <div
            data-ui="auth-glass-shell"
            style={{
                backgroundImage:
                    'linear-gradient(150deg, #f8fbfb 0%, #edf6f6 56%, #dcefed 100%)',
            }}
            className="min-h-dvh w-full overflow-x-clip bg-[#eef6f6] text-[#17252c] antialiased selection:bg-[#177e86]/20"
        >
            <a
                href="#auth-main"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:border focus:border-[#183842] focus:bg-white focus:px-4 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-[#17252c] focus:shadow-md"
            >
                Lewati ke formulir utama
            </a>

            <div className="grid min-h-dvh w-full grid-cols-1 lg:grid-cols-[minmax(440px,46%)_1fr] xl:grid-cols-[minmax(480px,44%)_1fr]">
                <div className="flex flex-col justify-between px-5 pt-5 pb-6 sm:px-10 sm:pt-7 sm:pb-8 lg:px-12 lg:py-8 xl:px-16">
                    <header className="flex items-center justify-between gap-4">
                        <Link
                            href="/"
                            className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-[#63838b] bg-white/90 py-2 pr-4 pl-2.5 transition-colors hover:border-[#183842] hover:bg-white focus-visible:ring-2 focus-visible:ring-[#15757d] focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99] motion-reduce:active:scale-100"
                        >
                            <RuangRawatSymbol className="h-6 w-6" />
                            <span className="text-[17px] leading-none tracking-[-0.015em]">
                                <span className="font-medium text-[#183842]">
                                    Ruang
                                </span>
                                <span className="font-semibold text-[#15757d]">
                                    Rawat
                                </span>
                            </span>
                        </Link>
                    </header>

                    <main
                        id="auth-main"
                        className={cn(
                            'mx-auto my-auto w-full py-8 sm:max-w-[440px] lg:py-10',
                            maxWidthClass,
                        )}
                    >
                        <div className="text-center">
                            <h1 className="text-[clamp(1.625rem,2.4vw,2rem)] leading-tight font-medium tracking-[-0.025em] text-[#17252c]">
                                {title}
                            </h1>
                            <p className="mt-2 text-[14px] leading-relaxed text-[#364d54]">
                                {description}
                            </p>
                        </div>

                        <ToastBanner className="mt-5 mb-0" />

                        <div className="mt-7">{children}</div>
                    </main>

                    <footer className="pt-2 text-[13px] text-[#364d54]">
                        {footer ?? (
                            <p className="text-center lg:text-left">
                                RuangRawat · Layanan Sarana dan Prasarana Kampus
                            </p>
                        )}
                    </footer>
                </div>

                <aside
                    aria-label="Ringkasan alur layanan RuangRawat"
                    className="px-5 pb-6 sm:px-10 sm:pb-8 lg:py-4 lg:pr-4 lg:pl-0"
                >
                    <div className="relative h-full min-h-[300px] overflow-hidden rounded-[24px] bg-[#15353f] sm:min-h-[340px] lg:min-h-[calc(100dvh-2rem)] lg:rounded-[28px]">
                        <ArchitecturalCampusSvg />

                        <div className="relative flex h-full min-h-[300px] flex-col justify-between gap-6 p-5 sm:min-h-[340px] sm:p-7 lg:min-h-[calc(100dvh-2rem)] lg:p-9">
                            <div className="max-w-[310px]">
                                <div className="relative z-10 rounded-[16px] border border-[#5eead4]/35 bg-[#102931]/92 px-4 py-3.5 text-white shadow-[0_14px_30px_rgba(9,26,32,0.28)]">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-white">
                                            Alur Pemeliharaan Kampus
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#5eead4]"
                                        />
                                    </div>
                                    <p className="mt-1 text-[12px] leading-snug text-[#d2f2ef]">
                                        Pindai QR Aset · Triase Admin · Teknisi
                                    </p>
                                </div>
                                <div className="relative -mt-2.5 ml-5 rounded-[16px] border border-white/12 bg-[#0b1e24]/92 px-4 pt-4 pb-2.5 text-[11.5px] font-medium text-[#cbeeed]">
                                    Status perbaikan terpantau langsung
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:max-w-[540px]">
                                <div className="rounded-[18px] border border-white/20 bg-[#102931]/88 p-4 text-white backdrop-blur-md">
                                    <p className="text-[12px] font-medium text-[#cbeeed]">
                                        Target Respons SLA
                                    </p>
                                    <dl className="mt-2.5 grid grid-cols-3 gap-2">
                                        {SLA_TARGETS.map((item) => (
                                            <div key={item.tier}>
                                                <dt className="text-[11px] text-[#d2f2ef]">
                                                    {item.tier.replace(
                                                        'Prioritas ',
                                                        '',
                                                    )}
                                                </dt>
                                                <dd className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-white tabular-nums">
                                                    {item.target}
                                                </dd>
                                            </div>
                                        ))}
                                    </dl>
                                </div>

                                <div className="rounded-[18px] bg-white p-4 text-[#17252c] shadow-[0_14px_32px_rgba(9,26,32,0.24)]">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-[13.5px] font-semibold text-[#17252c]">
                                                Tiga Peran Terhubung
                                            </p>
                                            <p className="mt-0.5 text-[12px] text-[#364d54]">
                                                Pelapor, Admin, dan Teknisi
                                            </p>
                                        </div>
                                        <RuangRawatSymbol
                                            size="small"
                                            className="h-5 w-5"
                                        />
                                    </div>

                                    <ul
                                        aria-label="Peran pengguna RuangRawat"
                                        className="mt-3 flex items-center gap-1.5"
                                    >
                                        {CONNECTED_ROLES.map((role) => (
                                            <li
                                                key={role.label}
                                                className="inline-flex items-center gap-1.5 rounded-full bg-[#eef6f6] py-1 pr-2.5 pl-1 text-[11px] font-medium text-[#183842]"
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className={cn(
                                                        'flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold text-white',
                                                        role.bgClass,
                                                    )}
                                                >
                                                    {role.initial}
                                                </span>
                                                <span>
                                                    {role.label.split(' ')[0]}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
