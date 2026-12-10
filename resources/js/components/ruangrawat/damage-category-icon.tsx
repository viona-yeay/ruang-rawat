import {
    Armchair,
    Building2,
    Droplets,
    Flame,
    Lightbulb,
    Lock,
    Monitor,
    Plug,
    ShieldAlert,
    Sun,
    Tag,
    Thermometer,
    Volume2,
    Wifi,
    Wind,
    Wrench,
    Zap,
} from 'lucide-react';
import type { ComponentType } from 'react';

export type CategoryIconOption = {
    value: string;
    label: string;
    Icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
};

export const CURATED_CATEGORY_ICONS: CategoryIconOption[] = [
    { value: 'zap', label: 'Listrik', Icon: Zap },
    { value: 'wind', label: 'Pendingin AC', Icon: Wind },
    { value: 'armchair', label: 'Furnitur', Icon: Armchair },
    { value: 'droplets', label: 'Sanitasi Air', Icon: Droplets },
    { value: 'building-2', label: 'Gedung', Icon: Building2 },
    { value: 'wifi', label: 'Jaringan', Icon: Wifi },
    { value: 'lightbulb', label: 'Lampu', Icon: Lightbulb },
    { value: 'monitor', label: 'Multimedia', Icon: Monitor },
    { value: 'plug', label: 'Stopkontak', Icon: Plug },
    { value: 'wrench', label: 'Perbaikan', Icon: Wrench },
    { value: 'thermometer', label: 'Ventilasi', Icon: Thermometer },
    { value: 'lock', label: 'Kunci & Pintu', Icon: Lock },
    { value: 'shield-alert', label: 'Keamanan', Icon: ShieldAlert },
    { value: 'flame', label: 'Proteksi Api', Icon: Flame },
    { value: 'sun', label: 'Penerangan', Icon: Sun },
    { value: 'volume-2', label: 'Audio', Icon: Volume2 },
];

const ICON_MAP: Record<
    string,
    ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
> = Object.fromEntries(
    CURATED_CATEGORY_ICONS.map((item) => [item.value, item.Icon]),
);

export function DamageCategoryIcon({
    name,
    className = 'h-4 w-4',
}: {
    name: string;
    className?: string;
}) {
    const normalized = name.trim().toLowerCase();
    const Icon = ICON_MAP[normalized] ?? Tag;

    return <Icon aria-hidden={true} className={className} />;
}
