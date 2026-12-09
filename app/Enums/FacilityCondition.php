<?php

namespace App\Enums;

enum FacilityCondition: string
{
    case Normal = 'normal';
    case Rusak = 'rusak';
    case DalamPerbaikan = 'dalam_perbaikan';

    public function label(): string
    {
        return match ($this) {
            self::Normal => 'Normal',
            self::Rusak => 'Rusak',
            self::DalamPerbaikan => 'Dalam Perbaikan',
        };
    }
}
