<?php

namespace Database\Seeders;

use App\Enums\FacilityCondition;
use App\Enums\ReportLogAction;
use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Enums\TechnicianSpecialty;
use App\Enums\UserRole;
use App\Models\Building;
use App\Models\DailyReportSequence;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Report;
use App\Models\ReportLog;
use App\Models\Room;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;

class CampusDemoSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $password = Hash::make('password');

        $admin = User::updateOrCreate(
            ['email' => 'admin@ruangrawat.test'],
            [
                'name' => 'Admin Sarpras',
                'password' => $password,
                'email_verified_at' => now(),
                'role' => UserRole::Admin,
                'identity_number' => '1980010101',
                'phone' => '081200000001',
                'specialty' => null,
                'is_active' => true,
            ]
        );

        $andiPelapor = User::updateOrCreate(
            ['email' => 'pelapor@ruangrawat.test'],
            [
                'name' => 'Andi Saputra',
                'password' => $password,
                'email_verified_at' => now(),
                'role' => UserRole::Pelapor,
                'identity_number' => '2401001001',
                'phone' => '081200000002',
                'specialty' => null,
                'is_active' => true,
            ]
        );

        $sitiPelapor = User::updateOrCreate(
            ['email' => 'siti@ruangrawat.test'],
            [
                'name' => 'Siti Rahma',
                'password' => $password,
                'email_verified_at' => now(),
                'role' => UserRole::Pelapor,
                'identity_number' => '1985041201',
                'phone' => '081200000003',
                'specialty' => null,
                'is_active' => true,
            ]
        );

        User::updateOrCreate(
            ['email' => 'budi@ruangrawat.test'],
            [
                'name' => 'Budi Santoso',
                'password' => $password,
                'email_verified_at' => now(),
                'role' => UserRole::Teknisi,
                'identity_number' => '1990010101',
                'phone' => '081200000004',
                'specialty' => TechnicianSpecialty::ElektronikVending,
                'is_active' => true,
            ]
        );

        $andiTeknisi = User::updateOrCreate(
            ['email' => 'andi@ruangrawat.test'],
            [
                'name' => 'Andi Pratama',
                'password' => $password,
                'email_verified_at' => now(),
                'role' => UserRole::Teknisi,
                'identity_number' => '1991020202',
                'phone' => '081200000005',
                'specialty' => TechnicianSpecialty::PendinginAc,
                'is_active' => true,
            ]
        );

        $rudiTeknisi = User::updateOrCreate(
            ['email' => 'rudi@ruangrawat.test'],
            [
                'name' => 'Rudi Hartono',
                'password' => $password,
                'email_verified_at' => now(),
                'role' => UserRole::Teknisi,
                'identity_number' => '1992030303',
                'phone' => '081200000006',
                'specialty' => TechnicianSpecialty::JaringanWifi,
                'is_active' => true,
            ]
        );

        $dimasTeknisi = User::updateOrCreate(
            ['email' => 'dimas@ruangrawat.test'],
            [
                'name' => 'Dimas Saputra',
                'password' => $password,
                'email_verified_at' => now(),
                'role' => UserRole::Teknisi,
                'identity_number' => '1993040404',
                'phone' => '081200000007',
                'specialty' => TechnicianSpecialty::Umum,
                'is_active' => true,
            ]
        );

        $gedungA = Building::updateOrCreate(
            ['code' => 'GD-A'],
            [
                'name' => 'Gedung A Perkuliahan',
                'floors_count' => 3,
                'description' => 'Gedung perkuliahan utama dan layanan mahasiswa.',
                'is_active' => true,
            ]
        );

        $gedungB = Building::updateOrCreate(
            ['code' => 'GD-B'],
            [
                'name' => 'Gedung B Lab & Multimedia',
                'floors_count' => 2,
                'description' => 'Gedung laboratorium komputer dan ruang multimedia.',
                'is_active' => true,
            ]
        );

        $koridorLantai1 = Room::updateOrCreate(
            ['building_id' => $gedungA->id, 'name' => 'Koridor Lantai 1'],
            ['floor' => 'Lantai 1', 'is_active' => true]
        );

        $kelasA201 = Room::updateOrCreate(
            ['building_id' => $gedungA->id, 'name' => 'Ruang Kelas A-201'],
            ['floor' => 'Lantai 2', 'is_active' => true]
        );

        $toiletLantai1 = Room::updateOrCreate(
            ['building_id' => $gedungA->id, 'name' => 'Toilet Umum Lantai 1'],
            ['floor' => 'Lantai 1', 'is_active' => true]
        );

        $multimediaB102 = Room::updateOrCreate(
            ['building_id' => $gedungB->id, 'name' => 'Ruang Multimedia B-102'],
            ['floor' => 'Lantai 1', 'is_active' => true]
        );

        $categories = [
            'elektronik-listrik' => ['name' => 'Elektronik & Listrik', 'icon' => 'zap'],
            'pendingin-ruangan' => ['name' => 'Pendingin Ruangan', 'icon' => 'wind'],
            'perabot-furnitur' => ['name' => 'Perabot & Furnitur', 'icon' => 'armchair'],
            'sanitasi-air' => ['name' => 'Sanitasi & Air', 'icon' => 'droplets'],
            'bangunan' => ['name' => 'Bangunan & Struktur', 'icon' => 'building-2'],
            'jaringan-internet' => ['name' => 'Jaringan & Internet', 'icon' => 'wifi'],
        ];

        /** @var array<string, DamageCategory> $categoryModels */
        $categoryModels = [];
        foreach ($categories as $slug => $category) {
            $categoryModels[$slug] = DamageCategory::updateOrCreate(
                ['slug' => $slug],
                [
                    'name' => $category['name'],
                    'icon' => $category['icon'],
                    'is_active' => true,
                ]
            );
        }

        $vendingMachine = Facility::updateOrCreate(
            ['asset_code' => 'VM-GDA-01'],
            [
                'name' => 'Vending Machine Gedung A Lantai 1',
                'room_id' => $koridorLantai1->id,
                'default_category_id' => $categoryModels['elektronik-listrik']->id,
                'condition_status' => FacilityCondition::Rusak,
                'notes' => 'Terletak di sebelah lobi utama Gedung A.',
                'is_active' => true,
            ]
        );

        $acA201 = Facility::updateOrCreate(
            ['asset_code' => 'AC-GDA-201'],
            [
                'name' => 'AC Ruang Kelas A-201',
                'room_id' => $kelasA201->id,
                'default_category_id' => $categoryModels['pendingin-ruangan']->id,
                'condition_status' => FacilityCondition::Rusak,
                'notes' => 'Unit AC split sisi depan papan tulis.',
                'is_active' => true,
            ]
        );

        $proyektorB102 = Facility::updateOrCreate(
            ['asset_code' => 'PROJ-GDB-102'],
            [
                'name' => 'Proyektor Ruang Multimedia',
                'room_id' => $multimediaB102->id,
                'default_category_id' => $categoryModels['elektronik-listrik']->id,
                'condition_status' => FacilityCondition::Normal,
                'notes' => 'Proyektor utama gantung plafon.',
                'is_active' => true,
            ]
        );

        $toiletGda01 = Facility::updateOrCreate(
            ['asset_code' => 'TOI-GDA-01'],
            [
                'name' => 'Toilet Umum Lantai 1',
                'room_id' => $toiletLantai1->id,
                'default_category_id' => $categoryModels['sanitasi-air']->id,
                'condition_status' => FacilityCondition::Normal,
                'notes' => 'Area sanitasi dekat tangga timur.',
                'is_active' => true,
            ]
        );

        $wifiGda01 = Facility::updateOrCreate(
            ['asset_code' => 'WIFI-GDA-01'],
            [
                'name' => 'Access Point Wi-Fi Lantai 1',
                'room_id' => $koridorLantai1->id,
                'default_category_id' => $categoryModels['jaringan-internet']->id,
                'condition_status' => FacilityCondition::DalamPerbaikan,
                'notes' => 'Access point koridor tengah Gedung A.',
                'is_active' => true,
            ]
        );

        $kursiA201 = Facility::updateOrCreate(
            ['asset_code' => 'KUR-GDA-201'],
            [
                'name' => 'Kursi & Meja Kelas A-201',
                'room_id' => $kelasA201->id,
                'default_category_id' => $categoryModels['perabot-furnitur']->id,
                'condition_status' => FacilityCondition::Normal,
                'notes' => 'Set kursi dan meja kuliah baris tengah.',
                'is_active' => true,
            ]
        );

        $seedBaseTime = Carbon::parse('2026-12-09 08:00:00', config('app.timezone'));

        $reportDefinitions = [
            [
                'code' => 'RR-20261209-0001',
                'attributes' => [
                    'reporter_id' => $andiPelapor->id,
                    'facility_id' => $vendingMachine->id,
                    'damage_category_id' => $categoryModels['elektronik-listrik']->id,
                    'assigned_technician_id' => null,
                    'location_detail' => 'Koridor Lantai 1 sebelah lobi utama Gedung A',
                    'priority' => ReportPriority::Tinggi,
                    'status' => ReportStatus::Menunggu,
                    'description' => 'Vending machine tidak merespons pembayaran QRIS dan layar sentuh macet.',
                    'sla_due_at' => $seedBaseTime->copy()->addHours(ReportPriority::Tinggi->slaHours()),
                ],
                'log_actor_id' => $andiPelapor->id,
                'log_note' => 'Laporan dibuat oleh pelapor melalui portal.',
            ],
            [
                'code' => 'RR-20261209-0002',
                'attributes' => [
                    'reporter_id' => $sitiPelapor->id,
                    'facility_id' => $acA201->id,
                    'damage_category_id' => $categoryModels['pendingin-ruangan']->id,
                    'assigned_technician_id' => $andiTeknisi->id,
                    'location_detail' => 'Ruang Kelas A-201 sisi depan',
                    'priority' => ReportPriority::Sedang,
                    'status' => ReportStatus::Ditugaskan,
                    'description' => 'AC mengeluarkan angin hangat dan meneteskan air ke lantai kelas.',
                    'sla_due_at' => $seedBaseTime->copy()->addHours(ReportPriority::Sedang->slaHours()),
                    'assigned_at' => $seedBaseTime->copy()->addMinutes(30),
                ],
                'log_actor_id' => $admin->id,
                'log_note' => 'Teknisi pendingin ruangan ditugaskan untuk pemeriksaan unit AC.',
            ],
            [
                'code' => 'RR-20261209-0003',
                'attributes' => [
                    'reporter_id' => $andiPelapor->id,
                    'facility_id' => $wifiGda01->id,
                    'damage_category_id' => $categoryModels['jaringan-internet']->id,
                    'assigned_technician_id' => $rudiTeknisi->id,
                    'location_detail' => 'Plafon Koridor Lantai 1 dekat area duduk mahasiswa',
                    'priority' => ReportPriority::Tinggi,
                    'status' => ReportStatus::DalamPerbaikan,
                    'description' => 'Sinyal Wi-Fi kampus terputus setiap 5 menit dan indikator lampu berkedip merah.',
                    'sla_due_at' => $seedBaseTime->copy()->addHours(ReportPriority::Tinggi->slaHours()),
                    'assigned_at' => $seedBaseTime->copy()->addMinutes(15),
                    'started_at' => $seedBaseTime->copy()->addMinutes(45),
                ],
                'log_actor_id' => $rudiTeknisi->id,
                'log_note' => 'Teknisi sedang mengganti konektor PoE dan mengecek switch lantai 1.',
            ],
            [
                'code' => 'RR-20261209-0004',
                'attributes' => [
                    'reporter_id' => $sitiPelapor->id,
                    'facility_id' => $toiletGda01->id,
                    'damage_category_id' => $categoryModels['sanitasi-air']->id,
                    'assigned_technician_id' => $dimasTeknisi->id,
                    'location_detail' => 'Toilet Umum Lantai 1 bilik nomor 2',
                    'priority' => ReportPriority::Rendah,
                    'status' => ReportStatus::Selesai,
                    'description' => 'Keran wastafel bocor terus-menerus sehingga lantai menjadi licin.',
                    'resolution_note' => 'Seal karet dan cartridge keran telah diganti dengan komponen baru.',
                    'sla_due_at' => $seedBaseTime->copy()->addHours(ReportPriority::Rendah->slaHours()),
                    'assigned_at' => $seedBaseTime->copy()->addMinutes(20),
                    'started_at' => $seedBaseTime->copy()->addHour(),
                    'submitted_at' => $seedBaseTime->copy()->addHours(2),
                    'resolved_at' => $seedBaseTime->copy()->addHours(3),
                    'rating' => 5,
                    'rating_comment' => 'Penanganan cepat dan area kembali bersih serta kering.',
                    'rated_at' => $seedBaseTime->copy()->addHours(4),
                ],
                'log_actor_id' => $sitiPelapor->id,
                'log_note' => 'Perbaikan telah dikonfirmasi selesai oleh pelapor.',
            ],
        ];

        foreach ($reportDefinitions as $definition) {
            $report = Report::firstOrCreate(
                ['code' => $definition['code']],
                $definition['attributes']
            );

            if ($report->wasRecentlyCreated) {
                ReportLog::create([
                    'report_id' => $report->id,
                    'actor_id' => $definition['log_actor_id'],
                    'action' => ReportLogAction::Created,
                    'from_status' => null,
                    'to_status' => $report->status->value,
                    'note' => $definition['log_note'],
                    'metadata' => ['seeded' => true],
                ]);
            }
        }

        $existingLastNumber = DailyReportSequence::query()
            ->where('report_date', '2026-12-09')
            ->value('last_number');

        DailyReportSequence::updateOrCreate(
            ['report_date' => '2026-12-09'],
            ['last_number' => max(4, (int) ($existingLastNumber ?? 0))]
        );

        // Keep seeded facilities synchronized with active vs resolved report states.
        $vendingMachine->update(['condition_status' => FacilityCondition::Rusak]);
        $acA201->update(['condition_status' => FacilityCondition::Rusak]);
        $wifiGda01->update(['condition_status' => FacilityCondition::DalamPerbaikan]);
        $toiletGda01->update(['condition_status' => FacilityCondition::Normal]);
        $proyektorB102->update(['condition_status' => FacilityCondition::Normal]);
        $kursiA201->update(['condition_status' => FacilityCondition::Normal]);
    }
}
