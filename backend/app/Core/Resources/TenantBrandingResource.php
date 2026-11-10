<?php

namespace App\Core\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TenantBrandingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'logo_url' => $this->logo_url,
            'logo_dark_url' => $this->logo_dark_url,
            'favicon_url' => $this->favicon_url,
            'primary_color' => $this->primary_color,
            'secondary_color' => $this->secondary_color,
            'accent_color' => $this->accent_color,
            'sidebar_color' => $this->sidebar_color,
            'theme_mode' => $this->theme_mode,
            'font_family' => $this->font_family,
            'invoice_footer_text' => $this->invoice_footer_text,
            'quote_disclaimer' => $this->quote_disclaimer,
            'custom_css' => $this->custom_css,
            'is_active' => $this->is_active,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}

