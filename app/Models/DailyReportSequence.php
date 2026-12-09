<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property string $report_date
 * @property int $last_number
 * @property Carbon|null $updated_at
 */
class DailyReportSequence extends Model
{
    public const CREATED_AT = null;

    protected $primaryKey = 'report_date';

    public $incrementing = false;

    protected $keyType = 'string';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'report_date',
        'last_number',
        'updated_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'last_number' => 'integer',
            'updated_at' => 'datetime',
        ];
    }
}
