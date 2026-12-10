<?php

use App\Enums\FacilityCondition;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('facilities', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';

            $table->id();
            $table->string('asset_code', 50)->unique();
            $table->string('name', 150);
            $table->foreignId('room_id')->constrained('rooms')->restrictOnDelete();
            $table->foreignId('default_category_id')->nullable()->constrained('damage_categories')->nullOnDelete();
            $table->char('qr_token', 36)->unique();
            $table->string('condition_status', 32)->default(FacilityCondition::Normal->value);
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['room_id', 'is_active']);
            $table->index('condition_status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('facilities');
    }
};
