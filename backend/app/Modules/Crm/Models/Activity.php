<?php

namespace App\Modules\Crm\Models;

use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

class Activity extends Model
{
    use HasFactory, HasUuids, SoftDeletes, BelongsToTenant;

    protected $table = 'activities';

    protected $attributes = [
        'status' => 'pending',
        'priority' => 'medium',
        'type' => 'task',
    ];

    protected $fillable = [
        'tenant_id',
        'type',
        'subject',
        'description',
        'due_date',
        'status',
        'priority',
        'assigned_user_id',
        'customer_id',
        'lead_id',
        'opportunity_id',
        'completed_at',
        'result',
    ];

    protected $casts = [
        'due_date' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'lead_id');
    }

    public function opportunity(): BelongsTo
    {
        return $this->belongsTo(Opportunity::class, 'opportunity_id');
    }

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_user_id');
    }

    /**
     * Mark this activity as completed.
     */
    public function markAsCompleted(?string $result = null): void
    {
        $this->status = 'completed';
        $this->completed_at = Carbon::now();
        if ($result !== null) {
            $this->result = $result;
        }
        $this->save();
    }
}
