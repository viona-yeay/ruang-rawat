<?php

namespace Database\Factories;

use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Report;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Report>
 */
class ReportFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'code' => 'RR-'.now()->format('Ymd').'-'.fake()->unique()->numerify('####'),
            'reporter_id' => User::factory()->pelapor(),
            'facility_id' => Facility::factory(),
            'damage_category_id' => DamageCategory::factory(),
            'assigned_technician_id' => null,
            'location_detail' => fake()->sentence(4),
            'priority' => ReportPriority::Sedang,
            'status' => ReportStatus::Menunggu,
            'description' => fake()->paragraph(),
            'sla_due_at' => now()->addHours(ReportPriority::Sedang->slaHours()),
        ];
    }
}
