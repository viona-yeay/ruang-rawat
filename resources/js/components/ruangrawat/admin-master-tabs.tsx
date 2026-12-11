import { Link } from '@inertiajs/react';
import {
    Building2,
    Check,
    ChevronDown,
    DoorOpen,
    Tags,
    Users,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type AdminMasterTabKey = 'buildings' | 'rooms' | 'categories' | 'users';

type TabDefinition = {
    key: AdminMasterTabKey;
    label: string;
    href: string;
    Icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
};

const MASTER_DATA_TABS: TabDefinition[] = [
    {
        key: 'buildings',
        label: 'Gedung',
        href: '/admin/buildings',
        Icon: Building2,
    },
    {
        key: 'rooms',
        label: 'Ruangan',
        href: '/admin/rooms',
        Icon: DoorOpen,
    },
    {
        key: 'categories',
        label: 'Kategori Kerusakan',
        href: '/admin/categories',
        Icon: Tags,
    },
    {
        key: 'users',
        label: 'Pengguna',
        href: '/admin/users',
        Icon: Users,
    },
];

export function AdminMasterTabs({ active }: { active: AdminMasterTabKey }) {
    const [mobileDropdownOpen, setMobileDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const activeTab =
        MASTER_DATA_TABS.find((tab) => tab.key === active) ??
        MASTER_DATA_TABS[0];
    const ActiveIcon = activeTab.Icon;

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setMobileDropdownOpen(false);
            }
        }

        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;

            if (dropdownRef.current && !dropdownRef.current.contains(target)) {
                setMobileDropdownOpen(false);
            }
        }

        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <div className="mt-4">
            {/* Mobile Capsule Dropdown (< sm) so capsule tabs never overflow on iPhone 13 / XR */}
            <div ref={dropdownRef} className="relative sm:hidden">
                <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={mobileDropdownOpen}
                    onClick={() => setMobileDropdownOpen((prev) => !prev)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-full border border-white/25 bg-white/[0.16] px-4 py-2 text-[13px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.22] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                >
                    <span className="flex items-center gap-2.5">
                        <ActiveIcon
                            aria-hidden={true}
                            className="h-4 w-4 shrink-0 text-white"
                        />
                        <span>Kategori Master: {activeTab.label}</span>
                    </span>
                    <ChevronDown
                        aria-hidden="true"
                        className={cn(
                            'h-4 w-4 shrink-0 transition-transform',
                            mobileDropdownOpen && 'rotate-180',
                        )}
                    />
                </button>

                {mobileDropdownOpen ? (
                    <div
                        role="menu"
                        aria-label="Pilih kategori Master Data"
                        className="absolute top-full right-0 left-0 z-30 mt-2 rounded-[20px] border border-white/85 bg-white p-2 text-[#17252c] shadow-[0_18px_40px_rgba(12,35,42,0.22)]"
                    >
                        {MASTER_DATA_TABS.map(({ key, label, href, Icon }) => {
                            const isActive = key === active;

                            return (
                                <Link
                                    key={key}
                                    href={href}
                                    role="menuitem"
                                    aria-current={isActive ? 'page' : undefined}
                                    onClick={() => setMobileDropdownOpen(false)}
                                    className={cn(
                                        'flex min-h-[44px] items-center justify-between gap-2.5 rounded-[14px] px-3.5 py-2 text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                        isActive
                                            ? 'bg-[#183842] font-medium text-white'
                                            : 'font-medium text-[#1a2c33] hover:bg-[#f2f7f8]',
                                    )}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <Icon
                                            aria-hidden={true}
                                            className={cn(
                                                'h-4 w-4 shrink-0',
                                                isActive
                                                    ? 'text-[#5eead4]'
                                                    : 'text-[#176c74]',
                                            )}
                                        />
                                        <span>{label}</span>
                                    </span>
                                    {isActive ? (
                                        <Check
                                            aria-hidden="true"
                                            className="h-4 w-4 shrink-0 text-[#5eead4]"
                                        />
                                    ) : null}
                                </Link>
                            );
                        })}
                    </div>
                ) : null}
            </div>

            {/* Tablet & Desktop Capsule Tabs (sm+) */}
            <nav
                aria-label="Navigasi Master Data"
                className="hidden flex-wrap items-center gap-1 rounded-full border border-white/[0.18] bg-white/[0.12] p-1.5 backdrop-blur-md sm:inline-flex"
            >
                {MASTER_DATA_TABS.map(({ key, label, href, Icon }) => {
                    const isActive = key === active;

                    return (
                        <Link
                            key={key}
                            href={href}
                            aria-current={isActive ? 'page' : undefined}
                            className={cn(
                                'inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full px-4 py-1.5 text-[12.5px] whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none',
                                isActive
                                    ? 'bg-white font-medium text-[#1b3942] shadow-[0_2px_8px_rgba(10,32,38,0.12)]'
                                    : 'font-normal text-white/90 hover:bg-white/[0.12] hover:text-white',
                            )}
                        >
                            <Icon
                                aria-hidden={true}
                                className={cn(
                                    'h-3.5 w-3.5 shrink-0',
                                    isActive
                                        ? 'text-[#176c74]'
                                        : 'text-white/85',
                                )}
                            />
                            <span>{label}</span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
