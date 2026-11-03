<?php

namespace App\Modules\Crm\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PipelineStage extends Model
{
    use HasFactory, HasUuids, BelongsToTenant;

    protected $table = 'pipeline_stages';

    protected $fillable = [
        'tenant_id',
        'pipeline_id',
        'name',
        'order',
        'probability',
        'color',
        'is_won',
        'is_lost',
    ];

    protected $casts = [
        'order' => 'integer',
        'probability' => 'integer',
        'is_won' => 'boolean',
        'is_lost' => 'boolean',
    ];

    public function pipeline(): BelongsTo
    {
        return $this->belongsTo(Pipeline::class, 'pipeline_id');
    }
}

