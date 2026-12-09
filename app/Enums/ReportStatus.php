<?php

namespace App\Enums;

enum ReportStatus: string
{
    case Menunggu = 'menunggu';
    case Ditugaskan = 'ditugaskan';
    case DalamPerbaikan = 'dalam_perbaikan';
    case Tertunda = 'tertunda';
    case MenungguKonfirmasi = 'menunggu_konfirmasi';
    case Selesai = 'selesai';
    case Ditolak = 'ditolak';
    case Dibatalkan = 'dibatalkan';

    public function label(): string
    {
        return match ($this) {
            self::Menunggu => 'Menunggu',
            self::Ditugaskan => 'Ditugaskan',
            self::DalamPerbaikan => 'Dalam Perbaikan',
            self::Tertunda => 'Tertunda',
            self::MenungguKonfirmasi => 'Menunggu Konfirmasi',
            self::Selesai => 'Selesai',
            self::Ditolak => 'Ditolak',
            self::Dibatalkan => 'Dibatalkan',
        };
    }

    public function isTerminal(): bool
    {
        return in_array($this, [self::Selesai, self::Ditolak, self::Dibatalkan], true);
    }

    public function isActive(): bool
    {
        return ! $this->isTerminal();
    }
}
