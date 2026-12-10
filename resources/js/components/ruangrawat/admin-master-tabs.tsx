import { Link } from '@inertiajs/react';
import { Building2, DoorOpen, Tags, Users } from 'lucide-react';
import type { ComponentType } from 'react';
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
    return (
        <nav
            aria-label="Navigasi Master Data"
            className="mt-4 flex w-full items-center gap-1 overflow-x-auto rounded-full border border-white/[0.18] bg-white/[0.12] p-1.5 backdrop-blur-md sm:inline-flex sm:w-auto"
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
                                isActive ? 'text-[#176c74]' : 'text-white/85',
                            )}
                        />
                        <span>{label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}
