import {
    AlertTriangle,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Trash2,
} from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import type { AdminMasterTabKey } from '@/components/ruangrawat/admin-master-tabs';
import { AdminMasterTabs } from '@/components/ruangrawat/admin-master-tabs';
import { ModalDialog } from '@/components/ruangrawat/modal-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import type {
    MasterDataStatusFilter,
    MasterDataSummary,
} from '@/types/ruangrawat';

export const MASTER_INPUT_CLASS =
    'h-11 rounded-[12px] border-[#d6e1e4] bg-[#f8fbfc] px-3.5 text-[13.5px] text-[#17252c] placeholder:text-[#6e838b] focus-visible:border-[#17878f] focus-visible:bg-white focus-visible:ring-[#17878f]/20';

export const MASTER_SELECT_CLASS =
    'h-11 w-full rounded-[12px] border border-[#d6e1e4] bg-[#f8fbfc] px-3.5 text-[13.5px] text-[#17252c] transition-colors focus-visible:border-[#17878f] focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-[#17878f]/20 focus-visible:outline-none';

export const MASTER_TEXTAREA_CLASS =
    'min-h-[96px] w-full rounded-[12px] border border-[#d6e1e4] bg-[#f8fbfc] px-3.5 py-2.5 text-[13.5px] text-[#17252c] placeholder:text-[#6e838b] transition-colors focus-visible:border-[#17878f] focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-[#17878f]/20 focus-visible:outline-none';

export const MASTER_ERROR_CLASS = 'text-[12.5px] font-medium text-[#b91c1c]';

export function ActiveStatusBadge({ isActive }: { isActive: boolean }) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
                isActive
                    ? 'bg-[#e4f6ee] text-[#1b8a5a]'
                    : 'bg-[#f1f5f9] text-[#475569]',
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    isActive ? 'bg-[#22c55e]' : 'bg-[#64748b]',
                )}
            />
            <span>{isActive ? 'Aktif' : 'Nonaktif'}</span>
        </span>
    );
}

export function AdminMasterHero({
    activeTab,
    title,
    subtitle,
    ctaLabel,
    onCreate,
    summary,
    itemUnit,
}: {
    activeTab: AdminMasterTabKey;
    title: string;
    subtitle: string;
    ctaLabel: string;
    onCreate: () => void;
    summary: MasterDataSummary;
    itemUnit: string;
}) {
    return (
        <section data-ui="hero-header">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div className="min-w-0">
                    <h1 className="text-[32px] leading-[1.1] font-light tracking-[-0.02em] text-white sm:text-[38px]">
                        {title}
                    </h1>
                    <p className="mt-1.5 max-w-2xl text-[13px] font-normal text-white/90">
                        {subtitle}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-white/[0.12] px-3.5 py-2 text-[12px] text-white/95 backdrop-blur-md">
                        <span className="tabular-nums">
                            {summary.total} {itemUnit}
                        </span>
                        <span aria-hidden="true" className="text-white/45">
                            ·
                        </span>
                        <span className="text-[#bbf7d0] tabular-nums">
                            {summary.active} aktif
                        </span>
                        <span aria-hidden="true" className="text-white/45">
                            ·
                        </span>
                        <span className="text-white/80 tabular-nums">
                            {summary.inactive} nonaktif
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={onCreate}
                        className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-white pr-1.5 pl-4 text-[12.5px] font-medium text-[#1b3a44] shadow-[0_4px_14px_rgba(12,35,42,0.12)] transition-colors hover:bg-white/95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                    >
                        <span>{ctaLabel}</span>
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#176c74] text-white">
                            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                        </span>
                    </button>
                </div>
            </div>

            <AdminMasterTabs active={activeTab} />
        </section>
    );
}

export function MasterDataFilterToolbar({
    searchId,
    searchValue,
    searchPlaceholder,
    onSearchChange,
    onSearchSubmit,
    statusId,
    statusValue,
    onStatusChange,
    extraFilters,
    hasActiveFilters,
    onReset,
}: {
    searchId: string;
    searchValue: string;
    searchPlaceholder: string;
    onSearchChange: (value: string) => void;
    onSearchSubmit: () => void;
    statusId: string;
    statusValue: MasterDataStatusFilter;
    onStatusChange: (value: MasterDataStatusFilter) => void;
    extraFilters?: ReactNode;
    hasActiveFilters: boolean;
    onReset: () => void;
}) {
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        onSearchSubmit();
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="mb-5 flex flex-col gap-3 rounded-[16px] bg-[#f4f8f9] p-3.5 lg:flex-row lg:items-center"
        >
            <div className="relative min-w-0 flex-1">
                <label htmlFor={searchId} className="sr-only">
                    {searchPlaceholder}
                </label>
                <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#566b72]"
                />
                <Input
                    id={searchId}
                    type="search"
                    value={searchValue}
                    onChange={(event) => onSearchChange(event.target.value)}
                    placeholder={searchPlaceholder}
                    className={cn(MASTER_INPUT_CLASS, 'bg-white pl-10')}
                />
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                {extraFilters}

                <div className="sm:w-44">
                    <label htmlFor={statusId} className="sr-only">
                        Filter status
                    </label>
                    <select
                        id={statusId}
                        value={statusValue}
                        onChange={(event) =>
                            onStatusChange(
                                event.target.value as MasterDataStatusFilter,
                            )
                        }
                        className={cn(MASTER_SELECT_CLASS, 'bg-white')}
                    >
                        <option value="all">Semua Status</option>
                        <option value="active">Aktif</option>
                        <option value="inactive">Nonaktif</option>
                    </select>
                </div>

                {hasActiveFilters ? (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onReset}
                        className="h-11 rounded-[12px] border-[#d6e1e4] bg-white px-4 text-[12.5px] font-medium text-[#1b3942] hover:bg-[#eaf6f6]"
                    >
                        <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Reset</span>
                    </Button>
                ) : null}
            </div>
        </form>
    );
}

