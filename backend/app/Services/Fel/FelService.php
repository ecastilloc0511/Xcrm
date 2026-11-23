<?php

namespace App\Services\Fel;

use App\Core\Models\Tenant;
use App\Jobs\CertifyFelDocumentJob;
use App\Modules\Fiscal\Models\CompanyFelConfig;
use App\Modules\Fiscal\Models\FelDocument;
use App\Modules\Fiscal\Models\Invoice;
use Exception;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;

class FelService
{
    protected DteXmlBuilder $xmlBuilder;

    public function __construct(DteXmlBuilder $xmlBuilder)
    {
        $this->xmlBuilder = $xmlBuilder;
    }

    /**
     * Obtiene la configuración FEL activa para el Tenant.
     */
    public function getConfig(Tenant $tenant): ?CompanyFelConfig
    {
        return CompanyFelConfig::where('tenant_id', $tenant->id)->first();
    }

    /**
     * Guarda o actualiza la configuración FEL de una empresa.
     */
    public function saveConfig(Tenant $tenant, array $data): CompanyFelConfig
    {
        return DB::transaction(function () use ($tenant, $data) {
            $config = CompanyFelConfig::firstOrNew(['tenant_id' => $tenant->id]);

            $fields = [
                'environment',
                'infile_signing_url',
                'infile_certifying_url',
                'infile_prefijo_ws',
                'nit_emisor',
                'nombre_emisor',
                'nombre_comercial',
                'afiliacion_iva',
                'codigo_establecimiento',
                'correo_emisor',
                'direccion',
                'codigo_postal',
                'municipio',
                'departamento',
                'pais',
                'frases_config',
                'is_active',
            ];

            foreach ($fields as $field) {
                if (array_key_exists($field, $data)) {
                    $config->{$field} = $data[$field];
                }
            }

            // Solo actualizar llaves si vienen explícitamente y no están vacías
            if (!empty($data['infile_llave_firma'])) {
                $config->infile_llave_firma = $data['infile_llave_firma'];
            }
            if (!empty($data['infile_llave_api'])) {
                $config->infile_llave_api = $data['infile_llave_api'];
            }

            $config->save();

            return $config->fresh();
        });
    }

    /**
     * Prueba de conectividad con INFILE usando las credenciales del tenant.
     */
    public function testConnection(Tenant $tenant): array
    {
        $config = $this->getConfig($tenant);
        if (!$config) {
            return [
                'success' => false,
                'message' => 'No hay configuración FEL registrada para este Tenant.',
            ];
        }

        $client = new InfileClient($config);
        return $client->testConnection();
    }

