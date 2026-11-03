<?php

namespace App\Modules\Crm\Models;

use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class Lead extends Model
{
    use HasFactory, HasUuids, SoftDeletes, BelongsToTenant;

    protected $table = 'leads';

    protected $fillable = [
        'tenant_id',
        'code',
        'title',
        'first_name',
        'last_name',
        'company_name',
        'email',
        'phone',
        'source',
        'status',
        'rating',
        'estimated_value',
        'notes',
        'assigned_user_id',
        'converted_at',
        'converted_customer_id',
    ];

    protected $casts = [
        'estimated_value' => 'decimal:4',
        'converted_at' => 'datetime',
    ];

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_user_id');
    }

    public function convertedCustomer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'converted_customer_id');
    }

    public function getFullNameAttribute(): string
    {
        return trim("{$this->first_name} {$this->last_name}");
    }

    /**
     * Convert this lead into a Customer atomically.
     */
    public function convert(array $customerData = []): Customer
    {
        if ($this->status === 'converted' || $this->converted_customer_id !== null) {
            throw new InvalidArgumentException("El prospecto '{$this->code}' ya ha sido convertido previamente.");
        }

        return DB::transaction(function () use ($customerData) {
            $customerName = $customerData['name'] 
                ?? (!empty($this->company_name) ? $this->company_name : $this->full_name);

            $customerCode = $customerData['code'] ?? 'CLI-' . strtoupper(substr(uniqid(), -6));

            $customer = Customer::create([
                'tenant_id' => $this->tenant_id,
                'code' => $customerCode,
                'name' => $customerName,
                'commercial_name' => $this->company_name ?: null,
                'tax_id' => $customerData['tax_id'] ?? null,
                'email' => $this->email,
                'phone' => $this->phone,
                'type' => !empty($this->company_name) ? 'company' : 'individual',
                'status' => 'active',
                'notes' => $this->notes,
                'assigned_user_id' => $this->assigned_user_id,
            ]);

            // Create contact for individual if company was specified
            if (!empty($this->company_name) && !empty($this->first_name)) {
                $customer->contacts()->create([
                    'tenant_id' => $this->tenant_id,
                    'first_name' => $this->first_name,
                    'last_name' => $this->last_name,
                    'email' => $this->email,
                    'phone' => $this->phone,
                    'is_primary' => true,
                ]);
            }

            // Update lead state
            $this->update([
                'status' => 'converted',
                'converted_at' => now(),
                'converted_customer_id' => $customer->id,
            ]);

            return $customer;
        });
    }
}

