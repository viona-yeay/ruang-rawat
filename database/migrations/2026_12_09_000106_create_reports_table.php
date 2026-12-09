<?php

use App\Enums\ReportStatus;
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
        Schema::create('reports', function (Blueprint $table) {
            $table->engine = 'InnoDB';
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';

            $table->id();
            $table->string('code', 32)->unique();
            $table->foreignId('reporter_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('facility_id')->constrained('facilities')->restrictOnDelete();
            $table->foreignId('damage_category_id')->constrained('damage_categories')->restrictOnDelete();
            $table->foreignId('assigned_technician_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('location_detail', 255);
            $table->string('priority', 24);
            $table->string('status', 32)->default(ReportStatus::Menunggu->value);
            $table->text('description');
            $table->text('rejection_reason')->nullable();
            $table->text('resolution_note')->nullable();
            $table->timestamp('invalid_flagged_at')->nullable();
            $table->text('invalid_flag_note')->nullable();
            $table->timestamp('sla_due_at');
            $table->timestamp('assigned_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamp('rejected_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->unsignedTinyInteger('rating')->nullable();
            $table->text('rating_comment')->nullable();
            $table->timestamp('rated_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'priority', 'sla_due_at']);
            $table->index(['reporter_id', 'created_at']);
            $table->index(['assigned_technician_id', 'status']);
            $table->index(['facility_id', 'status']);
            $table->index('invalid_flagged_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
