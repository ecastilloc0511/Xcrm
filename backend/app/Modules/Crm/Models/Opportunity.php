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

class Opportunity extends Model
{
    use HasFactory, HasUuids, SoftDeletes, BelongsToTenant;

    protected $table = 'opportunities';

    protected $fillable = [
        'tenant_id',
        'code',
        'name',
        'customer_id',
        'lead_id',
        'pipeline_id',
        'pipeline_stage_id',
        'assigned_user_id',
        'amount',
        'currency',
        'probability',
        'expected_close_date',
        'status',
        'won_at',
        'lost_at',
        'lost_reason',
        'notes',
    ];

    protected $casts = [
        'amount' => 'decimal:4',
        'probability' => 'integer',
        'expected_close_date' => 'date',
        'won_at' => 'datetime',
        'lost_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'lead_id');
    }

    public function pipeline(): BelongsTo
    {
        return $this->belongsTo(Pipeline::class, 'pipeline_id');
    }

    public function stage(): BelongsTo
    {
        return $this->belongsTo(PipelineStage::class, 'pipeline_stage_id');
    }

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_user_id');
    }

    /**
     * Mark the opportunity as Won.
     */
    public function markAsWon(?string $notes = null): void
    {
        $this->status = 'won';
        $this->won_at = Carbon::now();
        $this->probability = 100;
        if ($notes) {
            $this->notes = ($this->notes ? $this->notes . "\n" : '') . "[Ganada " . now()->toDateTimeString() . "]: " . $notes;
        }

        // If current pipeline has a stage flagged as is_won, move to it
        $wonStage = PipelineStage::where('pipeline_id', $this->pipeline_id)
            ->where('is_won', true)
            ->first();

        if ($wonStage) {
            $this->pipeline_stage_id = $wonStage->id;
        }

        $this->save();
    }

    /**
     * Mark the opportunity as Lost.
     */
    public function markAsLost(string $reason, ?string $notes = null): void
    {
        $this->status = 'lost';
        $this->lost_at = Carbon::now();
        $this->lost_reason = $reason;
        $this->probability = 0;
        if ($notes) {
            $this->notes = ($this->notes ? $this->notes . "\n" : '') . "[Perdida " . now()->toDateTimeString() . "]: " . $notes;
        }

        // If current pipeline has a stage flagged as is_lost, move to it
        $lostStage = PipelineStage::where('pipeline_id', $this->pipeline_id)
            ->where('is_lost', true)
            ->first();

        if ($lostStage) {
            $this->pipeline_stage_id = $lostStage->id;
        }

        $this->save();
    }

    /**
     * Move to a specific stage and update status/probability accordingly.
     */
    public function moveToStage(PipelineStage $stage): void
    {
        $this->pipeline_stage_id = $stage->id;
        $this->probability = $stage->probability;

        if ($stage->is_won) {
            $this->status = 'won';
            $this->won_at = Carbon::now();
        } elseif ($stage->is_lost) {
            $this->status = 'lost';
            $this->lost_at = Carbon::now();
        } else {
            $this->status = 'open';
        }

        $this->save();
    }
}

