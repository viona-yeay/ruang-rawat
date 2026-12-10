export type UserRole = 'pelapor' | 'admin' | 'teknisi';

export type ReportStatus =
    | 'menunggu'
    | 'ditugaskan'
    | 'dalam_perbaikan'
    | 'tertunda'
    | 'menunggu_konfirmasi'
    | 'selesai'
    | 'ditolak'
    | 'dibatalkan';

export type ReportPriority = 'rendah' | 'sedang' | 'tinggi';

export type TechnicianSpecialty =
    | 'elektronik_vending'
    | 'listrik'
    | 'pendingin_ac'
    | 'sanitasi_air'
    | 'furnitur_bangunan'
    | 'jaringan_wifi'
    | 'umum';

export type AuthUser = {
    id: number;
    name: string;
    email: string;
    role: UserRole | null;
    role_label: string | null;
    identity_number: string | null;
    phone: string | null;
    specialty: TechnicianSpecialty | null;
    specialty_label: string | null;
    avatar_url: string | null;
    is_active: boolean;
};

export type FlashMessages = {
    success?: string | null;
    error?: string | null;
};

export type SharedPageProps = {
    name: string;
    auth: {
        user: AuthUser | null;
    };
    unreadNotificationsCount: number;
    flash: FlashMessages;
    sidebarOpen: boolean;
    [key: string]: unknown;
};

export type DashboardKpi = {
    label: string;
    value: number | string;
    unit?: string;
    delta?: string;
    deltaTone?: 'positive' | 'danger' | 'neutral';
    sparkline?: number[];
};

export type ReportSummary = {
    id: number;
    code: string;
    facility_id: number;
    facility_name: string;
    facility_asset_code: string;
    building_name: string | null;
    room_name: string | null;
    category_name: string | null;
    location_detail: string;
    priority: ReportPriority;
    priority_label: string;
    status: ReportStatus;
    status_label: string;
    description: string;
    reporter_name: string | null;
    assigned_technician_id: number | null;
    assigned_technician_name: string | null;
    assigned_technician_specialty: string | null;
    sla_due_at: string | null;
    sla_due_label: string | null;
    is_overdue: boolean;
    is_invalid_flagged: boolean;
    invalid_flag_note: string | null;
    rating: number | null;
    rating_comment: string | null;
    created_at: string | null;
    created_at_human: string | null;
    updated_at_human: string | null;
};

export type TechnicianSummary = {
    id: number;
    name: string;
    specialty: TechnicianSpecialty | null;
    specialty_label: string | null;
    avatar_url: string | null;
    active_tasks_count: number;
    load_status: 'tersedia' | 'aktif' | 'penuh';
    load_label: string;
};

export type TechnicianGroupSummary = {
    key: string;
    label: string;
    count: number;
};

export type StatusBreakdownItem = {
    status: ReportStatus;
    label: string;
    count: number;
    percentage: number;
    color: string;
};

export type TrendPoint = {
    label: string;
    total: number;
    dominant_priority: ReportPriority;
};

export type FlowPoint = {
    label: string;
    incoming: number;
    completed: number;
};

export type FacilityShortcut = {
    id: number;
    asset_code: string;
    name: string;
    location: string;
    condition_status: string;
    reports_count: number;
};

export type TodayLogEntry = {
    id: number;
    report_code: string;
    facility_name: string;
    action_label: string;
    note: string | null;
    time_label: string;
};

export type RecentRatingEntry = {
    id: number;
    code: string;
    facility_name: string;
    rating: number;
    rating_comment: string | null;
    rated_at_human: string | null;
};

export type PelaporDashboardProps = {
    stats: {
        total: number;
        menunggu: number;
        diproses: number;
        selesai: number;
    };
    recentReports: ReportSummary[];
    spotlightReport: ReportSummary | null;
    watchedReports: ReportSummary[];
    popularFacilities: FacilityShortcut[];
    statusSummary: {
        unratedCount: number;
        breakdown: StatusBreakdownItem[];
    };
};

export type AdminDashboardProps = {
    stats: {
        total: number;
        diproses: number;
        menunggu_tindakan: number;
        kritis_sla: number;
    };
    recentReports: ReportSummary[];
    urgentReport: ReportSummary | null;
    completionRate: number;
    slaComplianceRate: number;
    pendingConfirmationCount: number;
    invalidFlagCount: number;
    todayIncomingCount: number;
    todayCompletedCount: number;
    technicianCapacity: {
        activeTasks: number;
        maxSlots: number;
        technicians: TechnicianSummary[];
        groups: TechnicianGroupSummary[];
    };
    statusBreakdown: StatusBreakdownItem[];
    trendSeries: {
        day: TrendPoint[];
        week: TrendPoint[];
        month: TrendPoint[];
    };
    flowSeries: FlowPoint[];
};

export type TeknisiDashboardProps = {
    stats: {
        aktif: number;
        perlu_dimulai: number;
        tertunda: number;
        selesai_bulan_ini: number;
    };
    assignedTasks: ReportSummary[];
    urgentTask: ReportSummary | null;
    slaPerformance: {
        on_time_rate: number;
        on_time_count: number;
        waiting_confirmation_count: number;
        average_rating: number | null;
        rated_count: number;
    };
    categoryBreakdown: Array<{
        name: string;
        count: number;
        percentage: number;
    }>;
    todayLogs: TodayLogEntry[];
    recentRatings: RecentRatingEntry[];
};

export type MasterDataStatusFilter = 'all' | 'active' | 'inactive';

