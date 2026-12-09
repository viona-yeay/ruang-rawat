<?php

use App\Enums\UserRole;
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
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 32)->default(UserRole::Pelapor->value)->after('password');
            $table->string('identity_number', 64)->nullable()->after('role');
            $table->string('phone', 32)->nullable()->after('identity_number');
            $table->string('specialty', 50)->nullable()->after('phone');
            $table->string('avatar_path', 255)->nullable()->after('specialty');
            $table->boolean('is_active')->default(true)->after('avatar_path');

            $table->index(['role', 'is_active']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['role', 'is_active']);
            $table->dropColumn([
                'role',
                'identity_number',
                'phone',
                'specialty',
                'avatar_path',
                'is_active',
            ]);
        });
    }
};
