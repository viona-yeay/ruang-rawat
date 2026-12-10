import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { ToastBanner } from '@/components/ruangrawat/toast-banner';
import { cn } from '@/lib/utils';

type AuthGlassLayoutProps = {
    title: string;
    description: string;
    children: ReactNode;
    maxWidthClass?: string;
};

export function AuthGlassLayout({
    title,
    description,
    children,
    maxWidthClass = 'max-w-[460px]',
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
            className="bg-ruangrawat-shell min-h-screen w-full text-[#17252c] antialiased selection:bg-[#17878f]/20"
        >
            <a
                href="#auth-main"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-[#17252c] focus:shadow-md"
            >
                Lewati ke formulir utama
            </a>

            <div className="mx-auto flex min-h-screen w-full max-w-[1100px] flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
                <header className="mb-5 flex flex-col items-center gap-3 text-center">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-3 rounded-full border border-white/25 bg-[#163a45]/80 py-2 pr-5 pl-2.5 text-white shadow-[0_10px_28px_rgba(12,35,42,0.2)] backdrop-blur-md transition-colors hover:bg-[#163a45]/90 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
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
                        <span className="flex flex-col text-left">
                            <span className="text-[18px] leading-none font-medium tracking-[-0.01em] text-white">
                                RuangRawat
                            </span>
                            <span className="mt-1 text-[9px] leading-none font-medium tracking-[0.15em] text-white/85 uppercase">
                                Campus Facility Care
                            </span>
                        </span>
                    </Link>

                    <p className="rounded-full border border-white/25 bg-[#163a45]/65 px-3.5 py-1 text-[11.5px] font-normal text-white/95 backdrop-blur-md">
                        Portal Pelaporan &amp; Pemeliharaan Fasilitas Kampus
                    </p>
                </header>

                <main id="auth-main" className={cn('w-full', maxWidthClass)}>
                    <section className="rounded-[24px] border border-white/85 bg-white/[0.95] p-6 shadow-[0_20px_50px_rgba(12,35,42,0.18)] sm:p-8">
                        <div>
                            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#176c74] uppercase">
                                Akses Sistem Kampus
                            </p>
                            <h1 className="mt-1.5 text-[24px] leading-tight font-medium tracking-[-0.02em] text-[#17252c] sm:text-[26px]">
                                {title}
                            </h1>
                            <p className="mt-1.5 text-[13px] leading-relaxed text-[#566b72]">
                                {description}
                            </p>
                        </div>

                        <ToastBanner className="mt-4 mb-0" />

                        <div className="mt-5">{children}</div>
                    </section>
                </main>

                <footer className="mt-6 text-center text-[12px] text-[#475d64]">
                    RuangRawat · Layanan Sarana dan Prasarana Kampus
                </footer>
            </div>
        </div>
    );
}
