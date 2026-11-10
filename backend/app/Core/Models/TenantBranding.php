<?php

namespace App\Core\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TenantBranding extends Model
{
    use HasFactory;

    protected $table = 'tenant_branding';

    protected $fillable = [
        'tenant_id',
        'logo_url',
        'logo_dark_url',
        'favicon_url',
        'primary_color',
        'secondary_color',
        'accent_color',
        'sidebar_color',
        'theme_mode',
        'font_family',
        'invoice_footer_text',
        'quote_disclaimer',
        'custom_css',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }
}

