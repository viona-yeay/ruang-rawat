<?php

namespace App\Enums;

enum TechnicianSpecialty: string
{
    case ElektronikVending = 'elektronik_vending';
    case Listrik = 'listrik';
    case PendinginAc = 'pendingin_ac';
    case SanitasiAir = 'sanitasi_air';
    case FurniturBangunan = 'furnitur_bangunan';
    case JaringanWifi = 'jaringan_wifi';
    case Umum = 'umum';

    public function label(): string
    {
        return match ($this) {
            self::ElektronikVending => 'Elektronik & Vending',
            self::Listrik => 'Listrik',
            self::PendinginAc => 'Pendingin & AC',
            self::SanitasiAir => 'Sanitasi & Air',
            self::FurniturBangunan => 'Furnitur & Bangunan',
            self::JaringanWifi => 'Jaringan & Wi-Fi',
            self::Umum => 'Umum',
        };
    }

    public function dashboardGroup(): string
    {
        return match ($this) {
            self::ElektronikVending, self::Listrik => 'Elektronik & Listrik',
            self::PendinginAc, self::SanitasiAir, self::FurniturBangunan => 'AC, Air & Gedung',
            self::JaringanWifi, self::Umum => 'Jaringan & Umum',
        };
    }
}