    /**
     * Emite un Documento Tributario Electrónico (DTE).
     *
     * @param Tenant $tenant
     * @param array $data Datos de emisión, cliente, ítems y complementos
     * @param Invoice|null $invoice Factura interna vinculada opcional
     * @param bool $async Si es true, despacha al worker en cola
     * @return FelDocument
     */
    public function issueDocument(
        Tenant $tenant,
        array $data,
        ?Invoice $invoice = null,
        bool $async = false
    ): FelDocument {
        $config = $this->getConfig($tenant);
        if (!$config || !$config->is_active) {
            throw new InvalidArgumentException('El emisor no tiene configurado o activo el módulo FEL INFILE.');
        }

        $doc = DB::transaction(function () use ($tenant, $config, $data, $invoice, $async) {
            $tipoDte = strtoupper($data['tipo_dte'] ?? ($invoice?->dte_type ?? 'FACT'));
            $items = $data['items'] ?? [];
            if (empty($items) && $invoice) {
                foreach ($invoice->items as $invItem) {
                    $items[] = [
                        'bien_o_servicio' => $invItem->item_type === 'servicio' ? 'S' : 'B',
                        'cantidad' => (float)$invItem->quantity,
                        'unidad_medida' => 'UND',
                        'descripcion' => $invItem->description,
                        'precio_unitario' => (float)$invItem->unit_price,
                        'descuento' => (float)$invItem->discount_amount,
                        'monto_impuesto' => (float)$invItem->tax_amount,
                        'total' => (float)$invItem->line_total,
                    ];
                }
            }

            if (empty($items)) {
                throw new InvalidArgumentException('El documento FEL debe contener al menos un ítem.');
            }

            // Calcular totales
            $subtotal = 0.0;
            $discountTotal = 0.0;
            $taxTotal = 0.0;
            $granTotal = 0.0;
            $isPpeq = $config->isPequenoContribuyente() || $tipoDte === 'FPEQ';

            foreach ($items as $item) {
                $qty = (float)($item['cantidad'] ?? $item['quantity'] ?? 1);
                $price = (float)($item['precio_unitario'] ?? $item['unit_price'] ?? 0);
                $disc = (float)($item['descuento'] ?? $item['discount_amount'] ?? 0);

                $lineBruto = round($qty * $price, 2);
                $lineTotal = round($lineBruto - $disc, 2);

                $subtotal += $lineBruto;
                $discountTotal += $disc;
                $granTotal += $lineTotal;

                if (!$isPpeq) {
                    $montoGravable = round($lineTotal / 1.12, 2);
                    $montoIva = round($lineTotal - $montoGravable, 2);
                    $taxTotal += $montoIva;
                }
            }

            $complementoData = $data['complemento_data'] ?? null;
            $internalCode = $data['internal_code'] ?? ($invoice?->internal_code ?: 'FEL-' . date('Ymd') . '-' . sprintf('%04d', random_int(1, 9999)));

            $doc = new FelDocument([
                'tenant_id' => $tenant->id,
                'invoice_id' => $invoice?->id,
                'user_id' => auth()->id() ?? $invoice?->user_id,
                'tipo_dte' => $tipoDte,
                'estado' => $async ? 'pending' : 'draft',
                'internal_code' => $internalCode,
                'fecha_emision' => now(),
                'receiver_tax_id' => $data['receiver_tax_id'] ?? ($invoice?->receiver_tax_id ?: 'CF'),
                'receiver_name' => $data['receiver_name'] ?? ($invoice?->receiver_name ?: 'Consumidor Final'),
                'receiver_email' => $data['receiver_email'] ?? $invoice?->receiver_email,
                'receiver_address' => $data['receiver_address'] ?? ($invoice?->receiver_address ?: 'Ciudad de Guatemala'),
                'currency' => $data['currency'] ?? ($invoice?->currency ?: 'GTQ'),
                'subtotal' => $subtotal,
                'discount_total' => $discountTotal,
                'tax_total' => $taxTotal,
                'total' => $granTotal,
                'items_data' => $items,
                'complemento_data' => $complementoData,
            ]);

            // Construir XML preliminar sin firmar
            $unsignedXml = $this->xmlBuilder->buildDocumentXml($config, $doc, $items, $complementoData);
            $doc->xml_unsigned = $unsignedXml;
            $doc->save();

            return $doc;
        });

        if ($async) {
            CertifyFelDocumentJob::dispatch($doc->id);
            return $doc;
        }

        return $this->certifyDocument($doc);
    }

