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

export type NotificationPreviewItem = {
    id: string;
    title: string;
    message: string;
    url: string;
    is_read: boolean;
    created_at_human: string | null;
};

export type NotificationListItem = NotificationPreviewItem & {
    report_id: number | null;
    report_code: string | null;
    action: string | null;
    status: ReportStatus | null;
    read_at: string | null;
    created_at_label: string | null;
};

export type SharedPageProps = {
    name: string;
    auth: {
        user: AuthUser | null;
    };
    unreadNotificationsCount: number;
    recentNotifications: NotificationPreviewItem[];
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
    latest_revision_note?: string | null;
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
        firstUnratedReportId: number | null;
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

export type ReportPhotoType = 'before' | 'inspection' | 'after';

export type ReportListTab = 'mine' | 'watched';

export type ReportStatusFilter = 'all' | ReportStatus;

export type ReportPriorityFilter = 'all' | ReportPriority;

export type ReportSelectOption<T extends string = string> = {
    value: T;
    label: string;
};

export type ReportListItem = {
    id: number;
    code: string;
    facility_id: number;
    facility_name: string;
    facility_asset_code: string;
    building_code: string | null;
    building_name: string | null;
    room_name: string | null;
    room_floor: string | null;
    category_name: string | null;
    category_icon: string | null;
    location_detail: string;
    priority: ReportPriority;
    priority_label: string;
    status: ReportStatus;
    status_label: string;
    description: string;
    reporter_name: string;
    is_masked_watcher: boolean;
    is_owner: boolean;
    is_watching: boolean;
    assigned_technician_id: number | null;
    assigned_technician_name: string | null;
    assigned_technician_specialty: string | null;
    sla_due_at: string | null;
    sla_due_label: string | null;
    is_overdue: boolean;
    is_invalid_flagged: boolean;
    invalid_flag_note: string | null;
    photos_count: number;
    created_at: string | null;
    created_at_label: string | null;
    created_at_human: string | null;
    updated_at_human: string | null;
};

export type PaginationLinkItem = {
    url: string | null;
    label: string;
    active: boolean;
};

export type PaginatedData<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: PaginationLinkItem[];
};

export type PelaporReportsPageProps = {
    reports: PaginatedData<ReportListItem>;
    tab: ReportListTab;
    counts: {
        mine: number;
        watched: number;
    };
    filters: {
        tab: ReportListTab;
        q: string;
        status: ReportStatusFilter;
        priority: ReportPriorityFilter;
    };
    statusOptions: Array<ReportSelectOption<ReportStatus>>;
    priorityOptions: Array<ReportSelectOption<ReportPriority>>;
};

export type AdminReportCategoryOption = {
    id: number;
    name: string;
    icon: string;
    is_active: boolean;
};

export type AdminReportTechnicianOption = {
    id: number;
    name: string;
    specialty_label: string;
    is_active: boolean;
    active_tasks_count: number;
};

export type AdminTriageTechnicianOption = {
    id: number;
    name: string;
    specialty_label: string;
    active_tasks_count: number;
};

export type AdminReportsPageProps = {
    reports: PaginatedData<ReportListItem>;
    filters: {
        q: string;
        status: ReportStatusFilter;
        priority: ReportPriorityFilter;
        building_id: string;
        category_id: string;
        technician_id: string;
        overdue: boolean;
        invalid_flagged: boolean;
    };
    selectedTechnician: AdminReportTechnicianOption | null;
    buildings: BuildingOption[];
    categories: AdminReportCategoryOption[];
    technicians: AdminReportTechnicianOption[];
    statusOptions: Array<ReportSelectOption<ReportStatus>>;
    priorityOptions: Array<ReportSelectOption<ReportPriority>>;
    summary: {
        total: number;
        waiting: number;
        in_progress: number;
        pending_confirmation: number;
        overdue: number;
        invalid_flagged: number;
        filtered: number;
    };
};

export type ReportPhotoItem = {
    id: number;
    type: ReportPhotoType;
    type_label: string;
    url: string;
    original_name: string | null;
    uploader_name: string;
    created_at: string | null;
    created_at_label: string | null;
};

export type ReportLogItem = {
    id: number;
    action: string;
    action_label: string;
    from_status: ReportStatus | null;
    from_status_label: string | null;
    to_status: ReportStatus | null;
    to_status_label: string | null;
    actor_name: string;
    actor_role_label: string;
    note: string | null;
    created_at: string | null;
    created_at_label: string | null;
    created_at_human: string | null;
};

