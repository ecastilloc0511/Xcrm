<?php

namespace App\Services\Fel;

use App\Modules\Fiscal\Models\CompanyFelConfig;
use Exception;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class InfileClient
{
    protected CompanyFelConfig $config;

    public function __construct(CompanyFelConfig $config)
    {
        $this->config = $config;
    }

    /**
     * Paso 1: Solicitar la firma digital del XML a INFILE.
     *
     * @param string $unsignedXml XML en texto plano
     * @param string $codigoInterno Identificador único de la transacción
     * @param bool $isAnulacion Indica si es XML de anulación ('S') o emisión ('N')
     * @return array ['signed_xml_base64' => string, 'raw_response' => array]
     * @throws Exception
     */
    public function signXml(string $unsignedXml, string $codigoInterno, bool $isAnulacion = false): array
    {
        $signingUrl = $this->config->getSigningUrl();
        $payload = [
            'llave' => $this->config->infile_llave_firma,
            'archivo' => base64_encode($unsignedXml),
            'codigo' => $codigoInterno,
            'alias' => $this->config->infile_prefijo_ws,
            'es_anulacion' => $isAnulacion ? 'S' : 'N',
        ];

        try {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
                'Accept' => 'application/json',
            ])->timeout(30)->post($signingUrl, $payload);
        } catch (\Throwable $e) {
            Log::error('INFILE Sign Exception', ['error' => $e->getMessage(), 'url' => $signingUrl]);
            throw new Exception("Error de conexión al firmador de INFILE: {$e->getMessage()}", 503, $e);
        }

        $body = $response->json();

        if (!$response->successful() || !is_array($body) || empty($body['resultado']) || empty($body['archivo'])) {
            $errorDesc = $body['descripcion'] ?? $body['mensaje'] ?? 'Fallo en servicio de firma INFILE';
            Log::error('INFILE Sign Failed', ['response' => $body, 'status' => $response->status()]);
            $code = $response->status() >= 500 ? 503 : 422;
            throw new Exception("INFILE Firma Rechazada: {$errorDesc}", $code);
        }

        return [
            'signed_xml_base64' => $body['archivo'],
            'raw_response' => $body,
        ];
    }

    /**
     * Paso 2: Certificar el XML firmado ante la SAT a través de INFILE.
     *
     * @param string $signedXmlBase64
     * @param string $idempotencyKey Identificador único para evitar duplicidades
     * @param string|null $correoCopia Correo al que se enviará copia
     * @return array
     * @throws Exception
     */
    public function certifyDte(string $signedXmlBase64, string $idempotencyKey, ?string $correoCopia = null): array
    {
        $certifyUrl = $this->config->getCertifyingUrl();

        $headers = [
            'Content-Type' => 'application/json',
            'Accept' => 'application/json',
            'UsuarioFirma' => (string)$this->config->infile_prefijo_ws,
            'LlaveFirma' => (string)$this->config->infile_llave_firma,
            'UsuarioApi' => (string)$this->config->infile_prefijo_ws,
            'LlaveApi' => (string)$this->config->infile_llave_api,
            'identificador' => (string)$idempotencyKey,
        ];

        $payload = [
            'nit_emisor' => (string)$this->config->nit_emisor,
            'correo_copia' => $correoCopia ?: ($this->config->correo_emisor ?: ''),
            'xml_dte' => $signedXmlBase64,
        ];

        try {
            $response = Http::withHeaders($headers)
                ->timeout(45)
                ->post($certifyUrl, $payload);
        } catch (\Throwable $e) {
            Log::error('INFILE Certify Exception', ['error' => $e->getMessage(), 'idempotency' => $idempotencyKey]);
            throw new Exception("Error de conexión al certificar con INFILE: {$e->getMessage()}", 503, $e);
        }

        $body = $response->json();

        if (!$response->successful() || !is_array($body) || empty($body['resultado'])) {
            $errorDesc = $body['descripcion'] ?? $body['mensaje'] ?? 'Error desconocido del certificador INFILE';
            Log::error('INFILE Certify Failed', ['response' => $body, 'status' => $response->status()]);
            $code = $response->status() >= 500 ? 503 : 422;
            throw new Exception("INFILE Certificación Fallida: {$errorDesc}", $code);
        }

        return [
            'resultado' => true,
            'uuid' => $body['uuid'] ?? null,
            'serie' => $body['serie'] ?? null,
            'numero' => $body['numero'] ?? null,
            'fecha' => $body['fecha'] ?? now()->toIso8601String(),
            'xml_certificado' => $body['xml_certificado'] ?? null,
            'descripcion' => $body['descripcion'] ?? 'Certificado con éxito',
            'raw_response' => $body,
        ];
    }

    /**
     * Paso 2 (Anulación): Certificar el XML de anulación firmado ante la SAT.
     */
    public function certifyAnnulment(string $signedAnnulmentXmlBase64, string $idempotencyKey): array
    {
        return $this->certifyDte($signedAnnulmentXmlBase64, "ANNUL-{$idempotencyKey}");
    }

    /**
     * Prueba de conectividad con INFILE.
     */
    public function testConnection(): array
    {
        // Prueba de firma de XML básico de prueba
        $testXml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?><ping>test</ping>";
        try {
            $signResult = $this->signXml($testXml, 'TEST-' . time(), false);
            return [
                'success' => true,
                'message' => 'Conexión con firmador y certificador INFILE exitosa.',
                'details' => $signResult['raw_response'],
            ];
        } catch (\Throwable $e) {
            return [
                'success' => false,
                'message' => $e->getMessage(),
            ];
        }
    }
}
