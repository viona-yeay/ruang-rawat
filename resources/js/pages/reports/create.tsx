import { Link, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    BellRing,
    Building2,
    Camera,
    Check,
    CheckCircle2,
    Clock3,
    Eye,
    FilePlus2,
    ImagePlus,
    Info,
    MapPin,
    RefreshCw,
    Search,
    Send,
    ShieldCheck,
    Trash2,
    Wrench,
} from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import { DamageCategoryIcon } from '@/components/ruangrawat/damage-category-icon';
import { FacilityConditionBadge } from '@/components/ruangrawat/facility-condition-badge';
import {
    MASTER_ERROR_CLASS,
    MASTER_INPUT_CLASS,
    MASTER_SELECT_CLASS,
    MASTER_TEXTAREA_CLASS,
} from '@/components/ruangrawat/master-data-ui';
import { PriorityBadge } from '@/components/ruangrawat/priority-badge';
import { StatusBadge } from '@/components/ruangrawat/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type {
    ReportCreateFacilityOption,
    ReportCreatePageProps,
    ReportPriority,
    SafeDuplicateReportItem,
    SharedPageProps,
} from '@/types/ruangrawat';

const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
]);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

const PRIORITY_DESCRIPTIONS: Record<ReportPriority, string> = {
    rendah: 'Gangguan ringan yang tidak menghambat aktivitas utama ruangan.',
    sedang: 'Mengganggu kenyamanan atau kelancaran penggunaan fasilitas.',
    tinggi: 'Mendesak, menghentikan layanan utama, atau berisiko keselamatan.',
};

type PhotoPreviewItem = {
    id: string;
    file: File;
    previewUrl: string;
    sizeLabel: string;
};

type ReportFormData = {
    facility_id: string;
    damage_category_id: string;
    location_detail: string;
    priority: ReportPriority;
    description: string;
    photos: File[];
};

function formatFileSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isSupportedImageFile(file: File): boolean {
    if (file.type !== '') {
        return ALLOWED_MIME_TYPES.has(file.type.toLowerCase());
    }

    return ALLOWED_EXTENSIONS.test(file.name);
}

