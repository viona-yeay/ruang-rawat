<?php

namespace App\Models;

use App\Enums\ReportPriority;
use App\Enums\ReportStatus;
use Database\Factories\ReportFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $code
 * @property int $reporter_id
 * @property int $facility_id
 * @property int $damage_category_id
 * @property int|null $assigned_technician_id
 * @property string $location_detail
 * @property ReportPriority $priority
 * @property ReportStatus|null $status
 * @property string $description
 * @property string|null $rejection_reason
 * @property string|null $resolution_note
 * @property Carbon|null $invalid_flagged_at
 * @property string|null $invalid_flag_note
 * @property Carbon|null $sla_due_at
 * @property Carbon|null $assigned_at
 * @property Carbon|null $started_at
 * @property Carbon|null $submitted_at
 * @property Carbon|null $resolved_at
 * @property Carbon|null $rejected_at
 * @property Carbon|null $cancelled_at
 * @property int|null $rating
 * @property string|null $rating_comment
 * @property Carbon|null $rated_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Report extends Model
{
    /** @use HasFactory<ReportFactory> */
    use HasFactory;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => ReportStatus::Menunggu->value,
    ];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'code',
        'reporter_id',
        'facility_id',
        'damage_category_id',
        'assigned_technician_id',
        'location_detail',
        'priority',
        'status',
        'description',
        'rejection_reason',
        'resolution_note',
        'invalid_flagged_at',
        'invalid_flag_note',
        'sla_due_at',
        'assigned_at',
        'started_at',
        'submitted_at',
        'resolved_at',
        'rejected_at',
        'cancelled_at',
        'rating',
        'rating_comment',
        'rated_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'priority' => ReportPriority::class,
            'status' => ReportStatus::class,
            'invalid_flagged_at' => 'datetime',
            'sla_due_at' => 'datetime',
            'assigned_at' => 'datetime',
            'started_at' => 'datetime',
            'submitted_at' => 'datetime',
            'resolved_at' => 'datetime',
            'rejected_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'rating' => 'integer',
            'rated_at' => 'datetime',
        ];
    }

    public function isOverdue(): bool
    {
        return $this->status !== null
            && ! $this->status->isTerminal()
            && ($this->sla_due_at?->isPast() ?? false);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporter_id');
    }

    /**
     * @return BelongsTo<Facility, $this>
     */
    public function facility(): BelongsTo
    {
        return $this->belongsTo(Facility::class);
    }

    /**
     * @return BelongsTo<DamageCategory, $this>
     */
    public function damageCategory(): BelongsTo
    {
        return $this->belongsTo(DamageCategory::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function assignedTechnician(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_technician_id');
    }

    /**
     * @return HasMany<ReportLog, $this>
     */
    public function logs(): HasMany
    {
        return $this->hasMany(ReportLog::class);
    }

    /**
     * @return HasMany<ReportPhoto, $this>
     */
    public function photos(): HasMany
    {
        return $this->hasMany(ReportPhoto::class);
    }

    /**
     * @return HasMany<ReportWatcher, $this>
     */
    public function watchers(): HasMany
    {
        return $this->hasMany(ReportWatcher::class);
    }

    /**
     * @return BelongsToMany<User, $this>
     */
    public function watcherUsers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'report_watchers', 'report_id', 'user_id');
    }
}
