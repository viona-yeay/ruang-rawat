<?php

namespace App\Enums;

enum UserRole: string
{
    case Pelapor = 'pelapor';
    case Admin = 'admin';
    case Teknisi = 'teknisi';

    public function label(): string
    {
        return match ($this) {
            self::Pelapor => 'Pelapor',
            self::Admin => 'Admin',
            self::Teknisi => 'Teknisi',
        };
    }
}
