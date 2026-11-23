<?php

namespace App\Modules\Crm\Models;

use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Customer extends Model
{
    use HasFactory, HasUuids, SoftDeletes, BelongsToTenant;

    protected $table = 'customers';

    protected $fillable = [
        'tenant_id',
        'code',
        'name',
        'commercial_name',
        'tax_id',
        'email',
        'phone',
        'address',
        'department',
        'municipality',
        'type',
        'status',
        'credit_limit',
        'tags',
        'notes',
        'assigned_user_id',
    ];

    protected $casts = [
        'credit_limit' => 'decimal:4',
        'tags' => 'array',
    ];

    public function contacts(): HasMany
    {
        return $this->hasMany(Contact::class, 'customer_id');
    }

    public function primaryContact(): HasOne
    {
        return $this->hasOne(Contact::class, 'customer_id')->where('is_primary', true);
    }

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_user_id');
    }

    public function opportunities(): HasMany
    {
        return $this->hasMany(Opportunity::class, 'customer_id');
    }

    public function quotes(): HasMany
    {
        return $this->hasMany(Quote::class, 'customer_id');
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(\App\Modules\Fiscal\Models\Invoice::class, 'customer_id');
    }

    public function activities(): HasMany
    {
        return $this->hasMany(Activity::class, 'customer_id');
    }
}

