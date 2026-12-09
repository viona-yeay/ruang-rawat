<?php

namespace Database\Factories;

use App\Models\Building;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Building>
 */
class BuildingFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'code' => strtoupper(fake()->unique()->bothify('GD-?##')),
            'name' => 'Gedung '.rtrim(fake()->unique()->sentence(2), '.'),
            'floors_count' => fake()->numberBetween(1, 5),
            'description' => fake()->sentence(),
            'is_active' => true,
        ];
    }
}
