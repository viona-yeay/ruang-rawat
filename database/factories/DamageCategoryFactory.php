<?php

namespace Database\Factories;

use App\Models\DamageCategory;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<DamageCategory>
 */
class DamageCategoryFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = rtrim(fake()->unique()->sentence(2), '.');

        return [
            'name' => $name,
            'slug' => Str::slug($name),
            'icon' => fake()->randomElement(['zap', 'wind', 'armchair', 'droplets', 'building-2', 'wifi']),
            'is_active' => true,
        ];
    }
}
