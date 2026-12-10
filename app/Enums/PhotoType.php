<?php

namespace App\Enums;

enum PhotoType: string
{
    case Before = 'before';
    case After = 'after';
    case Inspection = 'inspection';

    public function label(): string
    {
        return match ($this) {
            self::Before => 'Foto Kerusakan',
            self::After => 'Foto Perbaikan',
            self::Inspection => 'Foto Inspeksi',
        };
    }
}
