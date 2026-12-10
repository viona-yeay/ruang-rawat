<?php

namespace App\Enums;

enum ReportPriority: string
{
    case Rendah = 'rendah';
    case Sedang = 'sedang';
    case Tinggi = 'tinggi';

    public function label(): string
    {
        return match ($this) {
            self::Rendah => 'Rendah',
            self::Sedang => 'Sedang',
            self::Tinggi => 'Tinggi',
        };
    }

    public function slaHours(): int
    {
        return match ($this) {
            self::Tinggi => 4,
            self::Sedang => 24,
            self::Rendah => 72,
        };
    }
}
