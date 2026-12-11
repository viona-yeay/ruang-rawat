import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Printer, RotateCcw, X } from 'lucide-react';
import { useEffect } from 'react';
import {
    QrCodeSvgImage,
    resolveFacilityQrUrl,
} from '@/components/ruangrawat/qr-code-card';
import { RuangRawatSymbol } from '@/components/ruangrawat/ruangrawat-logo';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type {
    BuildingOption,
    FacilityCondition,
    FacilityConditionFilter,
    FacilityItem,
    MasterDataStatusFilter,
} from '@/types/ruangrawat';

type Props = {
    facilities: FacilityItem[];
    buildings: BuildingOption[];
    filters: {
        ids: number[];
        q: string;
        building_id: string;
        condition: FacilityConditionFilter;
        status: MasterDataStatusFilter;
        only_active: boolean;
    };
};

const CONDITION_LABELS: Record<FacilityCondition, string> = {
    normal: 'Normal',
    rusak: 'Rusak',
    dalam_perbaikan: 'Dalam Perbaikan',
};

const STATUS_LABELS: Record<Exclude<MasterDataStatusFilter, 'all'>, string> = {
    active: 'Aktif',
    inactive: 'Nonaktif',
};

export default function AdminFacilitiesQrPrintPage({
    facilities,
    buildings,
    filters,
}: Props) {
    useEffect(() => {
        if (typeof document === 'undefined') {
            return;
        }

        document.documentElement.classList.remove('dark');
        document.documentElement.style.colorScheme = 'light';
    }, []);

    function navigateWithPrintFilters(next: {
        ids?: number[];
        building_id?: string;
        only_active?: boolean;
        q?: string;
        condition?: FacilityConditionFilter;
        status?: MasterDataStatusFilter;
    }) {
        const params: Record<string, string> = {};
        const nextIds = next.ids ?? filters.ids;
        const nextBuildingId = next.building_id ?? filters.building_id;
        const nextOnlyActive = next.only_active ?? filters.only_active;
        const nextQuery = next.q ?? filters.q;
        const nextCondition = next.condition ?? filters.condition;
        const nextStatus = nextOnlyActive
            ? 'all'
            : (next.status ?? filters.status);

        if (nextIds.length > 0) {
            params.ids = nextIds.join(',');
        }

        if (nextQuery.trim() !== '') {
            params.q = nextQuery.trim();
        }

        if (nextBuildingId !== '') {
            params.building_id = nextBuildingId;
        }

        if (nextCondition !== 'all') {
            params.condition = nextCondition;
        }

        if (nextStatus !== 'all') {
            params.status = nextStatus;
        }

        if (nextOnlyActive) {
            params.only_active = '1';
        }

        router.get('/admin/facilities/qr-print', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    function resetAllFilters() {
        navigateWithPrintFilters({
            ids: [],
            building_id: '',
            only_active: false,
            q: '',
            condition: 'all',
            status: 'all',
        });
    }

    const activeBuilding = buildings.find(
        (building) => String(building.id) === filters.building_id,
    );

    const activeFilterChips: Array<{
        key: string;
        label: string;
        onRemove: () => void;
    }> = [];

    if (filters.ids.length > 0) {
        activeFilterChips.push({
            key: 'ids',
            label: `Pilihan: ${filters.ids.length} fasilitas`,
            onRemove: () => navigateWithPrintFilters({ ids: [] }),
        });
    }

    if (filters.q !== '') {
        activeFilterChips.push({
            key: 'q',
            label: `Cari: "${filters.q}"`,
            onRemove: () => navigateWithPrintFilters({ q: '' }),
        });
    }

    if (filters.condition !== 'all') {
        activeFilterChips.push({
            key: 'condition',
            label: `Kondisi: ${CONDITION_LABELS[filters.condition]}`,
            onRemove: () => navigateWithPrintFilters({ condition: 'all' }),
        });
    }

    if (filters.status !== 'all') {
        activeFilterChips.push({
            key: 'status',
            label: `Status: ${STATUS_LABELS[filters.status]}`,
            onRemove: () => navigateWithPrintFilters({ status: 'all' }),
        });
    }

    const hasFilters =
        activeFilterChips.length > 0 ||
        filters.building_id !== '' ||
        filters.only_active;

    const sheetSummaryParts: string[] = [];

    if (activeBuilding) {
        sheetSummaryParts.push(
            `${activeBuilding.code} · ${activeBuilding.name}`,
        );
    } else if (filters.ids.length > 0) {
        sheetSummaryParts.push(`${filters.ids.length} fasilitas dipilih`);
    } else {
        sheetSummaryParts.push('Seluruh gedung');
    }

    if (activeBuilding && filters.ids.length > 0) {
        sheetSummaryParts.push(`${filters.ids.length} fasilitas dipilih`);
    }

    if (filters.q !== '') {
        sheetSummaryParts.push(`Cari: "${filters.q}"`);
    }

    if (filters.condition !== 'all') {
        sheetSummaryParts.push(
            `Kondisi: ${CONDITION_LABELS[filters.condition]}`,
        );
    }

    if (filters.only_active) {
        sheetSummaryParts.push('Hanya aktif');
    } else if (filters.status !== 'all') {
        sheetSummaryParts.push(`Status: ${STATUS_LABELS[filters.status]}`);
    }

    const sheetSummaryText = sheetSummaryParts.join(' · ');

    return (
        <>
            <Head title="Cetak Label QR Fasilitas (A4)" />

            <div className="min-h-screen bg-[#f3f6f7] text-[#17252c] antialiased print:min-h-0 print:bg-white">
                <header className="sticky top-0 z-20 border-b border-[#dce6e9] bg-white/95 backdrop-blur-md print:hidden">
                    <div className="mx-auto max-w-[210mm] px-4 py-3.5 sm:px-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <Link
                                    href="/admin/facilities"
                                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#d6e1e4] bg-white px-4 text-[13px] font-medium text-[#1b3942] transition-colors hover:bg-[#f1f5f6] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                >
                                    <ArrowLeft
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    <span>Kembali</span>
                                </Link>

                                <span className="rounded-full bg-[#eaf6f6] px-3 py-1.5 text-[12px] font-medium text-[#176c74] tabular-nums">
                                    {facilities.length} label QR
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <div className="w-48">
                                    <label
                                        htmlFor="qr-print-building-filter"
                                        className="sr-only"
                                    >
                                        Filter gedung untuk cetak QR
                                    </label>
                                    <select
                                        id="qr-print-building-filter"
                                        value={filters.building_id}
                                        onChange={(event) =>
                                            navigateWithPrintFilters({
                                                ids: [],
                                                building_id: event.target.value,
                                            })
                                        }
                                        className="h-11 w-full rounded-[12px] border border-[#d6e1e4] bg-[#f8fbfc] px-3 text-[13px] text-[#17252c] focus-visible:border-[#17878f] focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-[#17878f]/20 focus-visible:outline-none"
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

                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id="qr-print-only-active"
                                        checked={filters.only_active}
                                        onCheckedChange={(checked) =>
                                            navigateWithPrintFilters({
                                                only_active: checked === true,
                                                status: 'all',
                                            })
                                        }
                                        className="border-[#9fb1b7] data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                                    />
                                    <Label
                                        htmlFor="qr-print-only-active"
                                        className="cursor-pointer text-[12.5px] font-medium text-[#1a2c33]"
                                    >
                                        Hanya aktif
                                    </Label>
                                </div>

                                {hasFilters ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={resetAllFilters}
                                        className="h-11 rounded-full border-[#d6e1e4] bg-white px-4 text-[12.5px] text-[#1b3942] hover:bg-[#f1f5f6]"
                                    >
                                        <RotateCcw
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5"
                                        />
                                        <span>Semua Aset</span>
                                    </Button>
                                ) : null}

                                <Button
                                    type="button"
                                    disabled={facilities.length === 0}
                                    onClick={() => window.print()}
                                    className="min-h-[44px] rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.16)] hover:bg-[#1f4956]"
                                >
                                    <Printer
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                    />
                                    <span>Cetak Label QR</span>
                                </Button>
                            </div>
                        </div>

                        {activeFilterChips.length > 0 ? (
                            <div
                                aria-label="Filter aktif dari daftar fasilitas"
                                className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#edf2f4] pt-2.5"
                            >
                                <span className="text-[11.5px] font-medium text-[#566b72]">
                                    Filter aktif:
                                </span>
                                {activeFilterChips.map((chip) => (
                                    <button
                                        key={chip.key}
                                        type="button"
                                        onClick={chip.onRemove}
                                        aria-label={`Hapus filter ${chip.label}`}
                                        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[#cde5e7] bg-[#eaf6f6] px-3 py-1 text-[12px] font-medium text-[#176c74] transition-colors hover:bg-[#d8eff0] focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none"
                                    >
                                        <span>{chip.label}</span>
                                        <X
                                            aria-hidden="true"
                                            className="h-3.5 w-3.5"
                                        />
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </div>
                </header>

                <main className="px-4 py-6 print:p-0">
                    <div className="mx-auto max-w-[210mm] rounded-[20px] border border-[#dce6e9] bg-white p-6 shadow-[0_8px_24px_rgba(20,52,60,0.06)] print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
                        <div className="mb-5 flex flex-wrap items-end justify-between gap-2 border-b border-[#e2eaec] pb-3 print:mb-3 print:pb-2">
                            <div className="flex items-center gap-3">
                                <RuangRawatSymbol className="h-8 w-8 print:h-7 print:w-7" />
                                <div>
                                    <h1 className="text-[18px] font-semibold text-[#17252c] print:text-[15px]">
                                        Label QR Code Fasilitas Kampus
                                    </h1>
                                    <p className="mt-0.5 text-[12px] text-[#566b72] print:text-[10.5px]">
                                        RuangRawat · Pindai label QR untuk
                                        melaporkan kerusakan atau mengecek
                                        riwayat aset
                                    </p>
                                </div>
                            </div>

                            <div className="text-right text-[11.5px] text-[#475d64] tabular-nums print:text-[10px]">
                                <p className="font-medium text-[#17252c]">
                                    {facilities.length} label siap cetak
                                </p>
                                <p>{sheetSummaryText}</p>
                            </div>
                        </div>

                        {facilities.length === 0 ? (
                            <div className="rounded-[16px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-12 text-center print:hidden">
                                <p className="text-[15px] font-medium text-[#17252c]">
                                    Tidak ada fasilitas yang siap dicetak
                                </p>
                                <p className="mt-1 text-[13px] text-[#566b72]">
                                    Ubah filter gedung, hapus filter aktif, atau
                                    aktifkan semua fasilitas untuk menampilkan
                                    label QR.
                                </p>
                                <div className="mt-4 flex flex-wrap justify-center gap-2">
                                    {hasFilters ? (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={resetAllFilters}
                                            className="h-11 rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#1b3942]"
                                        >
                                            Tampilkan Semua Fasilitas
                                        </Button>
                                    ) : null}
                                    <Link
                                        href="/admin/facilities"
                                        className="inline-flex h-11 items-center rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        Kembali ke Daftar Fasilitas
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 print:grid-cols-3 print:gap-3">
                                {facilities.map((facility) => {
                                    const qrValue = resolveFacilityQrUrl(
                                        facility.qr_token,
                                        facility.qr_url,
                                    );

                                    return (
                                        <article
                                            key={facility.id}
                                            style={{
                                                breakInside: 'avoid',
                                                pageBreakInside: 'avoid',
                                            }}
                                            className="flex break-inside-avoid flex-col items-center justify-between rounded-[14px] border border-[#cbd5e1] bg-white p-4 text-center print:rounded-[10px] print:border-[#94a3b8] print:p-3"
                                        >
                                            <div className="w-full">
                                                <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-wider text-[#176c74] uppercase">
                                                    <span className="inline-flex items-center gap-1.5 text-[#183842]">
                                                        <RuangRawatSymbol
                                                            size="small"
                                                            className="h-3.5 w-3.5"
                                                        />
                                                        <span>RuangRawat</span>
                                                    </span>
                                                    <span>Scan Lapor</span>
                                                </div>

                                                <div className="mt-2.5 flex justify-center">
                                                    <QrCodeSvgImage
                                                        value={qrValue}
                                                        alt={`QR Code ${facility.asset_code} ${facility.name}`}
                                                        size={136}
                                                        className="h-[136px] w-[136px]"
                                                    />
                                                </div>
                                            </div>

                                            <div className="mt-3 w-full">
                                                <span className="inline-flex items-center rounded-[8px] border border-[#cde5e7] bg-[#eaf6f6] px-2.5 py-0.5 text-[12px] font-semibold tracking-wide text-[#176c74] tabular-nums print:border-[#94a3b8] print:bg-white print:text-[#0f172a]">
                                                    {facility.asset_code}
                                                </span>

                                                <h2 className="mt-1.5 text-[13px] leading-snug font-semibold break-words text-[#17252c] print:text-[12px]">
                                                    {facility.name}
                                                </h2>

                                                <p className="mt-1 text-[11px] leading-snug break-words text-[#475d64] print:text-[10px]">
                                                    {facility.building_name} -{' '}
                                                    {facility.room_name} (
                                                    {facility.room_floor})
                                                </p>

                                                {!facility.is_active ? (
                                                    <span className="mt-1.5 inline-flex rounded-full bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-medium text-[#475d64] print:hidden">
                                                        Nonaktif
                                                    </span>
                                                ) : null}
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </>
    );
}