export type ReportDetail = {
    id: number;
    code: string;
    location_detail: string;
    priority: ReportPriority;
    priority_label: string;
    status: ReportStatus;
    status_label: string;
    is_terminal: boolean;
    description: string;
    rejection_reason: string | null;
    resolution_note: string | null;
    invalid_flagged_at: string | null;
    invalid_flagged_at_label: string | null;
    invalid_flag_note: string | null;
    is_invalid_flagged: boolean;
    sla_due_at: string | null;
    sla_due_label: string | null;
    is_overdue: boolean;
    assigned_at: string | null;
    assigned_at_label: string | null;
    started_at_label: string | null;
    submitted_at_label: string | null;
    resolved_at_label: string | null;
    rejected_at_label: string | null;
    cancelled_at: string | null;
    cancelled_at_label: string | null;
    rating: number | null;
    rating_comment: string | null;
    rated_at_label: string | null;
    created_at: string | null;
    created_at_label: string | null;
    created_at_human: string | null;
    updated_at_human: string | null;
    watchers_count: number;
    facility: {
        id: number;
        asset_code: string;
        name: string;
        condition_status: FacilityCondition;
        condition_label: string;
        is_active: boolean;
        building_code: string;
        building_name: string;
        room_name: string;
        room_floor: string;
    };
    category: {
        id: number;
        name: string;
        icon: string;
    } | null;
    reporter: {
        name: string;
        email: string | null;
        identity_number: string | null;
        phone: string | null;
        avatar_url: string | null;
        is_masked: boolean;
    };
    assigned_technician: {
        id: number;
        name: string;
        specialty: TechnicianSpecialty | null;
        specialty_label: string;
        avatar_url: string | null;
    } | null;
};

export type ReportDetailPageProps = {
    report: ReportDetail;
    photos: {
        before: ReportPhotoItem[];
        inspection: ReportPhotoItem[];
        after: ReportPhotoItem[];
    };
    logs: ReportLogItem[];
    latestRevisionNote: string | null;
    adminTriage: {
        technicians: AdminTriageTechnicianOption[];
        priorityOptions: Array<ReportSelectOption<ReportPriority>>;
    } | null;
    permissions: {
        canCancel: boolean;
        isWatching: boolean;
        canWatch: boolean;
        canUnwatch: boolean;
        isMaskedWatcher: boolean;
        canAssign: boolean;
        canReassign: boolean;
        canChangePriority: boolean;
        canReject: boolean;
        canDismissInvalidFlag: boolean;
        canConfirm: boolean;
        canRequestRevision: boolean;
        canStartWork: boolean;
        canPauseWork: boolean;
        canResumeWork: boolean;
        canFlagInvalid: boolean;
        canSubmitCompletion: boolean;
        canRate: boolean;
    };
};

export type TechnicianTaskItem = {
    id: number;
    code: string;
    facility_id: number;
    facility_name: string;
    facility_asset_code: string;
    building_code: string | null;
    building_name: string | null;
    room_name: string | null;
    room_floor: string | null;
    category_name: string | null;
    category_icon: string | null;
    location_detail: string;
    priority: ReportPriority;
    priority_label: string;
    status: ReportStatus;
    status_label: string;
    description: string;
    sla_due_at: string | null;
    sla_due_label: string | null;
    sla_remaining_human: string | null;
    is_overdue: boolean;
    is_invalid_flagged: boolean;
    invalid_flag_note: string | null;
    latest_revision_note: string | null;
    photos_count: number;
    assigned_at_label: string | null;
    started_at_label: string | null;
    can_quick_start: boolean;
};

export type TechnicianTasksPageProps = {
    tasks: PaginatedData<TechnicianTaskItem>;
    summary: {
        total_active: number;
        assigned: number;
        in_progress: number;
        paused: number;
        pending_confirmation: number;
        overdue: number;
    };
    filters: {
        q: string;
        status: ReportStatusFilter;
        priority: ReportPriorityFilter;
    };
    statusOptions: Array<ReportSelectOption<ReportStatus>>;
    priorityOptions: Array<ReportSelectOption<ReportPriority>>;
};

export type TechnicianHistoryItem = {
    id: number;
    code: string;
    facility_id: number;
    facility_name: string;
    facility_asset_code: string;
    building_code: string | null;
    building_name: string | null;
    room_name: string | null;
    room_floor: string | null;
    category_name: string | null;
    location_detail: string;
    priority: ReportPriority;
    priority_label: string;
    status: ReportStatus;
    status_label: string;
    resolution_note: string | null;
    submitted_at_label: string | null;
    resolved_at_label: string | null;
    sla_due_label: string | null;
    is_sla_met: boolean;
    rating: number | null;
    rating_comment: string | null;
    rated_at_label: string | null;
    photos_count: number;
};

export type TechnicianHistoryPageProps = {
    history: PaginatedData<TechnicianHistoryItem>;
    summary: {
        completed_total: number;
        pending_confirmation: number;
        on_time_sla_count: number;
        sla_compliance_rate: number;
        average_rating: number | null;
        rated_count: number;
    };
    filters: {
        q: string;
        status: ReportStatusFilter;
    };
    statusOptions: Array<ReportSelectOption<ReportStatus>>;
};

export type NotificationsPageProps = {
    notifications: PaginatedData<NotificationListItem>;
    filter: 'all' | 'unread';
    counts: {
        all: number;
        unread: number;
    };
};