export function MasterDataRowActions({
    itemName,
    onEdit,
    onDelete,
}: {
    itemName: string;
    onEdit: () => void;
    onDelete: () => void;
}) {
    return (
        <div className="flex items-center justify-end gap-2">
            <Button
                type="button"
                variant="outline"
                onClick={onEdit}
                aria-label={`Ubah ${itemName}`}
                className="min-h-[40px] rounded-full border-[#d6e1e4] bg-white px-3.5 text-[12px] font-medium text-[#1b3942] hover:bg-[#eaf6f6]"
            >
                <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Ubah</span>
            </Button>

            <Button
                type="button"
                variant="outline"
                onClick={onDelete}
                aria-label={`Hapus ${itemName}`}
                className="min-h-[40px] rounded-full border-[#fecaca] bg-white px-3.5 text-[12px] font-medium text-[#b91c1c] hover:bg-[#fef2f2] hover:text-[#991b1b]"
            >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Hapus</span>
            </Button>
        </div>
    );
}

export function DeleteConfirmDialog({
    open,
    onOpenChange,
    title,
    targetLabel,
    dependencyWarning,
    processing,
    onConfirm,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    targetLabel: string;
    dependencyWarning?: string | null;
    processing: boolean;
    onConfirm: () => void;
}) {
    return (
        <ModalDialog
            open={open}
            onOpenChange={onOpenChange}
            title={title}
            description={`Konfirmasi penghapusan ${targetLabel}.`}
            maxWidthClass="sm:max-w-md"
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={processing}
                        onClick={() => onOpenChange(false)}
                        className="h-11 rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64] hover:bg-[#f1f5f6]"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        disabled={processing}
                        onClick={onConfirm}
                        className="h-11 rounded-full bg-[#b91c1c] px-5 text-[13px] font-medium text-white hover:bg-[#991b1b]"
                    >
                        {processing ? (
                            <Spinner aria-hidden="true" />
                        ) : (
                            <Trash2 aria-hidden="true" className="h-4 w-4" />
                        )}
                        <span>{processing ? 'Menghapus...' : 'Hapus'}</span>
                    </Button>
                </>
            }
        >
            <div className="space-y-3 text-[13.5px] leading-relaxed text-[#475d64]">
                <p>
                    Apakah Anda yakin ingin menghapus{' '}
                    <strong className="font-medium text-[#17252c]">
                        {targetLabel}
                    </strong>
                    ? Tindakan ini tidak dapat dibatalkan.
                </p>

                {dependencyWarning ? (
                    <div className="flex items-start gap-2.5 rounded-[14px] border border-[#fde68a] bg-[#fffbeb] p-3 text-[12.5px] text-[#92400e]">
                        <AlertTriangle
                            aria-hidden="true"
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#d97706]"
                        />
                        <span>{dependencyWarning}</span>
                    </div>
                ) : null}
            </div>
        </ModalDialog>
    );
}
