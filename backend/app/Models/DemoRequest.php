<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DemoRequest extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'demo_requests';

    protected $fillable = [
        'name',
        'company_name',
        'email',
        'phone',
        'employees_range',
        'notes',
        'status',
        'ip_address',
        'user_agent',
    ];
}
