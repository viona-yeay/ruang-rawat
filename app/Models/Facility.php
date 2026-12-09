<?php

namespace App\Models;

use App\Enums\FacilityCondition;
use Database\Factories\FacilityFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $asset_code
 * @property string $name
 * @property int $room_id
 * @property int|null $default_category_id
 * @property string $qr_token
 * @property FacilityCondition $condition_status
 * @property string|null $notes
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Facility extends Model
{
    /** @use HasFactory<FacilityFactory> */
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'asset_code',
        'name',
        'room_id',
        'default_category_id',
        'qr_token',
        'condition_status',
        'notes',
        'is_active',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'condition_status' => FacilityCondition::class,
            'is_active' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Facility $facility): void {
            if (empty($facility->qr_token)) {
                $facility->qr_token = (string) Str::uuid();
            }
        });
    }

    /**
     * @return BelongsTo<Room, $this>
     */
    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    /**
     * @return BelongsTo<DamageCategory, $this>
     */
    public function defaultCategory(): BelongsTo
    {
        return $this->belongsTo(DamageCategory::class, 'default_category_id');
    }

    /**
     * @return HasMany<Report, $this>
     */
    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }
}