export default function CreateReportPage({
    buildings,
    rooms,
    facilities,
    categories,
    priorities,
    preselectedFacilityId,
    activeDuplicates,
}: ReportCreatePageProps) {
    const { auth } = usePage<SharedPageProps>().props;
    const role = auth.user?.role ?? 'pelapor';

    const initialFacility =
        preselectedFacilityId !== null
            ? (facilities.find((item) => item.id === preselectedFacilityId) ??
              null)
            : null;

    const initialAutoLocation = initialFacility?.location_label ?? '';
    const initialAutoCategory =
        initialFacility?.default_category_id !== null &&
        initialFacility?.default_category_id !== undefined
            ? String(initialFacility.default_category_id)
            : '';

    const [facilitySearch, setFacilitySearch] = useState('');
    const [selectedBuildingId, setSelectedBuildingId] = useState(
        initialFacility?.building_id ? String(initialFacility.building_id) : '',
    );
    const [selectedRoomId, setSelectedRoomId] = useState(
        initialFacility ? String(initialFacility.room_id) : '',
    );

    const [duplicates, setDuplicates] =
        useState<SafeDuplicateReportItem[]>(activeDuplicates);
    const [duplicatesStatus, setDuplicatesStatus] = useState<
        'idle' | 'loading' | 'ready' | 'error'
    >(initialFacility ? 'ready' : 'idle');
    const [duplicatesError, setDuplicatesError] = useState<string | null>(null);
    const [watchError, setWatchError] = useState<string | null>(null);
    const [allowNewReport, setAllowNewReport] = useState(false);
    const [watchingReportId, setWatchingReportId] = useState<number | null>(
        null,
    );

    const [photoItems, setPhotoItems] = useState<PhotoPreviewItem[]>([]);
    const [photoClientError, setPhotoClientError] = useState<string | null>(
        null,
    );

    const lastAutoLocationRef = useRef<string>(initialAutoLocation);
    const lastAutoCategoryRef = useRef<string>(initialAutoCategory);
    const abortControllerRef = useRef<AbortController | null>(null);
    const previewUrlsRef = useRef<string[]>([]);
    const galleryInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);

    const searchInputId = useId();
    const buildingSelectId = useId();
    const roomSelectId = useId();
    const facilitySelectId = useId();
    const categorySelectId = useId();
    const locationInputId = useId();
    const descriptionInputId = useId();
    const galleryInputId = useId();
    const cameraInputId = useId();

    const form = useForm<ReportFormData>({
        facility_id: initialFacility ? String(initialFacility.id) : '',
        damage_category_id: initialAutoCategory,
        location_detail: initialAutoLocation,
        priority: 'sedang',
        description: '',
        photos: [],
    });

    useEffect(() => {
        previewUrlsRef.current = photoItems.map((item) => item.previewUrl);
    }, [photoItems]);

    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();

            for (const url of previewUrlsRef.current) {
                URL.revokeObjectURL(url);
            }
        };
    }, []);

    const normalizedSearch = facilitySearch.trim().toLowerCase();

    const filteredRooms = useMemo(
        () =>
            selectedBuildingId === ''
                ? rooms
                : rooms.filter(
                      (room) => String(room.building_id) === selectedBuildingId,
                  ),
        [rooms, selectedBuildingId],
    );

    const searchFacilities = useMemo(() => {
        if (normalizedSearch === '') {
            return [];
        }

        return facilities.filter((facility) =>
            [
                facility.asset_code,
                facility.name,
                facility.building_code,
                facility.building_name,
                facility.room_name,
                facility.room_floor,
                facility.default_category_name ?? '',
            ]
                .join(' ')
                .toLowerCase()
                .includes(normalizedSearch),
        );
    }, [facilities, normalizedSearch]);

    const dropdownFacilities = useMemo(
        () =>
            facilities.filter((facility) => {
                if (
                    selectedBuildingId !== '' &&
                    String(facility.building_id ?? '') !== selectedBuildingId
                ) {
                    return false;
                }

                if (
                    selectedRoomId !== '' &&
                    String(facility.room_id) !== selectedRoomId
                ) {
                    return false;
                }

                return true;
            }),
        [facilities, selectedBuildingId, selectedRoomId],
    );

    const selectedFacility =
        form.data.facility_id !== ''
            ? (facilities.find(
                  (item) => String(item.id) === form.data.facility_id,
              ) ?? null)
            : null;

    const selectedCategory =
        form.data.damage_category_id !== ''
            ? (categories.find(
                  (item) => String(item.id) === form.data.damage_category_id,
              ) ?? null)
            : null;

    const selectedPriorityOption =
        priorities.find((item) => item.value === form.data.priority) ??
        priorities[1] ??
        priorities[0];

    const serverPhotoErrors = Object.entries(form.errors)
        .filter(([key]) => key === 'photos' || key.startsWith('photos.'))
        .map(([, message]) => message);

    const hasUnconfirmedDuplicates = duplicates.length > 0 && !allowNewReport;

    const isSubmitDisabled =
        form.processing ||
        form.data.facility_id === '' ||
        hasUnconfirmedDuplicates;

    async function fetchActiveDuplicates(facilityId: string) {
        abortControllerRef.current?.abort();

        if (facilityId === '') {
            setDuplicates([]);
            setDuplicatesStatus('idle');
            setDuplicatesError(null);

            return;
        }

        const controller = new AbortController();
        abortControllerRef.current = controller;

        setDuplicatesStatus('loading');
        setDuplicatesError(null);

        try {
            const response = await fetch(
                `/facilities/${facilityId}/active-reports`,
                {
                    headers: {
                        Accept: 'application/json',
                    },
                    signal: controller.signal,
                },
            );

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = (await response.json()) as {
                duplicates?: SafeDuplicateReportItem[];
            };

            if (controller.signal.aborted) {
                return;
            }

            setDuplicates(
                Array.isArray(data.duplicates) ? data.duplicates : [],
            );
            setDuplicatesStatus('ready');
        } catch (error) {
            if (
                controller.signal.aborted ||
                (error instanceof DOMException && error.name === 'AbortError')
            ) {
                return;
            }

            setDuplicates([]);
            setDuplicatesStatus('error');
            setDuplicatesError(
                'Gagal memeriksa laporan aktif pada fasilitas ini. Anda dapat memuat ulang atau melanjutkan pengisian laporan.',
            );
        }
    }

    function applySelectedFacility(
        facility: ReportCreateFacilityOption | null,
    ) {
        if (!facility) {
            abortControllerRef.current?.abort();
            abortControllerRef.current = null;
            form.setData('facility_id', '');
            setDuplicates([]);
            setDuplicatesStatus('idle');
            setDuplicatesError(null);
            setWatchError(null);
            setAllowNewReport(false);

            return;
        }

        setSelectedBuildingId(
            facility.building_id ? String(facility.building_id) : '',
        );
        setSelectedRoomId(String(facility.room_id));
        setWatchError(null);
        setAllowNewReport(false);

        const nextAutoLocation = facility.location_label;
        const nextAutoCategory =
            facility.default_category_id !== null
                ? String(facility.default_category_id)
                : '';

        const shouldUpdateLocation =
            form.data.location_detail.trim() === '' ||
            form.data.location_detail === lastAutoLocationRef.current;

        const shouldUpdateCategory =
            form.data.damage_category_id === '' ||
            form.data.damage_category_id === lastAutoCategoryRef.current;

        form.setData((previous) => ({
            ...previous,
            facility_id: String(facility.id),
            location_detail: shouldUpdateLocation
                ? nextAutoLocation
                : previous.location_detail,
            damage_category_id: shouldUpdateCategory
                ? nextAutoCategory
                : previous.damage_category_id,
        }));

        if (shouldUpdateLocation) {
            lastAutoLocationRef.current = nextAutoLocation;
        }

        if (shouldUpdateCategory) {
            lastAutoCategoryRef.current = nextAutoCategory;
        }

        form.clearErrors('facility_id');

        if (shouldUpdateLocation) {
            form.clearErrors('location_detail');
        }

        if (shouldUpdateCategory) {
            form.clearErrors('damage_category_id');
        }

        void fetchActiveDuplicates(String(facility.id));
    }

    function handleBuildingChange(nextBuildingId: string) {
        setSelectedBuildingId(nextBuildingId);

        const nextRooms =
            nextBuildingId === ''
                ? rooms
                : rooms.filter(
                      (room) => String(room.building_id) === nextBuildingId,
                  );

        const currentRoomStillValid = nextRooms.some(
            (room) => String(room.id) === selectedRoomId,
        );

        if (!currentRoomStillValid) {
            setSelectedRoomId('');
        }

        if (
            selectedFacility &&
            nextBuildingId !== '' &&
            String(selectedFacility.building_id ?? '') !== nextBuildingId
        ) {
            applySelectedFacility(null);
        }
    }

    function handleRoomChange(nextRoomId: string) {
        setSelectedRoomId(nextRoomId);

        if (nextRoomId !== '') {
            const matchedRoom = rooms.find(
                (room) => String(room.id) === nextRoomId,
            );

            if (matchedRoom) {
                setSelectedBuildingId(String(matchedRoom.building_id));
            }
        }

        if (
            selectedFacility &&
            nextRoomId !== '' &&
            String(selectedFacility.room_id) !== nextRoomId
        ) {
            applySelectedFacility(null);
        }
    }

    function handleFacilitySelectChange(nextFacilityId: string) {
        if (nextFacilityId === '') {
            applySelectedFacility(null);

            return;
        }

        const matched =
            facilities.find((item) => String(item.id) === nextFacilityId) ??
            null;
        applySelectedFacility(matched);
    }

    function handleWatchReport(reportId: number) {
        if (watchingReportId !== null) {
            return;
        }

        setWatchError(null);
        setWatchingReportId(reportId);

        router.post(
            `/reports/${reportId}/watch`,
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    setWatchError(null);
                    setDuplicates((previous) =>
                        previous.map((item) =>
                            item.id === reportId
                                ? { ...item, is_watching: true }
                                : item,
                        ),
                    );

                    if (form.data.facility_id !== '') {
                        void fetchActiveDuplicates(form.data.facility_id);
                    }
                },
                onError: (errors) => {
                    setWatchError(
                        errors.report ??
                            'Gagal memperbarui status pantauan laporan.',
                    );

                    if (form.data.facility_id !== '') {
                        void fetchActiveDuplicates(form.data.facility_id);
                    }
                },
                onFinish: () => {
                    setWatchingReportId(null);
                },
            },
        );
    }

    function handleUnwatchReport(reportId: number) {
        if (watchingReportId !== null) {
            return;
        }

        setWatchError(null);
        setWatchingReportId(reportId);

        router.delete(`/reports/${reportId}/watch`, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                setWatchError(null);
                setDuplicates((previous) =>
                    previous.map((item) =>
                        item.id === reportId
                            ? { ...item, is_watching: false }
                            : item,
                    ),
                );

                if (form.data.facility_id !== '') {
                    void fetchActiveDuplicates(form.data.facility_id);
                }
            },
            onError: (errors) => {
                setWatchError(
                    errors.report ??
                        'Gagal memperbarui status pantauan laporan.',
                );

                if (form.data.facility_id !== '') {
                    void fetchActiveDuplicates(form.data.facility_id);
                }
            },
            onFinish: () => {
                setWatchingReportId(null);
            },
        });
    }

    function handlePhotoSelection(event: ChangeEvent<HTMLInputElement>) {
        const pickedFiles = Array.from(event.target.files ?? []);
        event.target.value = '';

        if (pickedFiles.length === 0) {
            return;
        }

        setPhotoClientError(null);
        form.clearErrors('photos');

        const remainingSlots = MAX_PHOTOS - photoItems.length;

        if (remainingSlots <= 0) {
            setPhotoClientError(
                'Maksimal 3 foto kerusakan yang dapat dilampirkan. Hapus salah satu foto terlebih dahulu.',
            );

            return;
        }

        const errors: string[] = [];
        const accepted: PhotoPreviewItem[] = [];

        for (const file of pickedFiles) {
            if (accepted.length >= remainingSlots) {
                errors.push(
                    'Maksimal 3 foto kerusakan diperbolehkan. Kelebihan berkas tidak ditambahkan.',
                );
                break;
            }

            if (!isSupportedImageFile(file)) {
                errors.push(
                    `"${file.name}" ditolak: format foto harus JPG, JPEG, PNG, atau WEBP.`,
                );
                continue;
            }

            if (file.size > MAX_PHOTO_BYTES) {
                errors.push(
                    `"${file.name}" ditolak: ukuran foto melebihi batas maksimal 5 MB.`,
                );
                continue;
            }

            accepted.push({
                id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                file,
                previewUrl: URL.createObjectURL(file),
                sizeLabel: formatFileSize(file.size),
            });
        }

        if (errors.length > 0) {
            setPhotoClientError(errors[0]);
        }

        if (accepted.length > 0) {
            const nextItems = [...photoItems, ...accepted];
            setPhotoItems(nextItems);
            form.setData(
                'photos',
                nextItems.map((item) => item.file),
            );
        }
    }

    function handleRemovePhoto(itemId: string) {
        const target = photoItems.find((item) => item.id === itemId);

        if (target) {
            URL.revokeObjectURL(target.previewUrl);
        }

        const nextItems = photoItems.filter((item) => item.id !== itemId);
        setPhotoItems(nextItems);
        setPhotoClientError(null);
        form.clearErrors('photos');
        form.setData(
            'photos',
            nextItems.map((item) => item.file),
        );
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (isSubmitDisabled) {
            return;
        }

        form.transform((data) => ({
            facility_id: data.facility_id,
            damage_category_id: data.damage_category_id,
            location_detail: data.location_detail,
            priority: data.priority,
            description: data.description,
            ...(data.photos.length > 0 ? { photos: data.photos } : {}),
        }));

        form.post('/reports', {
            forceFormData: true,
            preserveScroll: true,
        });
    }

    return (
        <RuangRawatShell title="Buat Laporan Kerusakan">
            <section data-ui="hero-header">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <Link
                        href="/facilities"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.2] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                    >
                        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                        <span>Direktori Fasilitas & QR</span>
                    </Link>

                    <Link
                        href="/dashboard"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/[0.2] focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:outline-none"
                    >
                        <span>Kembali ke Ringkasan</span>
                    </Link>
                </div>

                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="min-w-0">
                        <h1 className="text-[30px] leading-[1.12] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                            Buat Laporan Kerusakan
                        </h1>
                        <p className="mt-1.5 max-w-2xl text-[13px] font-normal text-white/90">
                            Pilih aset fasilitas kampus yang mengalami kendala,
                            periksa tiket aktif serupa agar tidak terjadi
                            duplikasi, dan unggah foto kondisi terkini.
                        </p>
                    </div>
                </div>
            </section>

            <form
                onSubmit={handleSubmit}
                className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]"
                noValidate
            >
                <div className="min-w-0 space-y-4">
                    <BentoCard
                        title="1. Pilih Fasilitas & Lokasi"
                        subtitle="Cari langsung atau telusuri berdasarkan gedung dan ruangan"
                        icon={
                            <Building2 aria-hidden="true" className="h-4 w-4" />
                        }
                    >
                        <div className="space-y-4">
                            <div>
                                <Label
                                    htmlFor={searchInputId}
                                    className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                                >
                                    Pencarian Cepat Fasilitas
                                </Label>
                                <div className="relative">
                                    <Search
                                        aria-hidden="true"
                                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#566b72]"
                                    />
                                    <Input
                                        id={searchInputId}
                                        type="search"
                                        value={facilitySearch}
                                        onChange={(event) =>
                                            setFacilitySearch(
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Ketik kode aset, nama fasilitas, ruangan, atau gedung..."
                                        className={cn(
                                            MASTER_INPUT_CLASS,
                                            'pl-10',
                                        )}
                                    />
                                </div>
                            </div>

                            {normalizedSearch !== '' ? (
                                <div className="rounded-[16px] border border-[#dce6e9] bg-[#f8fbfc] p-3">
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <span className="text-[11.5px] font-medium text-[#475d64] tabular-nums">
                                            {searchFacilities.length} fasilitas
                                            cocok dengan "{facilitySearch}"
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setFacilitySearch('')
                                            }
                                            className="text-[11.5px] font-medium text-[#176c74] hover:underline"
                                        >
                                            Bersihkan pencarian
                                        </button>
                                    </div>

                                    {searchFacilities.length === 0 ? (
                                        <p className="py-3 text-center text-[12.5px] text-[#566b72]">
                                            Tidak ada fasilitas yang cocok
                                            dengan "{facilitySearch}".
                                        </p>
                                    ) : (
                                        <ul className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                                            {searchFacilities.map(
                                                (facility) => {
                                                    const isSelected =
                                                        String(facility.id) ===
                                                        form.data.facility_id;

                                                    return (
                                                        <li key={facility.id}>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    applySelectedFacility(
                                                                        facility,
                                                                    )
                                                                }
                                                                className={cn(
                                                                    'flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[12px] border px-3 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                                                    isSelected
                                                                        ? 'border-[#17878f] bg-[#eaf6f6]'
                                                                        : 'border-[#e2eaec] bg-white hover:border-[#b7d6da]',
                                                                )}
                                                            >
                                                                <div className="min-w-0">
                                                                    <p className="truncate text-[13px] font-medium text-[#17252c]">
                                                                        {
                                                                            facility.asset_code
                                                                        }{' '}
                                                                        ·{' '}
                                                                        {
                                                                            facility.name
                                                                        }
                                                                    </p>
                                                                    <p className="truncate text-[11.5px] text-[#566b72]">
                                                                        {
                                                                            facility.building_code
                                                                        }{' '}
                                                                        ·{' '}
                                                                        {
                                                                            facility.location_label
                                                                        }
                                                                    </p>
                                                                </div>
                                                                <FacilityConditionBadge
                                                                    condition={
                                                                        facility.condition_status
                                                                    }
                                                                />
                                                            </button>
                                                        </li>
                                                    );
                                                },
                                            )}
                                        </ul>
                                    )}
                                </div>
                            ) : null}

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <Label
                                        htmlFor={buildingSelectId}
                                        className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                                    >
                                        Gedung
                                    </Label>
                                    <select
                                        id={buildingSelectId}
                                        value={selectedBuildingId}
                                        onChange={(event) =>
                                            handleBuildingChange(
                                                event.target.value,
                                            )
                                        }
                                        className={MASTER_SELECT_CLASS}
                                    >
                                        <option value="">Semua Gedung</option>
                                        {buildings.map((building) => (
                                            <option
                                                key={building.id}
                                                value={String(building.id)}
                                            >
                                                {building.code} ·{' '}
                                                {building.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <Label
                                        htmlFor={roomSelectId}
                                        className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                                    >
                                        Ruangan
                                    </Label>
                                    <select
                                        id={roomSelectId}
                                        value={selectedRoomId}
                                        onChange={(event) =>
                                            handleRoomChange(event.target.value)
                                        }
                                        className={MASTER_SELECT_CLASS}
                                    >
                                        <option value="">Semua Ruangan</option>
                                        {filteredRooms.map((room) => (
                                            <option
                                                key={room.id}
                                                value={String(room.id)}
                                            >
                                                {room.name} ({room.floor})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <Label
                                    htmlFor={facilitySelectId}
                                    className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                                >
                                    Fasilitas / Aset{' '}
                                    <span className="text-[#b91c1c]">*</span>
                                </Label>
                                <select
                                    id={facilitySelectId}
                                    value={form.data.facility_id}
                                    onChange={(event) =>
                                        handleFacilitySelectChange(
                                            event.target.value,
                                        )
                                    }
                                    aria-invalid={Boolean(
                                        form.errors.facility_id,
                                    )}
                                    className={MASTER_SELECT_CLASS}
                                >
                                    <option value="">
                                        Pilih fasilitas yang rusak...
                                    </option>
                                    {dropdownFacilities.map((facility) => (
                                        <option
                                            key={facility.id}
                                            value={String(facility.id)}
                                        >
                                            {facility.asset_code} —{' '}
                                            {facility.name} (
                                            {facility.room_name})
                                        </option>
                                    ))}
                                </select>
                                <InputError
                                    message={form.errors.facility_id}
                                    className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                                />
                            </div>

                            {selectedFacility ? (
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#dce6e9] bg-[#f4f9fa] px-3.5 py-2.5 text-[12px]">
                                    <div className="min-w-0">
                                        <p className="font-medium text-[#17252c]">
                                            {selectedFacility.asset_code} ·{' '}
                                            {selectedFacility.name}
                                        </p>
                                        <p className="mt-0.5 flex items-center gap-1.5 text-[#566b72]">
                                            <MapPin
                                                aria-hidden="true"
                                                className="h-3.5 w-3.5 shrink-0 text-[#17878f]"
                                            />
                                            <span className="truncate">
                                                {selectedFacility.building_name}{' '}
                                                ·{' '}
                                                {
                                                    selectedFacility.location_label
                                                }
                                            </span>
                                        </p>
                                    </div>
                                    <FacilityConditionBadge
                                        condition={
                                            selectedFacility.condition_status
                                        }
                                    />
                                </div>
                            ) : null}

                            {duplicatesStatus === 'loading' ? (
                                <div
                                    role="status"
                                    aria-busy="true"
                                    className="flex items-center gap-2.5 rounded-[16px] border border-[#dce6e9] bg-[#f8fbfc] p-4 text-[13px] text-[#475d64]"
                                >
                                    <Spinner aria-hidden="true" />
                                    <span>
                                        Memeriksa laporan aktif pada fasilitas
                                        ini...
                                    </span>
                                </div>
                            ) : null}

                            {duplicatesStatus === 'error' && duplicatesError ? (
                                <div
                                    role="alert"
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#fecaca] bg-[#fef2f2] p-4 text-[12.5px] text-[#991b1b]"
                                >
                                    <div className="flex items-start gap-2.5">
                                        <AlertTriangle
                                            aria-hidden="true"
                                            className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]"
                                        />
                                        <span>{duplicatesError}</span>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() =>
                                            void fetchActiveDuplicates(
                                                form.data.facility_id,
                                            )
                                        }
                                        className="min-h-[44px] rounded-full border-[#fca5a5] bg-white px-4 text-[12px] font-medium text-[#991b1b] hover:bg-[#fee2e2]"
                                    >
                                        <RefreshCw
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5"
                                        />
                                        <span>Muat Ulang</span>
                                    </Button>
                                </div>
                            ) : null}

                            {duplicatesStatus === 'ready' &&
                            duplicates.length === 0 ? (
                                <div className="space-y-2.5">
                                    {watchError ? (
                                        <div
                                            role="alert"
                                            className="flex items-start gap-2.5 rounded-[14px] border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-[12.5px] font-medium text-[#991b1b]"
                                        >
                                            <AlertTriangle
                                                aria-hidden="true"
                                                className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]"
                                            />
                                            <span>{watchError}</span>
                                        </div>
                                    ) : null}

                                    <div
                                        role="status"
                                        aria-live="polite"
                                        className="flex items-center gap-2.5 rounded-[14px] border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 text-[12.5px] text-[#166534]"
                                    >
                                        <CheckCircle2
                                            aria-hidden="true"
                                            className="h-4 w-4 shrink-0 text-[#16a34a]"
                                        />
                                        <span>
                                            Belum ada laporan aktif pada
                                            fasilitas ini. Anda dapat langsung
                                            mengirim tiket baru.
                                        </span>
                                    </div>
                                </div>
                            ) : null}

                            {duplicatesStatus === 'ready' &&
                            duplicates.length > 0 ? (
                                <section
                                    aria-label="Deteksi laporan duplikat aktif"
                                    aria-live="polite"
                                    className="rounded-[18px] border border-[#f59e0b]/45 bg-[#fffbeb] p-4"
                                >
                                    {watchError ? (
                                        <div
                                            role="alert"
                                            className="mb-3 flex items-start gap-2.5 rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-3 py-2.5 text-[12.5px] font-medium text-[#991b1b]"
                                        >
                                            <AlertTriangle
                                                aria-hidden="true"
                                                className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]"
                                            />
                                            <span>{watchError}</span>
                                        </div>
                                    ) : null}
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-start gap-2.5">
                                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#fef3c7] text-[#b45309]">
                                                <AlertTriangle
                                                    aria-hidden="true"
                                                    className="h-4 w-4"
                                                />
                                            </span>
                                            <div className="min-w-0">
                                                <h3 className="text-[14px] font-semibold text-[#78350f]">
                                                    Ditemukan{' '}
                                                    {duplicates.length} Laporan
                                                    Aktif pada Fasilitas Ini
                                                </h3>
                                                <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#92400e]">
                                                    Jika kerusakan yang Anda
                                                    temukan sama, ikuti laporan
                                                    yang sudah ada untuk
                                                    menerima pembaruan status
                                                    tanpa membuat antrean ganda.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-3 flex items-start gap-2 rounded-[12px] border border-[#fde68a] bg-white/75 px-3 py-2 text-[11.5px] text-[#78350f]">
                                        <ShieldCheck
                                            aria-hidden="true"
                                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b45309]"
                                        />
                                        <span>
                                            Demi privasi pengguna, identitas
                                            pelapor dan foto bukti laporan lain
                                            tidak ditampilkan di sini.
                                        </span>
                                    </div>

                                    <ul className="mt-3 space-y-2.5">
                                        {duplicates.map((duplicate) => {
                                            const isBusy =
                                                watchingReportId ===
                                                duplicate.id;

                                            return (
                                                <li
                                                    key={duplicate.id}
                                                    className="rounded-[14px] border border-[#fde68a] bg-white p-3.5 shadow-2xs"
                                                >
                                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className="rounded-[8px] bg-[#f8fbfc] px-2 py-0.5 text-[12px] font-semibold text-[#176c74] tabular-nums ring-1 ring-[#dce6e9]">
                                                                {duplicate.code}
                                                            </span>
                                                            <StatusBadge
                                                                status={
                                                                    duplicate.status
                                                                }
                                                            />
                                                            <PriorityBadge
                                                                priority={
                                                                    duplicate.priority
                                                                }
                                                            />
                                                        </div>

                                                        {duplicate.created_at_human ? (
                                                            <span className="text-[11px] text-[#566b72]">
                                                                {
                                                                    duplicate.created_at_human
                                                                }
                                                            </span>
                                                        ) : null}
                                                    </div>

                                                    <p className="mt-2 text-[13px] leading-relaxed break-words text-[#17252c]">
                                                        {
                                                            duplicate.description_excerpt
                                                        }
                                                    </p>

                                                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#f1f5f6] pt-2.5 text-[11.5px] text-[#475d64]">
                                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                            {duplicate.category_name ? (
                                                                <span>
                                                                    Kategori:{' '}
                                                                    <strong className="font-medium text-[#17252c]">
                                                                        {
                                                                            duplicate.category_name
                                                                        }
                                                                    </strong>
                                                                </span>
                                                            ) : null}
                                                            <span>
                                                                Lokasi:{' '}
                                                                <strong className="font-medium text-[#17252c]">
                                                                    {
                                                                        duplicate.location_detail
                                                                    }
                                                                </strong>
                                                            </span>
                                                            <span>
                                                                Teknisi:{' '}
                                                                <strong className="font-medium text-[#17252c]">
                                                                    {duplicate.assigned_technician_name ??
                                                                        'Menunggu penugasan'}
                                                                </strong>
                                                            </span>
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-2">
                                                            {duplicate.is_owner ? (
                                                                <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#eaf6f6] px-3 text-[11.5px] font-medium text-[#176c74]">
                                                                    <Check
                                                                        aria-hidden="true"
                                                                        className="h-3.5 w-3.5"
                                                                    />
                                                                    <span>
                                                                        Laporan
                                                                        Anda
                                                                    </span>
                                                                </span>
                                                            ) : role !==
                                                              'pelapor' ? (
                                                                <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#f1f5f9] px-3 text-[11.5px] font-medium text-[#475569]">
                                                                    <Eye
                                                                        aria-hidden="true"
                                                                        className="h-3.5 w-3.5"
                                                                    />
                                                                    <span>
                                                                        Tiket
                                                                        Aktif
                                                                    </span>
                                                                </span>
                                                            ) : duplicate.is_watching ? (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        disabled
                                                                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 text-[12px] font-medium text-[#166534] opacity-100"
                                                                    >
                                                                        <Check
                                                                            aria-hidden="true"
                                                                            className="h-3.5 w-3.5"
                                                                        />
                                                                        <span>
                                                                            Sudah
                                                                            Diikuti
                                                                        </span>
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={
                                                                            isBusy
                                                                        }
                                                                        onClick={() =>
                                                                            handleUnwatchReport(
                                                                                duplicate.id,
                                                                            )
                                                                        }
                                                                        className="inline-flex min-h-[44px] items-center rounded-full border border-[#d6e1e4] bg-white px-3 text-[11.5px] font-medium text-[#475d64] transition-colors hover:bg-[#f1f5f6] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none disabled:opacity-60"
                                                                    >
                                                                        Batal
                                                                        Ikuti
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        isBusy
                                                                    }
                                                                    onClick={() =>
                                                                        handleWatchReport(
                                                                            duplicate.id,
                                                                        )
                                                                    }
                                                                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#183842] px-4 text-[12px] font-medium text-white shadow-2xs transition-colors hover:bg-[#1f4956] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none disabled:opacity-60"
                                                                >
                                                                    {isBusy ? (
                                                                        <Spinner aria-hidden="true" />
                                                                    ) : (
                                                                        <BellRing
                                                                            aria-hidden="true"
                                                                            className="h-3.5 w-3.5"
                                                                        />
                                                                    )}
                                                                    <span>
                                                                        Ikuti
                                                                        Laporan
                                                                        Ini
                                                                    </span>
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>

                                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#fde68a] pt-3">
                                        <p className="text-[12px] text-[#78350f]">
                                            {allowNewReport
                                                ? 'Konfirmasi aktif: laporan baru akan tetap dibuat untuk kerusakan yang berbeda.'
                                                : 'Masalah berbeda dari daftar di atas? Aktifkan konfirmasi untuk membuat laporan baru.'}
                                        </p>
                                        <button
                                            type="button"
                                            aria-pressed={allowNewReport}
                                            onClick={() =>
                                                setAllowNewReport(
                                                    (previous) => !previous,
                                                )
                                            }
                                            className={cn(
                                                'inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-[12.5px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                                allowNewReport
                                                    ? 'border-[#176c74] bg-[#176c74] text-white'
                                                    : 'border-[#d97706] bg-white text-[#92400e] hover:bg-[#fef3c7]',
                                            )}
                                        >
                                            {allowNewReport ? (
                                                <Check
                                                    aria-hidden="true"
                                                    className="h-4 w-4"
                                                />
                                            ) : (
                                                <FilePlus2
                                                    aria-hidden="true"
                                                    className="h-4 w-4"
                                                />
                                            )}
                                            <span>Tetap Buat Laporan Baru</span>
                                        </button>
                                    </div>
                                </section>
                            ) : null}
                        </div>
                    </BentoCard>

                    <BentoCard
                        title="2. Detail Kerusakan & Prioritas"
                        subtitle="Lengkapi kategori, lokasi spesifik, urgensi, dan kronologi kerusakan"
                        icon={<Wrench aria-hidden="true" className="h-4 w-4" />}
                    >
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <Label
                                        htmlFor={categorySelectId}
                                        className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                                    >
                                        Kategori Kerusakan{' '}
                                        <span className="text-[#b91c1c]">
                                            *
                                        </span>
                                    </Label>
                                    <select
                                        id={categorySelectId}
                                        value={form.data.damage_category_id}
                                        onChange={(event) => {
                                            form.setData(
                                                'damage_category_id',
                                                event.target.value,
                                            );
                                            form.clearErrors(
                                                'damage_category_id',
                                            );
                                        }}
                                        aria-invalid={Boolean(
                                            form.errors.damage_category_id,
                                        )}
                                        className={MASTER_SELECT_CLASS}
                                    >
                                        <option value="">
                                            Pilih kategori kerusakan...
                                        </option>
                                        {categories.map((category) => (
                                            <option
                                                key={category.id}
                                                value={String(category.id)}
                                            >
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError
                                        message={form.errors.damage_category_id}
                                        className={cn(
                                            MASTER_ERROR_CLASS,
                                            'mt-1.5',
                                        )}
                                    />
                                </div>

                                <div>
                                    <Label
                                        htmlFor={locationInputId}
                                        className="mb-1.5 block text-[12.5px] font-medium text-[#1a2c33]"
                                    >
                                        Detail Lokasi Spesifik{' '}
                                        <span className="text-[#b91c1c]">
                                            *
                                        </span>
                                    </Label>
                                    <Input
                                        id={locationInputId}
                                        type="text"
                                        maxLength={255}
                                        value={form.data.location_detail}
                                        onChange={(event) => {
                                            form.setData(
                                                'location_detail',
                                                event.target.value,
                                            );
                                            form.clearErrors('location_detail');
                                        }}
                                        placeholder="Contoh: Ruang 201 · Lantai 2, dekat papan tulis"
                                        aria-invalid={Boolean(
                                            form.errors.location_detail,
                                        )}
                                        className={MASTER_INPUT_CLASS}
                                    />
                                    <InputError
                                        message={form.errors.location_detail}
                                        className={cn(
                                            MASTER_ERROR_CLASS,
                                            'mt-1.5',
                                        )}
                                    />
                                </div>
                            </div>

                            <fieldset>
                                <legend className="mb-2 text-[12.5px] font-medium text-[#1a2c33]">
                                    Tingkat Prioritas & Target SLA{' '}
                                    <span className="text-[#b91c1c]">*</span>
                                </legend>
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                    {priorities.map((option) => {
                                        const selected =
                                            form.data.priority === option.value;

                                        return (
                                            <label
                                                key={option.value}
                                                className={cn(
                                                    'flex min-h-[44px] cursor-pointer flex-col justify-between rounded-[16px] border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-[#17878f]',
                                                    selected
                                                        ? 'border-[#17878f] bg-[#eaf6f6] shadow-2xs'
                                                        : 'border-[#dce6e9] bg-[#f8fbfc] hover:border-[#b7d6da] hover:bg-white',
                                                )}
                                            >
                                                <input
                                                    type="radio"
                                                    name="priority"
                                                    value={option.value}
                                                    checked={selected}
                                                    onChange={() => {
                                                        form.setData(
                                                            'priority',
                                                            option.value,
                                                        );
                                                        form.clearErrors(
                                                            'priority',
                                                        );
                                                    }}
                                                    className="sr-only"
                                                />
                                                <div className="flex items-center justify-between gap-2">
                                                    <PriorityBadge
                                                        priority={option.value}
                                                    />
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#176c74] tabular-nums">
                                                        <Clock3
                                                            aria-hidden="true"
                                                            className="h-3 w-3"
                                                        />
                                                        {option.sla_hours} jam
                                                    </span>
                                                </div>
                                                <p className="mt-2 text-[11.5px] leading-relaxed text-[#475d64]">
                                                    {
                                                        PRIORITY_DESCRIPTIONS[
                                                            option.value
                                                        ]
                                                    }
                                                </p>
                                            </label>
                                        );
                                    })}
                                </div>
                                <InputError
                                    message={form.errors.priority}
                                    className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                                />
                            </fieldset>

                            <div>
                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                    <Label
                                        htmlFor={descriptionInputId}
                                        className="text-[12.5px] font-medium text-[#1a2c33]"
                                    >
                                        Deskripsi Kerusakan{' '}
                                        <span className="text-[#b91c1c]">
                                            *
                                        </span>
                                    </Label>
                                    <span className="text-[11px] text-[#566b72] tabular-nums">
                                        {form.data.description.length}/2000
                                        karakter (min. 10)
                                    </span>
                                </div>
                                <textarea
                                    id={descriptionInputId}
                                    rows={4}
                                    maxLength={2000}
                                    value={form.data.description}
                                    onChange={(event) => {
                                        form.setData(
                                            'description',
                                            event.target.value,
                                        );
                                        form.clearErrors('description');
                                    }}
                                    placeholder="Jelaskan kondisi kerusakan, gejala yang terlihat, dan dampaknya pada aktivitas ruangan..."
                                    aria-invalid={Boolean(
                                        form.errors.description,
                                    )}
                                    className={MASTER_TEXTAREA_CLASS}
                                />
                                <InputError
                                    message={form.errors.description}
                                    className={cn(MASTER_ERROR_CLASS, 'mt-1.5')}
                                />
                            </div>
                        </div>
                    </BentoCard>

                    <BentoCard
                        title="3. Foto Kondisi Kerusakan (Opsional)"
                        subtitle="Lampirkan hingga 3 foto before (JPG, JPEG, PNG, WEBP · maks. 5 MB/foto)"
                        icon={<Camera aria-hidden="true" className="h-4 w-4" />}
                    >
                        <div className="space-y-4">
                            <input
                                ref={galleryInputRef}
                                id={galleryInputId}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                multiple
                                onChange={handlePhotoSelection}
                                className="sr-only"
                            />
                            <input
                                ref={cameraInputRef}
                                id={cameraInputId}
                                type="file"
                                accept="image/*"
                                capture="environment"
                                onChange={handlePhotoSelection}
                                className="sr-only"
                            />

                            <div className="flex flex-wrap items-center gap-2.5 rounded-[16px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] p-4">
                                <button
                                    type="button"
                                    disabled={photoItems.length >= MAX_PHOTOS}
                                    onClick={() =>
                                        galleryInputRef.current?.click()
                                    }
                                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#183842] px-4 text-[12.5px] font-medium text-white shadow-2xs transition-colors hover:bg-[#1f4956] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none disabled:opacity-50"
                                >
                                    <ImagePlus
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    <span>
                                        Pilih Foto ({photoItems.length}/
                                        {MAX_PHOTOS})
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    disabled={photoItems.length >= MAX_PHOTOS}
                                    onClick={() =>
                                        cameraInputRef.current?.click()
                                    }
                                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#d6e1e4] bg-white px-4 text-[12.5px] font-medium text-[#1b3942] transition-colors hover:bg-[#eaf6f6] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none disabled:opacity-50"
                                >
                                    <Camera
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    <span>Ambil Foto Kamera</span>
                                </button>

                                <p className="w-full text-[11.5px] text-[#566b72]">
                                    Format yang didukung: JPG, JPEG, PNG, atau
                                    WEBP. Maksimal 3 berkas, masing-masing
                                    maksimal 5 MB.
                                </p>
                            </div>

                            {photoClientError ? (
                                <p role="alert" className={MASTER_ERROR_CLASS}>
                                    {photoClientError}
                                </p>
                            ) : null}

                            {serverPhotoErrors.length > 0 ? (
                                <div role="alert" className="space-y-1">
                                    {serverPhotoErrors.map((error, index) => (
                                        <p
                                            key={`${error}-${index}`}
                                            className={MASTER_ERROR_CLASS}
                                        >
                                            {error}
                                        </p>
                                    ))}
                                </div>
                            ) : null}

                            {photoItems.length > 0 ? (
                                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    {photoItems.map((item, index) => (
                                        <li
                                            key={item.id}
                                            className="overflow-hidden rounded-[16px] border border-[#dce6e9] bg-white"
                                        >
                                            <div className="aspect-[4/3] w-full overflow-hidden bg-[#edf2f4]">
                                                <img
                                                    src={item.previewUrl}
                                                    alt={`Pratinjau foto kerusakan ${index + 1}: ${item.file.name}`}
                                                    width={320}
                                                    height={240}
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                            <div className="flex items-center justify-between gap-2 p-2.5">
                                                <div className="min-w-0">
                                                    <p className="truncate text-[12px] font-medium text-[#17252c]">
                                                        {item.file.name}
                                                    </p>
                                                    <p className="text-[11px] text-[#566b72] tabular-nums">
                                                        {item.sizeLabel}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    aria-label={`Hapus foto ${item.file.name}`}
                                                    onClick={() =>
                                                        handleRemovePhoto(
                                                            item.id,
                                                        )
                                                    }
                                                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[#fecaca] bg-[#fef2f2] text-[#b91c1c] transition-colors hover:bg-[#fee2e2] focus-visible:ring-2 focus-visible:ring-[#b91c1c] focus-visible:outline-none"
                                                >
                                                    <Trash2
                                                        aria-hidden="true"
                                                        className="h-4 w-4"
                                                    />
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : null}
                        </div>
                    </BentoCard>

                    <div className="bento-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                        <div className="min-w-0 text-[12px] text-[#475d64]">
                            {hasUnconfirmedDuplicates ? (
                                <p className="font-medium text-[#b45309]">
                                    Ikuti salah satu laporan aktif di atas atau
                                    klik "Tetap Buat Laporan Baru" untuk
                                    mengaktifkan tombol kirim.
                                </p>
                            ) : (
                                <p>
                                    Pastikan fasilitas, kategori, lokasi, dan
                                    deskripsi sudah sesuai sebelum dikirim.
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <Link
                                href="/facilities"
                                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#d6e1e4] bg-white px-5 text-[13px] font-medium text-[#475d64] transition-colors hover:bg-[#f1f5f6] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                            >
                                Batal
                            </Link>

                            <Button
                                type="submit"
                                disabled={isSubmitDisabled}
                                className="min-h-[44px] rounded-full bg-[#183842] px-6 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.2)] hover:bg-[#1f4956]"
                            >
                                {form.processing ? (
                                    <Spinner aria-hidden="true" />
                                ) : (
                                    <Send
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                )}
                                <span>
                                    {form.processing
                                        ? 'Mengirim Laporan...'
                                        : 'Kirim Laporan Kerusakan'}
                                </span>
                            </Button>
                        </div>
                    </div>
                </div>

                <aside className="min-w-0 space-y-4">
                    <BentoCard
                        title="Ringkasan Pengajuan"
                        subtitle="Pratinjau tiket yang akan dikirim"
                        icon={<Info aria-hidden="true" className="h-4 w-4" />}
                    >
                        <dl className="space-y-3">
                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Fasilitas Terpilih
                                </dt>
                                <dd className="mt-1 text-[13.5px] font-medium text-[#17252c]">
                                    {selectedFacility
                                        ? `${selectedFacility.asset_code} · ${selectedFacility.name}`
                                        : 'Belum dipilih'}
                                </dd>
                                {selectedFacility ? (
                                    <dd className="mt-0.5 text-[12px] text-[#566b72]">
                                        {selectedFacility.building_name} ·{' '}
                                        {selectedFacility.location_label}
                                    </dd>
                                ) : null}
                            </div>

                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Kategori Kerusakan
                                </dt>
                                <dd className="mt-1.5">
                                    {selectedCategory ? (
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6e1e4] bg-white px-2.5 py-0.5 text-[12px] font-medium text-[#17252c]">
                                            <DamageCategoryIcon
                                                name={selectedCategory.icon}
                                                className="h-3.5 w-3.5 text-[#176c74]"
                                            />
                                            <span>{selectedCategory.name}</span>
                                        </span>
                                    ) : (
                                        <span className="text-[12.5px] text-[#566b72]">
                                            Belum dipilih
                                        </span>
                                    )}
                                </dd>
                            </div>

                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Prioritas & Target SLA
                                </dt>
                                <dd className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                                    <PriorityBadge
                                        priority={form.data.priority}
                                    />
                                    {selectedPriorityOption ? (
                                        <span className="text-[12px] font-medium text-[#176c74] tabular-nums">
                                            Target{' '}
                                            {selectedPriorityOption.sla_hours}{' '}
                                            jam
                                        </span>
                                    ) : null}
                                </dd>
                            </div>

                            <div className="rounded-[14px] bg-[#f5f8f9] p-3.5">
                                <dt className="text-[11px] font-medium tracking-wide text-[#566b72] uppercase">
                                    Lampiran Foto Before
                                </dt>
                                <dd className="mt-1 text-[13px] font-medium text-[#17252c] tabular-nums">
                                    {photoItems.length} dari {MAX_PHOTOS} foto
                                    terpasang
                                </dd>
                            </div>
                        </dl>
                    </BentoCard>

                    <BentoCard
                        title="Panduan Pelaporan Cepat"
                        subtitle="Membantu teknisi menindaklanjuti lebih akurat"
                        icon={
                            <ShieldCheck
                                aria-hidden="true"
                                className="h-4 w-4"
                            />
                        }
                    >
                        <ul className="space-y-2.5 text-[12.5px] leading-relaxed text-[#475d64]">
                            <li className="rounded-[12px] bg-[#f8fbfc] p-3">
                                <strong className="font-medium text-[#17252c]">
                                    Cek Tiket Aktif:
                                </strong>{' '}
                                Mengikuti tiket yang sudah ada membantu tim
                                sarpras memusatkan perbaikan pada satu tiket
                                tanpa duplikasi.
                            </li>
                            <li className="rounded-[12px] bg-[#f8fbfc] p-3">
                                <strong className="font-medium text-[#17252c]">
                                    Foto Jelas & Terarah:
                                </strong>{' '}
                                Sertakan foto bagian yang rusak dan area sekitar
                                agar teknisi dapat menyiapkan suku cadang sejak
                                awal.
                            </li>
                            <li className="rounded-[12px] bg-[#f8fbfc] p-3">
                                <strong className="font-medium text-[#17252c]">
                                    SLA Otomatis (WIB):
                                </strong>{' '}
                                Tenggat penanganan dihitung otomatis sejak
                                laporan dikirim sesuai prioritas yang dipilih.
                            </li>
                        </ul>
                    </BentoCard>
                </aside>
            </form>
        </RuangRawatShell>
    );
}
