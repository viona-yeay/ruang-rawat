import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type {
    FacilityConditionFilter,
    MasterDataStatusFilter,
    TechnicianSpecialtyFilter,
    UserRoleFilter,
} from '@/types/ruangrawat';

type UseMasterDataFiltersOptions = {
    endpoint: string;
    initialSearch: string;
    initialStatus: MasterDataStatusFilter;
    initialBuildingId?: string;
    initialCondition?: FacilityConditionFilter;
    initialSpecialty?: TechnicianSpecialtyFilter;
    initialRole?: UserRoleFilter;
};

export function useMasterDataFilters({
    endpoint,
    initialSearch,
    initialStatus,
    initialBuildingId = '',
    initialCondition = 'all',
    initialSpecialty = 'all',
    initialRole = 'all',
}: UseMasterDataFiltersOptions) {
    const [searchInput, setSearchInput] = useState(initialSearch);
    const [statusFilter, setStatusFilter] =
        useState<MasterDataStatusFilter>(initialStatus);
    const [buildingFilter, setBuildingFilter] = useState(initialBuildingId);
    const [conditionFilter, setConditionFilter] =
        useState<FacilityConditionFilter>(initialCondition);
    const [specialtyFilter, setSpecialtyFilter] =
        useState<TechnicianSpecialtyFilter>(initialSpecialty);
    const [roleFilter, setRoleFilter] = useState<UserRoleFilter>(initialRole);

    const searchInputRef = useRef(initialSearch);
    const statusFilterRef = useRef<MasterDataStatusFilter>(initialStatus);
    const buildingFilterRef = useRef(initialBuildingId);
    const conditionFilterRef =
        useRef<FacilityConditionFilter>(initialCondition);
    const specialtyFilterRef =
        useRef<TechnicianSpecialtyFilter>(initialSpecialty);
    const roleFilterRef = useRef<UserRoleFilter>(initialRole);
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
        nextSpecialty: TechnicianSpecialtyFilter,
        nextRole: UserRoleFilter,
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

        if (nextSpecialty !== 'all') {
            params.specialty = nextSpecialty;
        }

        if (nextRole !== 'all') {
            params.role = nextRole;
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
                specialtyFilterRef.current,
                roleFilterRef.current,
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
            specialtyFilterRef.current,
            roleFilterRef.current,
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
            specialtyFilterRef.current,
            roleFilterRef.current,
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
            specialtyFilterRef.current,
            roleFilterRef.current,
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
            specialtyFilterRef.current,
            roleFilterRef.current,
        );
    }

    function handleSpecialtyFilterChange(
        nextSpecialty: TechnicianSpecialtyFilter,
    ) {
        clearPendingSearch();
        setSpecialtyFilter(nextSpecialty);
        specialtyFilterRef.current = nextSpecialty;
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            buildingFilterRef.current,
            conditionFilterRef.current,
            nextSpecialty,
            roleFilterRef.current,
        );
    }

    function handleRoleFilterChange(nextRole: UserRoleFilter) {
        clearPendingSearch();
        setRoleFilter(nextRole);
        roleFilterRef.current = nextRole;
        navigateWithFilters(
            searchInputRef.current,
            statusFilterRef.current,
            buildingFilterRef.current,
            conditionFilterRef.current,
            specialtyFilterRef.current,
            nextRole,
        );
    }

    function handleResetFilters() {
        clearPendingSearch();
        setSearchInput('');
        setStatusFilter('all');
        setBuildingFilter('');
        setConditionFilter('all');
        setSpecialtyFilter('all');
        setRoleFilter('all');
        searchInputRef.current = '';
        statusFilterRef.current = 'all';
        buildingFilterRef.current = '';
        conditionFilterRef.current = 'all';
        specialtyFilterRef.current = 'all';
        roleFilterRef.current = 'all';
        navigateWithFilters('', 'all', '', 'all', 'all', 'all');
    }

    return {
        searchInput,
        statusFilter,
        buildingFilter,
        conditionFilter,
        specialtyFilter,
        roleFilter,
        handleSearchChange,
        handleSearchSubmit,
        handleStatusChange,
        handleBuildingFilterChange,
        handleConditionFilterChange,
        handleSpecialtyFilterChange,
        handleRoleFilterChange,
        handleResetFilters,
    };
}
