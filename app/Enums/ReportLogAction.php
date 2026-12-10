<?php

namespace App\Enums;

enum ReportLogAction: string
{
    case Created = 'created';
    case Assigned = 'assigned';
    case Reassigned = 'reassigned';
    case StatusChanged = 'status_changed';
    case PriorityChanged = 'priority_changed';
    case InvalidFlagged = 'invalid_flagged';
    case InvalidFlagDismissed = 'invalid_flag_dismissed';
    case CompletionSubmitted = 'completion_submitted';
    case RevisionRequested = 'revision_requested';
    case Completed = 'completed';
    case Rejected = 'rejected';
    case Cancelled = 'cancelled';
    case Rated = 'rated';

    public function label(): string
    {
        return match ($this) {
            self::Created => 'Laporan Dibuat',
            self::Assigned => 'Teknisi Ditugaskan',
            self::Reassigned => 'Teknisi Dialihkan',
            self::StatusChanged => 'Status Diubah',
            self::PriorityChanged => 'Prioritas Diubah',
            self::InvalidFlagged => 'Ditandai Tidak Valid',
            self::InvalidFlagDismissed => 'Temuan Tidak Valid Diabaikan',
            self::CompletionSubmitted => 'Penyelesaian Diajukan',
            self::RevisionRequested => 'Perbaikan Ulang Diminta',
            self::Completed => 'Laporan Selesai',
            self::Rejected => 'Laporan Ditolak',
            self::Cancelled => 'Laporan Dibatalkan',
            self::Rated => 'Penilaian Diberikan',
        };
    }
}
