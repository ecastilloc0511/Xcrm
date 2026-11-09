<?php

namespace App\Modules\Pos\Models;

use App\Core\Models\Branch;
use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PosCashShift extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'pos_cash_shifts';

    protected $fillable = [
        'tenant_id',
        'branch_id',
        'user_id',
        'opened_at',
        'closed_at',
        'opening_amount',
        'closing_expected_amount',
        'closing_counted_amount',
        'difference_amount',
        'status',
        'notes',
    ];

    protected $casts = [
        'opened_at' => 'datetime',
        'closed_at' => 'datetime',
        'opening_amount' => 'decimal:4',
        'closing_expected_amount' => 'decimal:4',
        'closing_counted_amount' => 'decimal:4',
        'difference_amount' => 'decimal:4',
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(PosOrder::class, 'shift_id');
    }
}

