<?php

namespace App\Models;

use App\Enums\TechnicianSpecialty;
use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property UserRole|null $role
 * @property string|null $identity_number
 * @property string|null $phone
 * @property TechnicianSpecialty|null $specialty
 * @property string|null $avatar_path
 * @property bool $is_active
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'name',
    'email',
    'password',
    'role',
    'identity_number',
    'phone',
    'specialty',
    'avatar_path',
    'is_active',
])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'role' => UserRole::Pelapor->value,
        'is_active' => true,
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'specialty' => TechnicianSpecialty::class,
            'is_active' => 'boolean',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    public function isActive(): bool
    {
        return (bool) $this->is_active;
    }

    public function hasRole(UserRole|string ...$roles): bool
    {
        $currentRole = $this->role?->value;

        if ($currentRole === null) {
            return false;
        }

        foreach ($roles as $role) {
            $expected = $role instanceof UserRole ? $role->value : $role;

            if ($currentRole === $expected) {
                return true;
            }
        }

        return false;
    }

    public function avatarUrl(): ?string
    {
        if (! is_string($this->avatar_path) || $this->avatar_path === '') {
            return null;
        }

        return Storage::disk('public')->url($this->avatar_path);
    }

    /**
     * @return HasMany<Report, $this>
     */
    public function reportedReports(): HasMany
    {
        return $this->hasMany(Report::class, 'reporter_id');
    }

    /**
     * @return HasMany<Report, $this>
     */
    public function assignedReports(): HasMany
    {
        return $this->hasMany(Report::class, 'assigned_technician_id');
    }

    /**
     * @return HasMany<ReportLog, $this>
     */
    public function reportLogs(): HasMany
    {
        return $this->hasMany(ReportLog::class, 'actor_id');
    }

    /**
     * @return HasMany<ReportPhoto, $this>
     */
    public function uploadedPhotos(): HasMany
    {
        return $this->hasMany(ReportPhoto::class, 'uploaded_by');
    }

    /**
     * @return HasMany<ReportWatcher, $this>
     */
    public function reportWatchers(): HasMany
    {
        return $this->hasMany(ReportWatcher::class);
    }

    /**
     * @return BelongsToMany<Report, $this>
     */
    public function watchedReports(): BelongsToMany
    {
        return $this->belongsToMany(Report::class, 'report_watchers', 'user_id', 'report_id');
    }
}
