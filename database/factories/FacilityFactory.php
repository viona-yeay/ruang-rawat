<?php

namespace Database\Factories;

use App\Enums\FacilityCondition;
use App\Models\DamageCategory;
use App\Models\Facility;
use App\Models\Room;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Facility>
 */
class FacilityFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'asset_code' => strtoupper(fake()->unique()->bothify('AST-####-??')),
            'name' => rtrim(fake()->sentence(3), '.'),
            'room_id' => Room::factory(),
            'default_category_id' => DamageCategory::factory(),
            'qr_token' => (string) Str::uuid(),
            'condition_status' => FacilityCondition::Normal,
            'notes' => null,
            'is_active' => true,
        ];
    }
}
