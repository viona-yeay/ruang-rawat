import { router, useForm } from '@inertiajs/react';
import { Save, Tags } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { BentoCard } from '@/components/ruangrawat/bento-card';
import {
    CURATED_CATEGORY_ICONS,
    DamageCategoryIcon,
} from '@/components/ruangrawat/damage-category-icon';
import {
    ActiveStatusBadge,
    AdminMasterHero,
    DeleteConfirmDialog,
    MASTER_ERROR_CLASS,
    MASTER_INPUT_CLASS,
    MasterDataFilterToolbar,
    MasterDataRowActions,
} from '@/components/ruangrawat/master-data-ui';
import { ModalDialog } from '@/components/ruangrawat/modal-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { RuangRawatShell } from '@/layouts/ruangrawat-shell';
import { cn } from '@/lib/utils';
import type {
    DamageCategoryItem,
    MasterDataStatusFilter,
    MasterDataSummary,
} from '@/types/ruangrawat';

type Props = {
    categories: DamageCategoryItem[];
    filters: {
        q: string;
        status: MasterDataStatusFilter;
    };
    summary: MasterDataSummary;
};

type CategoryFormData = {
    name: string;
    slug: string;
    icon: string;
    is_active: boolean;
};

function toSlugPreview(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export default function AdminCategoriesPage({
    categories,
    filters,
    summary,
}: Props) {
    const [searchInput, setSearchInput] = useState(filters.q);
    const [statusFilter, setStatusFilter] = useState<MasterDataStatusFilter>(
        filters.status,
    );
    const [formOpen, setFormOpen] = useState(false);
    const [editingCategory, setEditingCategory] =
        useState<DamageCategoryItem | null>(null);
    const [deletingCategory, setDeletingCategory] =
        useState<DamageCategoryItem | null>(null);
    const [deleting, setDeleting] = useState(false);

    const searchTimerRef = useRef<number | null>(null);

    const form = useForm<CategoryFormData>({
        name: '',
        slug: '',
        icon: 'zap',
        is_active: true,
    });

    useEffect(() => {
        return () => {
            if (searchTimerRef.current !== null) {
                window.clearTimeout(searchTimerRef.current);
            }
        };
    }, []);

    function navigateWithFilters(
        nextSearch: string,
        nextStatus: MasterDataStatusFilter,
    ) {
        const params: Record<string, string> = {};

        if (nextSearch.trim() !== '') {
            params.q = nextSearch.trim();
        }

        if (nextStatus !== 'all') {
            params.status = nextStatus;
        }

        router.get('/admin/categories', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    function handleSearchChange(value: string) {
        setSearchInput(value);

        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
        }

        searchTimerRef.current = window.setTimeout(() => {
            navigateWithFilters(value, statusFilter);
        }, 250);
    }

    function handleSearchSubmit() {
        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
        }

        navigateWithFilters(searchInput, statusFilter);
    }

    function handleStatusChange(nextStatus: MasterDataStatusFilter) {
        setStatusFilter(nextStatus);
        navigateWithFilters(searchInput, nextStatus);
    }

    function handleResetFilters() {
        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
        }

        setSearchInput('');
        setStatusFilter('all');
        navigateWithFilters('', 'all');
    }

    function openCreateModal() {
        setEditingCategory(null);
        form.clearErrors();
        form.setData({
            name: '',
            slug: '',
            icon: 'zap',
            is_active: true,
        });
        setFormOpen(true);
    }

    function openEditModal(category: DamageCategoryItem) {
        setEditingCategory(category);
        form.clearErrors();
        form.setData({
            name: category.name,
            slug: category.slug,
            icon: category.icon,
            is_active: category.is_active,
        });
        setFormOpen(true);
    }

    function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        form.transform((data) => ({
            name: data.name,
            slug: data.slug.trim(),
            icon: data.icon.trim(),
            is_active: data.is_active,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setFormOpen(false);
                setEditingCategory(null);
            },
        };

        if (editingCategory) {
            form.patch(`/admin/categories/${editingCategory.id}`, options);
        } else {
            form.post('/admin/categories', options);
        }
    }

    function handleConfirmDelete() {
        if (!deletingCategory || deleting) {
            return;
        }

        router.delete(`/admin/categories/${deletingCategory.id}`, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setDeletingCategory(null);
            },
        });
    }

    const hasActiveFilters =
        searchInput.trim() !== '' || statusFilter !== 'all';
    const slugPreview = toSlugPreview(form.data.name);

    return (
        <RuangRawatShell
            title="Master Data Kategori Kerusakan"
            headerSearchPlaceholder="Cari nama, slug, atau ikon kategori..."
            onSearch={handleSearchChange}
        >
            <AdminMasterHero
                activeTab="categories"
                title="Kategori Kerusakan"
                subtitle="Kelola pengelompokan jenis kerusakan fasilitas dan ikon visual untuk formulir pelaporan."
                ctaLabel="Tambah Kategori"
                onCreate={openCreateModal}
                summary={summary}
                itemUnit="kategori"
            />

            <section className="mt-5">
                <BentoCard
                    title="Daftar Kategori Kerusakan"
                    subtitle={`Menampilkan ${categories.length} dari ${summary.total} kategori terdaftar`}
                    icon={<Tags aria-hidden="true" className="h-4 w-4" />}
                >
                    <MasterDataFilterToolbar
                        searchId="categories-search"
                        searchValue={searchInput}
                        searchPlaceholder="Cari nama kategori, slug, atau nama ikon..."
                        onSearchChange={handleSearchChange}
                        onSearchSubmit={handleSearchSubmit}
                        statusId="categories-status-filter"
                        statusValue={statusFilter}
                        onStatusChange={handleStatusChange}
                        hasActiveFilters={hasActiveFilters}
                        onReset={handleResetFilters}
                    />

                    {categories.length === 0 ? (
                        <div className="rounded-[18px] border border-dashed border-[#cfe0e4] bg-[#f8fbfc] px-6 py-10 text-center">
                            <Tags
                                aria-hidden="true"
                                className="mx-auto h-8 w-8 text-[#176c74]"
                            />
                            <h3 className="mt-3 text-[15px] font-medium text-[#17252c]">
                                {hasActiveFilters
                                    ? 'Tidak ada kategori yang sesuai filter'
                                    : 'Belum ada kategori kerusakan terdaftar'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#566b72]">
                                {hasActiveFilters
                                    ? 'Ubah kata kunci pencarian atau setel ulang filter status.'
                                    : 'Tambahkan kategori pertama agar pelapor dapat mengelompokkan keluhan kerusakan dengan tepat.'}
                            </p>
                            <div className="mt-4 flex justify-center">
                                {hasActiveFilters ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleResetFilters}
                                        className="h-11 rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#1b3942]"
                                    >
                                        Reset Filter
                                    </Button>
                                ) : (
                                    <Button
                                        type="button"
                                        onClick={openCreateModal}
                                        className="h-11 rounded-full bg-[#183842] px-5 text-[13px] font-medium text-white hover:bg-[#1f4956]"
                                    >
                                        Tambah Kategori Pertama
                                    </Button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full border-collapse text-left text-[13px]">
                                    <thead>
                                        <tr className="border-b border-[#e7eff1] text-[11.5px] font-medium text-[#566b72]">
                                            <th
                                                scope="col"
                                                className="py-3 pr-4 pl-2"
                                            >
                                                Kategori
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Slug
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Ikon
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Penggunaan
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-4 py-3"
                                            >
                                                Status
                                            </th>
                                            <th
                                                scope="col"
                                                className="py-3 pr-2 pl-4 text-right"
                                            >
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#edf2f4]">
                                        {categories.map((category) => (
                                            <tr
                                                key={category.id}
                                                className="transition-colors hover:bg-[#f8fbfc]"
                                            >
                                                <td className="py-3.5 pr-4 pl-2 align-top">
                                                    <div className="flex items-center gap-3">
                                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#eaf6f6] text-[#176c74]">
                                                            <DamageCategoryIcon
                                                                name={
                                                                    category.icon
                                                                }
                                                            />
                                                        </span>
                                                        <span className="font-medium break-words text-[#17252c]">
                                                            {category.name}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 align-top">
                                                    <code className="rounded-[8px] bg-[#f1f5f6] px-2 py-0.5 text-[12px] text-[#334155]">
                                                        {category.slug}
                                                    </code>
                                                </td>
                                                <td className="px-4 py-3.5 align-top text-[#475d64]">
                                                    {category.icon}
                                                </td>
                                                <td className="px-4 py-3.5 align-top whitespace-nowrap text-[#475d64] tabular-nums">
                                                    <span>
                                                        {
                                                            category.facilities_count
                                                        }{' '}
                                                        fasilitas
                                                    </span>
                                                    <span
                                                        aria-hidden="true"
                                                        className="mx-1.5 text-[#9fb1b7]"
                                                    >
                                                        ·
                                                    </span>
                                                    <span>
                                                        {category.reports_count}{' '}
                                                        laporan
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 align-top">
                                                    <ActiveStatusBadge
                                                        isActive={
                                                            category.is_active
                                                        }
                                                    />
                                                </td>
                                                <td className="py-3.5 pr-2 pl-4 align-top">
                                                    <MasterDataRowActions
                                                        itemName={category.name}
                                                        onEdit={() =>
                                                            openEditModal(
                                                                category,
                                                            )
                                                        }
                                                        onDelete={() =>
                                                            setDeletingCategory(
                                                                category,
                                                            )
                                                        }
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="space-y-3 md:hidden">
                                {categories.map((category) => (
                                    <div
                                        key={category.id}
                                        className="rounded-[18px] border border-[#e7eff1] bg-[#f8fbfc] p-4"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#eaf6f6] text-[#176c74]">
                                                    <DamageCategoryIcon
                                                        name={category.icon}
                                                    />
                                                </span>
                                                <div className="min-w-0">
                                                    <h3 className="text-[15px] font-medium break-words text-[#17252c]">
                                                        {category.name}
                                                    </h3>
                                                    <p className="mt-0.5 text-[12px] text-[#566b72]">
                                                        {category.slug} ·{' '}
                                                        {category.icon}
                                                    </p>
                                                </div>
                                            </div>
                                            <ActiveStatusBadge
                                                isActive={category.is_active}
                                            />
                                        </div>

                                        <p className="mt-3 text-[12px] text-[#475d64] tabular-nums">
                                            {category.facilities_count}{' '}
                                            fasilitas · {category.reports_count}{' '}
                                            laporan
                                        </p>

                                        <div className="mt-4 grid grid-cols-2 gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    openEditModal(category)
                                                }
                                                aria-label={`Ubah ${category.name}`}
                                                className="min-h-[44px] w-full rounded-full border-[#d6e1e4] bg-white text-[12.5px] font-medium text-[#1b3942]"
                                            >
                                                Ubah
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                    setDeletingCategory(
                                                        category,
                                                    )
                                                }
                                                aria-label={`Hapus ${category.name}`}
                                                className="min-h-[44px] w-full rounded-full border-[#fecaca] bg-white text-[12.5px] font-medium text-[#b91c1c]"
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </BentoCard>
            </section>

            <ModalDialog
                open={formOpen}
                onOpenChange={(open) => {
                    setFormOpen(open);
                    if (!open) {
                        setEditingCategory(null);
                    }
                }}
                title={
                    editingCategory
                        ? 'Ubah Kategori Kerusakan'
                        : 'Tambah Kategori Kerusakan'
                }
                description="Tentukan nama kategori, slug unik, dan ikon Lucide yang mewakili jenis kerusakan."
                maxWidthClass="sm:max-w-xl"
            >
                <form onSubmit={handleFormSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="category-name"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Nama Kategori
                            </Label>
                            <Input
                                id="category-name"
                                name="name"
                                type="text"
                                required
                                maxLength={100}
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="Contoh: Elektronik & Listrik"
                                aria-invalid={Boolean(form.errors.name)}
                                className={MASTER_INPUT_CLASS}
                            />
                            <InputError
                                message={form.errors.name}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="category-slug"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Slug (Opsional)
                            </Label>
                            <Input
                                id="category-slug"
                                name="slug"
                                type="text"
                                maxLength={100}
                                value={form.data.slug}
                                onChange={(event) =>
                                    form.setData(
                                        'slug',
                                        event.target.value.toLowerCase(),
                                    )
                                }
                                placeholder="Otomatis dari nama kategori"
                                aria-invalid={Boolean(form.errors.slug)}
                                className={MASTER_INPUT_CLASS}
                            />
                            {form.data.slug.trim() === '' && slugPreview ? (
                                <p className="text-[11.5px] text-[#566b72]">
                                    Slug otomatis:{' '}
                                    <span className="font-medium text-[#176c74]">
                                        {slugPreview}
                                    </span>
                                </p>
                            ) : null}
                            <InputError
                                message={form.errors.slug}
                                className={MASTER_ERROR_CLASS}
                            />
                        </div>
                    </div>

                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <Label
                                htmlFor="category-icon"
                                className="text-[13px] font-medium text-[#1a2c33]"
                            >
                                Pilih Ikon Lucide
                            </Label>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf6f6] px-2.5 py-0.5 text-[11.5px] font-medium text-[#176c74]">
                                <DamageCategoryIcon
                                    name={form.data.icon}
                                    className="h-3.5 w-3.5"
                                />
                                <span>{form.data.icon || 'tag'}</span>
                            </span>
                        </div>

                        <div
                            role="radiogroup"
                            aria-label="Daftar ikon kategori"
                            className="grid grid-cols-4 gap-2 sm:grid-cols-8"
                        >
                            {CURATED_CATEGORY_ICONS.map(
                                ({ value, label, Icon }) => {
                                    const selected =
                                        form.data.icon.trim().toLowerCase() ===
                                        value;

                                    return (
                                        <button
                                            key={value}
                                            type="button"
                                            role="radio"
                                            aria-checked={selected}
                                            aria-label={`${label} (${value})`}
                                            title={`${label} (${value})`}
                                            onClick={() =>
                                                form.setData('icon', value)
                                            }
                                            className={cn(
                                                'flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[12px] border p-2 text-[10px] transition-colors focus-visible:ring-2 focus-visible:ring-[#17878f] focus-visible:outline-none',
                                                selected
                                                    ? 'border-[#176c74] bg-[#eaf6f6] font-medium text-[#176c74]'
                                                    : 'border-[#e2eaec] bg-[#f8fbfc] text-[#475d64] hover:border-[#b9d0d6] hover:bg-white',
                                            )}
                                        >
                                            <Icon
                                                aria-hidden={true}
                                                className="h-4 w-4"
                                            />
                                            <span className="max-w-full truncate">
                                                {label}
                                            </span>
                                        </button>
                                    );
                                },
                            )}
                        </div>

                        <Input
                            id="category-icon"
                            name="icon"
                            type="text"
                            required
                            maxLength={60}
                            value={form.data.icon}
                            onChange={(event) =>
                                form.setData('icon', event.target.value)
                            }
                            placeholder="Atau ketik nama ikon Lucide (mis. zap, wrench)"
                            aria-invalid={Boolean(form.errors.icon)}
                            className={MASTER_INPUT_CLASS}
                        />
                        <InputError
                            message={form.errors.icon}
                            className={MASTER_ERROR_CLASS}
                        />
                    </div>

                    <div className="flex items-start gap-3 rounded-[14px] bg-[#f4f8f9] p-3.5">
                        <Checkbox
                            id="category-active"
                            checked={form.data.is_active}
                            onCheckedChange={(checked) =>
                                form.setData('is_active', checked === true)
                            }
                            className="mt-0.5 border-[#9fb1b7] data-[state=checked]:border-[#176c74] data-[state=checked]:bg-[#176c74]"
                        />
                        <Label
                            htmlFor="category-active"
                            className="cursor-pointer text-[13px] leading-snug font-normal text-[#1a2c33]"
                        >
                            Kategori berstatus aktif dan dapat dipilih pada
                            fasilitas maupun laporan baru.
                        </Label>
                    </div>

                    <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[#edf2f4] pt-4 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={form.processing}
                            onClick={() => setFormOpen(false)}
                            className="h-11 rounded-full border-[#d6e1e4] bg-white px-5 text-[13px] text-[#475d64] hover:bg-[#f1f5f6]"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="h-11 rounded-full bg-[#183842] px-6 text-[13px] font-medium text-white shadow-[0_4px_14px_rgba(24,56,66,0.16)] hover:bg-[#1f4956]"
                        >
                            {form.processing ? (
                                <Spinner aria-hidden="true" />
                            ) : (
                                <Save aria-hidden="true" className="h-4 w-4" />
                            )}
                            <span>
                                {form.processing
                                    ? 'Menyimpan...'
                                    : editingCategory
                                      ? 'Simpan Perubahan'
                                      : 'Simpan Kategori'}
                            </span>
                        </Button>
                    </div>
                </form>
            </ModalDialog>

            <DeleteConfirmDialog
                open={deletingCategory !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) {
                        setDeletingCategory(null);
                    }
                }}
                title="Hapus Kategori Kerusakan"
                targetLabel={deletingCategory ? deletingCategory.name : ''}
                dependencyWarning={
                    deletingCategory &&
                    (deletingCategory.facilities_count > 0 ||
                        deletingCategory.reports_count > 0)
                        ? `Kategori ini masih digunakan oleh ${deletingCategory.facilities_count} fasilitas dan ${deletingCategory.reports_count} laporan.`
                        : null
                }
                processing={deleting}
                onConfirm={handleConfirmDelete}
            />
        </RuangRawatShell>
    );
}
