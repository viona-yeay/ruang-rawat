import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { MasterDataStatusFilter } from '@/types/ruangrawat';

type UseMasterDataFiltersOptions = {
    endpoint: string;
    initialSearch: string;
    initialStatus: MasterDataStatusFilter;
    initialBuildingId?: string;
};

export function useMasterDataFilters({
    endpoint,
    initialSearch,
    initialStatus,
    initialBuildingId = '',
}: UseMasterDataFiltersOptions) {
    const [searchInput, setSearchInput] = useState(initialSearch);
    const [statusFilter, setStatusFilter] =
        useState<MasterDataStatusFilter>(initialStatus);
    const [buildingFilter, setBuildingFilter] = useState(initialBuildingId);

    const searchInputRef = useRef(initialSearch);
    const statusFilterRef = useRef<MasterDataStatusFilter>(initialStatus);
    const buildingFilterRef = useRef(initialBuildingId);
    const searchTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (searchTimerRef.current !== null) {
                window.clearTimeout(searchTimerRef.current);
                searchTimerRef.current = null;
            }
        };
    }, []);

    function clearPendingSearch() {
        if (searchTimerRef.current !== null) {
            window.clearTimeout(searchTimerRef.current);
            searchTimerRef.current = null;
        }
    }

    function navigateWithFilters(
        nextSearch: string,
        nextStatus: MasterDataStatusFilter,
        nextBuildingId: string,
    ) {
        const params: Record<string, string> = {};

        if (nextSearch.trim() !== '') {
            params.q = nextSearch.trim();
        }

        if (nextBuildingId !== '') {
            params.building_id = nextBuildingId;
        }

        if (nextStatus !== 'all') {
            params.status = nextStatus;
        }

        router.get(endpoint, params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    function handleSearchChange(value: string) {
        setSearchInput(value);
        searchInputRef.current = value;
        clearPendingSearch();

        searchTimerRef.current = window.setTimeout(() => {
            searchTimerRef.current = null;
            navigateWithFilters(
                searchInputRef.current,
                statusFilterRef.current,
                buildingFilterRef.current,
            );
        }, 250);
    }

    function handleSearchSubmit() {
        clearPendingSearch();
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            buildingFilterRef.current,
        );
    }

    function handleStatusChange(nextStatus: MasterDataStatusFilter) {
        clearPendingSearch();
        setStatusFilter(nextStatus);
        statusFilterRef.current = nextStatus;
        navigateWithFilters(
            searchInputRef.current,
            nextStatus,
            buildingFilterRef.current,
        );
    }

    function handleBuildingFilterChange(nextBuildingId: string) {
        clearPendingSearch();
        setBuildingFilter(nextBuildingId);
        buildingFilterRef.current = nextBuildingId;
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            nextBuildingId,
        );
    }

    function handleResetFilters() {
        clearPendingSearch();
        setSearchInput('');
        setStatusFilter('all');
        setBuildingFilter('');
        searchInputRef.current = '';
        statusFilterRef.current = 'all';
        buildingFilterRef.current = '';
        navigateWithFilters('', 'all', '');
    }

    return {
        searchInput,
        statusFilter,
        buildingFilter,
        handleSearchChange,
        handleSearchSubmit,
        handleStatusChange,
        handleBuildingFilterChange,
        handleResetFilters,
    };
}
