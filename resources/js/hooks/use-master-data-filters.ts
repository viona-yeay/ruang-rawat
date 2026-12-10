import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type {
    FacilityConditionFilter,
    MasterDataStatusFilter,
} from '@/types/ruangrawat';

type UseMasterDataFiltersOptions = {
    endpoint: string;
    initialSearch: string;
    initialStatus: MasterDataStatusFilter;
    initialBuildingId?: string;
    initialCondition?: FacilityConditionFilter;
};

export function useMasterDataFilters({
    endpoint,
    initialSearch,
    initialStatus,
    initialBuildingId = '',
    initialCondition = 'all',
}: UseMasterDataFiltersOptions) {
    const [searchInput, setSearchInput] = useState(initialSearch);
    const [statusFilter, setStatusFilter] =
        useState<MasterDataStatusFilter>(initialStatus);
    const [buildingFilter, setBuildingFilter] = useState(initialBuildingId);
    const [conditionFilter, setConditionFilter] =
        useState<FacilityConditionFilter>(initialCondition);

    const searchInputRef = useRef(initialSearch);
    const statusFilterRef = useRef<MasterDataStatusFilter>(initialStatus);
    const buildingFilterRef = useRef(initialBuildingId);
    const conditionFilterRef =
        useRef<FacilityConditionFilter>(initialCondition);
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
        nextCondition: FacilityConditionFilter,
    ) {
        const params: Record<string, string> = {};

        if (nextSearch.trim() !== '') {
            params.q = nextSearch.trim();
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
                conditionFilterRef.current,
            );
        }, 250);
    }

    function handleSearchSubmit() {
        clearPendingSearch();
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            buildingFilterRef.current,
            conditionFilterRef.current,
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
            conditionFilterRef.current,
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
            conditionFilterRef.current,
        );
    }

    function handleConditionFilterChange(
        nextCondition: FacilityConditionFilter,
    ) {
        clearPendingSearch();
        setConditionFilter(nextCondition);
        conditionFilterRef.current = nextCondition;
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            buildingFilterRef.current,
            nextCondition,
        );
    }

    function handleResetFilters() {
        clearPendingSearch();
        setSearchInput('');
        setStatusFilter('all');
        setBuildingFilter('');
        setConditionFilter('all');
        searchInputRef.current = '';
        statusFilterRef.current = 'all';
        buildingFilterRef.current = '';
        conditionFilterRef.current = 'all';
        navigateWithFilters('', 'all', '', 'all');
    }

    return {
        searchInput,
        statusFilter,
        buildingFilter,
        conditionFilter,
        handleSearchChange,
        handleSearchSubmit,
        handleStatusChange,
        handleBuildingFilterChange,
        handleConditionFilterChange,
        handleResetFilters,
    };
}