export type MasterDataSummary = {
    total: number;
    active: number;
    inactive: number;
};

export type BuildingItem = {
    id: number;
    code: string;
    name: string;
    floors_count: number | null;
    description: string | null;
    is_active: boolean;
    rooms_count: number;
    facilities_count: number;
};

export type BuildingOption = {
    id: number;
    code: string;
    name: string;
    floors_count: number | null;
    is_active: boolean;
};

export type RoomItem = {
    id: number;
    building_id: number;
    building_code: string;
    building_name: string;
    building_is_active: boolean;
    name: string;
    floor: string;
    is_active: boolean;
    facilities_count: number;
};

export type DamageCategoryItem = {
    id: number;
    name: string;
    slug: string;
    icon: string;
    is_active: boolean;
    facilities_count: number;
    reports_count: number;
};

export type FacilityCondition = 'normal' | 'rusak' | 'dalam_perbaikan';

export type FacilityConditionFilter = 'all' | FacilityCondition;

export type FacilityConditionSummary = {
    normal: number;
    rusak: number;
    dalam_perbaikan: number;
};

export type FacilityRoomOption = {
    id: number;
    building_id: number;
    building_code: string;
    building_name: string;
    name: string;
    floor: string;
    is_active: boolean;
};

export type FacilityCategoryOption = {
    id: number;
    name: string;
    icon: string;
    is_active: boolean;
};

export type FacilityItem = {
    id: number;
    asset_code: string;
    name: string;
    room_id: number;
    room_name: string;
    room_floor: string;
    room_is_active: boolean;
    building_id: number | null;
    building_code: string;
    building_name: string;
    building_is_active: boolean;
    default_category_id: number | null;
    default_category_name: string | null;
    default_category_icon: string | null;
    qr_token: string;
    qr_url: string;
    condition_status: FacilityCondition;
    condition_label: string;
    notes: string | null;
    is_active: boolean;
    reports_count: number;
};

export type TechnicianSpecialtyFilter = 'all' | TechnicianSpecialty;

export type UserRoleFilter = 'all' | UserRole;

export type TechnicianSpecialtyOption = {
    value: TechnicianSpecialty;
    label: string;
    dashboard_group: string;
};

export type TechnicianGroupCount = {
    label: string;
    total: number;
    active: number;
};

export type UserRoleOption = {
    value: UserRole;
    label: string;
};

export type ManagedUserItem = {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    role_label: string;
    identity_number: string | null;
    phone: string | null;
    specialty: TechnicianSpecialty | null;
    specialty_label: string | null;
    dashboard_group: string | null;
    avatar_url: string | null;
    is_active: boolean;
    active_tasks_count: number;
};

export type DirectoryFacilityItem = {
    id: number;
    asset_code: string;
    name: string;
    room_id: number;
    room_name: string;
    room_floor: string;
    building_id: number | null;
    building_code: string;
    building_name: string;
    default_category_id: number | null;
    default_category_name: string | null;
    default_category_icon: string | null;
    qr_token: string;
    qr_url: string;
    condition_status: FacilityCondition;
    condition_label: string;
    notes: string | null;
    is_active: boolean;
    active_reports_count: number;
};

export type FacilityActiveReportItem = {
    id: number;
    code: string;
    category_name: string | null;
    category_icon: string | null;
    location_detail: string;
    priority: ReportPriority;
    priority_label: string;
    status: ReportStatus;
    status_label: string;
    description: string;
    reporter_name: string;
    assigned_technician_name: string | null;
    assigned_technician_specialty: string | null;
    sla_due_at: string | null;
    sla_due_label: string | null;
    is_overdue: boolean;
    created_at: string | null;
    created_at_human: string | null;
    can_open_report: boolean;
};

export type FacilityDirectoryProps = {
    facilities: DirectoryFacilityItem[];
    buildings: BuildingOption[];
    filters: {
        q: string;
        building_id: string;
        condition: FacilityConditionFilter;
    };
    summary: {
        total_active: number;
        filtered: number;
        normal: number;
        rusak: number;
        dalam_perbaikan: number;
    };
};

export type FacilityShowProps = {
    facility: DirectoryFacilityItem;
    activeReports: FacilityActiveReportItem[];
};

export type ReportCreateRoomOption = {
    id: number;
    building_id: number;
    name: string;
    floor: string;
    is_active: boolean;
};

export type ReportCreateFacilityOption = {
    id: number;
    asset_code: string;
    name: string;
    room_id: number;
    building_id: number | null;
    building_code: string;
    building_name: string;
    room_name: string;
    room_floor: string;
    location_label: string;
    default_category_id: number | null;
    default_category_name: string | null;
    condition_status: FacilityCondition;
    condition_label: string;
};

export type ReportPriorityOption = {
    value: ReportPriority;
    label: string;
    sla_hours: number;
};

export type SafeDuplicateReportItem = {
    id: number;
    code: string;
    status: ReportStatus;
    status_label: string;
    priority: ReportPriority;
    priority_label: string;
    category_name: string | null;
    location_detail: string;
    description_excerpt: string;
    created_at_human: string | null;
    assigned_technician_name: string | null;
    is_watching: boolean;
    is_owner: boolean;
};

export type ReportCreatePageProps = {
    buildings: BuildingOption[];
    rooms: ReportCreateRoomOption[];
    facilities: ReportCreateFacilityOption[];
    categories: FacilityCategoryOption[];
    priorities: ReportPriorityOption[];
    preselectedFacilityId: number | null;
    activeDuplicates: SafeDuplicateReportItem[];
};
