<?php

namespace App\Modules\Ai\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AiTenantQuota extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'ai_tenant_quotas';

    protected $fillable = [
        'tenant_id',
        'monthly_token_limit',
        'tokens_used_this_month',
        'reset_date',
    ];

    protected $casts = [
        'monthly_token_limit' => 'integer',
        'tokens_used_this_month' => 'integer',
        'reset_date' => 'date',
    ];
}

