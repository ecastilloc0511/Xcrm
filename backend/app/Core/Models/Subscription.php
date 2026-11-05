<?php

namespace App\Core\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Subscription extends Model
{
    use HasFactory, HasUuids, BelongsToTenant;

    protected $table = 'subscriptions';

    protected $fillable = [
        'tenant_id',
        'plan_id',
        'billing_cycle',
        'status',
        'amount',
        'currency',
        'starts_at',
        'renews_at',
        'ends_at',
        'trial_ends_at',
        'custom_quotas',
    ];

    protected $casts = [
        'amount' => 'decimal:4',
        'starts_at' => 'datetime',
        'renews_at' => 'datetime',
        'ends_at' => 'datetime',
        'trial_ends_at' => 'datetime',
        'custom_quotas' => 'array',
    ];

    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class, 'plan_id', 'id');
    }

    public function events(): HasMany
    {
        return $this->hasMany(SubscriptionEvent::class);
    }

    public function getEffectiveQuota(string $key, int $default): int
    {
        if (!empty($this->custom_quotas) && array_key_exists($key, $this->custom_quotas)) {
            return (int)$this->custom_quotas[$key];
        }

        return $this->plan ? (int)$this->plan->{$key} : $default;
    }

    public function isActive(): bool
    {
        return in_array($this->status, ['active', 'trialing'], true);
    }

    public function isTrialing(): bool
    {
        return $this->status === 'trialing';
    }
}