    /**
     * Procesa la firma y certificación directa ante INFILE y SAT.
     */
    public function certifyDocument(FelDocument $doc): FelDocument
    {
        if ($doc->isCertified()) {
            return $doc;
        }

        $config = $this->getConfig($doc->tenant);
        if (!$config) {
            throw new Exception("No existe configuración FEL para la empresa emisora.", 422);
        }

        $client = new InfileClient($config);

        try {
            // 1. Paso de Firma INFILE
            $idempotency = $doc->id;
            $signResult = $client->signXml($doc->xml_unsigned, $idempotency, false);
            $signedXmlBase64 = $signResult['signed_xml_base64'];
            $signedXmlDecoded = base64_decode($signedXmlBase64) ?: $signedXmlBase64;

            // 2. Paso de Certificación SAT
            $certifyResult = $client->certifyDte($signedXmlBase64, $idempotency, $doc->receiver_email);

            $certifiedXmlBase64 = $certifyResult['xml_certificado'] ?? null;
            $certifiedXmlDecoded = $certifiedXmlBase64 ? (base64_decode($certifiedXmlBase64) ?: $certifiedXmlBase64) : null;

            // Guardar XML en Storage si está disponible
            $xmlPath = null;
            if ($certifiedXmlDecoded) {
                $xmlPath = "fel/{$doc->tenant_id}/{$certifyResult['uuid']}.xml";
                try {
                    Storage::disk('local')->put($xmlPath, $certifiedXmlDecoded);
                } catch (\Throwable $stEx) {
                    Log::warning('No se pudo escribir XML en storage local', ['error' => $stEx->getMessage()]);
                }
            }

            $doc->update([
                'estado' => 'certified',
                'uuid_autorizacion' => $certifyResult['uuid'],
                'serie' => $certifyResult['serie'],
                'numero_dte' => $certifyResult['numero'],
                'fecha_certificacion' => $certifyResult['fecha'] ?? now(),
                'xml_signed' => $signedXmlDecoded,
                'xml_certified' => $certifiedXmlDecoded ?: $signedXmlDecoded,
                'xml_path' => $xmlPath,
                'raw_certifier_response' => $certifyResult['raw_response'],
                'error_log' => null,
            ]);

            // Sincronizar factura interna vinculada si existe
            if ($doc->invoice_id && $doc->invoice) {
                $doc->invoice->update([
                    'status' => 'certified',
                    'dte_uuid' => $certifyResult['uuid'],
                    'dte_series' => $certifyResult['serie'],
                    'dte_number' => $certifyResult['numero'],
                    'certified_at' => now(),
                    'xml_signed' => $certifiedXmlDecoded ?: $signedXmlDecoded,
                    'certifier_response' => json_encode($certifyResult['raw_response']),
                ]);
            }

            return $doc->fresh();
        } catch (\Throwable $e) {
            $isNetworkError = ($e->getCode() === 503 || str_contains($e->getMessage(), 'conexión'));

            $errorData = [
                'timestamp' => now()->toIso8601String(),
                'message' => $e->getMessage(),
                'code' => $e->getCode(),
            ];

            if ($isNetworkError) {
                // Generar acceso de contingencia si falla la red con el certificador
                $this->generateContingency($doc, $errorData);
            } else {
                $doc->update([
                    'estado' => 'error',
                    'error_log' => $errorData,
                ]);
            }

            throw $e;
        }
    }

    /**
     * Anula un DTE certificado ante la SAT registrando el motivo legal.
     */
    public function cancelDocument(FelDocument $doc, string $motivoAnulacion): FelDocument
    {
        if (!$doc->isCertified()) {
            throw new InvalidArgumentException("Solo se pueden anular documentos en estado certificado.");
        }

        if ($doc->isCancelled()) {
            throw new InvalidArgumentException("El documento ya se encuentra anulado.");
        }

        $config = $this->getConfig($doc->tenant);
        if (!$config) {
            throw new Exception("No existe configuración FEL para la empresa emisora.", 422);
        }

        $annulmentXml = $this->xmlBuilder->buildAnnulmentXml($config, $doc, $motivoAnulacion);
        $client = new InfileClient($config);

        // 1. Firma XML de anulación
        $annulCode = 'ANNUL-' . $doc->id;
        $signResult = $client->signXml($annulmentXml, $annulCode, true);
        $signedXmlBase64 = $signResult['signed_xml_base64'];

        // 2. Certificación de anulación ante SAT
        $certifyResult = $client->certifyAnnulment($signedXmlBase64, $doc->id);

        $doc->update([
            'estado' => 'cancelled',
            'fecha_anulacion' => now(),
            'motivo_anulacion' => $motivoAnulacion,
            'raw_certifier_response' => array_merge(
                $doc->raw_certifier_response ?? [],
                ['anulacion' => $certifyResult['raw_response'] ?? []]
            ),
        ]);

        if ($doc->invoice_id && $doc->invoice) {
            $doc->invoice->update([
                'status' => 'annulled',
                'annulled_at' => now(),
                'annulment_reason' => $motivoAnulacion,
            ]);
        }

        return $doc->fresh();
    }

    /**
     * Pone el documento en estado de contingencia y genera el número de acceso interno de 9 dígitos.
     */
    public function generateContingency(FelDocument $doc, ?array $errorData = null): FelDocument
    {
        $contingencyNumber = (string)random_int(100000000, 999999999);

        $doc->update([
            'estado' => 'contingency',
            'numero_acceso_contingencia' => $contingencyNumber,
            'error_log' => $errorData ?: [
                'message' => 'Activación de contingencia por indisponibilidad de comunicación con certificador INFILE.',
                'timestamp' => now()->toIso8601String(),
            ],
        ]);

        return $doc->fresh();
    }

    /**
     * Reintenta certificar un documento en error o contingencia.
     */
    public function retryCertification(FelDocument $doc): FelDocument
    {
        if ($doc->isCertified()) {
            return $doc;
        }

        return $this->certifyDocument($doc);
    }
}
