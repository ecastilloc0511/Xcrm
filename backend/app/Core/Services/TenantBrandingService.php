<?php

namespace App\Core\Services;

use App\Core\Models\Tenant;
use App\Core\Models\TenantBranding;
use App\Core\Models\TenantBrandingAsset;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;

class TenantBrandingService
{
    public function getBranding(string $tenantId): TenantBranding
    {
        return TenantBranding::firstOrCreate(
            ['tenant_id' => $tenantId],
            [
                'primary_color' => '#2B7BFF',
                'secondary_color' => '#0A1024',
                'accent_color' => '#10B981',
                'sidebar_color' => '#0A1024',
                'theme_mode' => 'light',
                'font_family' => 'Inter, sans-serif',
                'is_active' => true,
            ]
        );
    }

    public function updateBranding(string $tenantId, array $data): TenantBranding
    {
        $branding = $this->getBranding($tenantId);

        $allowedFields = [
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

        $updateData = [];
        foreach ($allowedFields as $field) {
            if (array_key_exists($field, $data)) {
                $value = $data[$field];

                if (str_ends_with($field, '_color') && $value !== null) {
                    $this->validateHexColor($value, $field);
                }

                if ($field === 'theme_mode' && !in_array($value, ['light', 'dark', 'system'], true)) {
                    throw new InvalidArgumentException("Modo de tema inválido: {$value}. Debe ser light, dark o system.");
                }

                if ($field === 'custom_css' && $value !== null) {
                    $value = $this->sanitizeCustomCss($value);
                }

                $updateData[$field] = $value;
            }
        }

        $branding->update($updateData);

        return $branding->fresh();
    }

    public function uploadAsset(string $tenantId, UploadedFile $file, string $assetType, ?int $userId = null): TenantBrandingAsset
    {
        $allowedTypes = ['logo', 'logo_dark', 'favicon', 'invoice_stamp', 'watermark'];
        if (!in_array($assetType, $allowedTypes, true)) {
            throw new InvalidArgumentException("Tipo de activo de marca no permitido: {$assetType}");
        }

        $mimeType = $file->getMimeType();
        $allowedMimes = [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/svg+xml',
            'image/x-icon',
            'image/vnd.microsoft.icon',
        ];

        if (!in_array($mimeType, $allowedMimes, true)) {
            throw new InvalidArgumentException("Formato de archivo no admitido ({$mimeType}). Solo imágenes PNG, JPG, WebP, SVG o ICO.");
        }

        // Sanitización estricta de SVG
        if ($mimeType === 'image/svg+xml' || strtolower($file->getClientOriginalExtension()) === 'svg') {
            $content = file_get_contents($file->getRealPath());
            $this->validateSvgSecurity($content);
        }

        $ext = $file->getClientOriginalExtension() ?: 'png';
        $safeFileName = sprintf('%s_%s_%s.%s', $assetType, now()->format('Ymd_His'), Str::random(8), $ext);
        $directory = "tenants/{$tenantId}/branding";

        $storedPath = Storage::disk('public')->putFileAs($directory, $file, $safeFileName);
        $publicUrl = '/storage/' . $storedPath;

        $asset = TenantBrandingAsset::create([
            'tenant_id' => $tenantId,
            'asset_type' => $assetType,
            'file_path' => $publicUrl,
            'file_name' => $file->getClientOriginalName(),
            'mime_type' => $mimeType,
            'file_size' => $file->getSize(),
            'uploaded_by' => $userId,
        ]);

        // Sincronizar columna directa en TenantBranding
        $branding = $this->getBranding($tenantId);
        if ($assetType === 'logo') {
            $branding->update(['logo_url' => $publicUrl]);
        } elseif ($assetType === 'logo_dark') {
            $branding->update(['logo_dark_url' => $publicUrl]);
        } elseif ($assetType === 'favicon') {
            $branding->update(['favicon_url' => $publicUrl]);
        }

        return $asset;
    }

    public function resetToDefault(string $tenantId): TenantBranding
    {
        $branding = $this->getBranding($tenantId);
        $branding->update([
            'primary_color' => '#2B7BFF',
            'secondary_color' => '#0A1024',
            'accent_color' => '#10B981',
            'sidebar_color' => '#0A1024',
            'theme_mode' => 'light',
            'font_family' => 'Inter, sans-serif',
            'custom_css' => null,
            'is_active' => true,
        ]);

        return $branding->fresh();
    }

    public function getPublicBranding(string $identifier): array
    {
        $tenant = Tenant::where('id', $identifier)
            ->orWhere('slug', $identifier)
            ->firstOrFail();

        $branding = $this->getBranding($tenant->id);

        return [
            'tenant_id' => $tenant->id,
            'commercial_name' => $tenant->commercial_name,
            'legal_name' => $tenant->legal_name,
            'slug' => $tenant->slug,
            'logo_url' => $branding->logo_url,
            'logo_dark_url' => $branding->logo_dark_url,
            'favicon_url' => $branding->favicon_url,
            'primary_color' => $branding->primary_color,
            'secondary_color' => $branding->secondary_color,
            'accent_color' => $branding->accent_color,
            'sidebar_color' => $branding->sidebar_color,
            'theme_mode' => $branding->theme_mode,
            'font_family' => $branding->font_family,
            'invoice_footer_text' => $branding->invoice_footer_text,
            'quote_disclaimer' => $branding->quote_disclaimer,
        ];
    }

    private function validateHexColor(string $color, string $fieldName): void
    {
        if (!preg_match('/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/', $color)) {
            throw new InvalidArgumentException("El valor de color para {$fieldName} debe ser un formato hexadecimal válido (ej. #2B7BFF).");
        }
    }

    private function validateSvgSecurity(string $svgContent): void
    {
        $dangerousPatterns = [
            '/<script\b[^>]*>/i',
            '/javascript:/i',
            '/data:text\/html/i',
            '/\bon\w+\s*=/i', // onload, onerror, onclick, etc.
            '/<iframe\b[^>]*>/i',
            '/<embed\b[^>]*>/i',
            '/<object\b[^>]*>/i',
        ];

        foreach ($dangerousPatterns as $pattern) {
            if (preg_match($pattern, $svgContent)) {
                throw new InvalidArgumentException("El archivo SVG contiene elementos o scripts no seguros y fue rechazado por seguridad.");
            }
        }
    }

    private function sanitizeCustomCss(string $css): string
    {
        // Quitar llamadas a javascript:, behaviors o expressions
        $dangerousCss = [
            '/expression\s*\(.*\)/i',
            '/javascript:/i',
            '/<script\b[^>]*>/i',
            '/<\/script>/i',
        ];

        return preg_replace($dangerousCss, '', $css);
    }
}

