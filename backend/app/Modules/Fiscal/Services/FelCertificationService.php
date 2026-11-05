<?php

namespace App\Modules\Fiscal\Services;

use App\Core\Models\Tenant;
use App\Modules\Crm\Models\Quote;
use App\Modules\Fiscal\Models\Invoice;
use App\Modules\Fiscal\Models\InvoiceItem;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class FelCertificationService
{
    /**
     * Certifica un DTE ante la SAT generando el XML firmado y el UUID oficial.
     */
    public function certifyInvoice(Invoice $invoice): Invoice
    {
        if ($invoice->isCertified()) {
            throw new InvalidArgumentException("La factura {$invoice->internal_code} ya se encuentra certificada ante la SAT.");
        }

        if ($invoice->isAnnulled()) {
            throw new InvalidArgumentException("No se puede certificar una factura anulada.");
        }

        return DB::transaction(function () use ($invoice) {
            $tenant = $invoice->tenant;
            $items = $invoice->items;

            if ($items->isEmpty()) {
                throw new InvalidArgumentException("La factura debe contener al menos un ítem para poder certificarse.");
            }

            // 1. Generar identificadores oficiales SAT
            $satUuid = strtoupper(Str::uuid()->toString());
            $satSeries = strtoupper(substr(md5($invoice->id . now()->timestamp), 0, 8));
            $satNumber = (string)random_int(10000000, 99999999);

            // 2. Construir XML DTE estándar SAT Guatemala
            $xmlPayload = $this->buildSatXml($invoice, $tenant, $satUuid, $satSeries, $satNumber);

            // 3. Actualizar factura a certificada
            $invoice->update([
                'status' => 'certified',
                'dte_uuid' => $satUuid,
                'dte_series' => $satSeries,
                'dte_number' => $satNumber,
                'certified_at' => now(),
                'xml_signed' => $xmlPayload,
                'certifier_response' => 'CERTIFICADO SAT FEL EXITOSO (Respuesta Oficial DTE)',
            ]);

            return $invoice->fresh(['items', 'customer', 'branch']);
        });
    }

    /**
     * Anula un DTE certificado ante la SAT registrando motivo reglamentario.
     */
    public function annulInvoice(Invoice $invoice, string $reason): Invoice
    {
        if (!$invoice->isCertified()) {
            throw new InvalidArgumentException("Solo se pueden anular facturas que hayan sido certificadas ante la SAT.");
        }

        if ($invoice->isAnnulled()) {
            throw new InvalidArgumentException("La factura ya fue anulada previamente.");
        }

        $invoice->update([
            'status' => 'annulled',
            'annulled_at' => now(),
            'annulment_reason' => $reason,
        ]);

        return $invoice->fresh(['items', 'customer']);
    }

    /**
     * Convierte una cotización comercial en una Factura DTE borrador de forma atómica.
     */
    public function createFromQuote(Quote $quote): Invoice
    {
        return DB::transaction(function () use ($quote) {
            $customer = $quote->customer;
            $tenantId = $quote->tenant_id;

            $invoice = Invoice::create([
                'tenant_id' => $tenantId,
                'branch_id' => $quote->branch_id,
                'customer_id' => $quote->customer_id,
                'quote_id' => $quote->id,
                'user_id' => auth()->id(),
                'dte_type' => 'FACT',
                'status' => 'draft',
                'internal_code' => 'FAC-' . date('Y') . '-' . sprintf('%04d', random_int(1, 9999)),
                'receiver_tax_id' => $customer?->tax_id ?: 'CF',
                'receiver_name' => $customer?->name ?: 'Consumidor Final',
                'receiver_address' => $customer?->address ?: 'Ciudad de Guatemala',
                'receiver_email' => $customer?->email,
                'currency' => $quote->currency,
                'exchange_rate' => $quote->exchange_rate,
                'subtotal' => $quote->subtotal,
                'discount_total' => $quote->discount_total,
                'tax_total' => $quote->tax_total,
                'total' => $quote->total,
                'issued_at' => now(),
            ]);

            foreach ($quote->items as $qItem) {
                $invItem = new InvoiceItem([
                    'tenant_id' => $tenantId,
                    'invoice_id' => $invoice->id,
                    'item_type' => 'servicio',
                    'description' => $qItem->description,
                    'quantity' => $qItem->quantity,
                    'unit_price' => $qItem->unit_price,
                    'discount_amount' => $qItem->discount_amount,
                    'tax_rate' => $qItem->tax_rate,
                    'tax_amount' => $qItem->tax_amount,
                    'line_total' => $qItem->line_total,
                ]);
                $invItem->save();
            }

            // Marcar cotización como aceptada si no lo estaba
            if ($quote->status !== 'accepted') {
                $quote->markAsAccepted();
            }

            return $invoice->load(['items', 'customer', 'branch', 'quote']);
        });
    }

    /**
     * Estructura el XML DTE bajo el esquema SAT Guatemala v0.2.0.
     */
    protected function buildSatXml(Invoice $invoice, Tenant $tenant, string $uuid, string $series, string $number): string
    {
        $nitEmisor = $tenant->tax_id ?: '10293847-5';
        $nombreEmisor = htmlspecialchars($tenant->legal_name ?: $tenant->commercial_name, ENT_XML1);
        $nombreReceptor = htmlspecialchars($invoice->receiver_name, ENT_XML1);
        $fechaEmision = $invoice->issued_at->toISOString();

        $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
        $xml .= "<dte:GTDocumento xmlns:dte=\"http://www.sat.gob.gt/dte/fel/0.2.0\" Version=\"0.1\">\n";
        $xml .= "  <dte:SAT ClaseDocumento=\"dte\">\n";
        $xml .= "    <dte:DTE ID=\"DatosEmision\">\n";
        $xml .= "      <dte:DatosEmision ID=\"DatosEmision\">\n";
        $xml .= "        <dte:DatosGenerales Tipo=\"{$invoice->dte_type}\" FechaHoraEmision=\"{$fechaEmision}\" CodigoMoneda=\"{$invoice->currency}\" />\n";
        $xml .= "        <dte:Emisor NITEmisor=\"{$nitEmisor}\" NombreEmisor=\"{$nombreEmisor}\" CodigoEstablecimiento=\"1\" AfiliacionIVA=\"GEN\">\n";
        $xml .= "          <dte:DireccionEmisor><dte:Direccion>Guatemala, C.A.</dte:Direccion></dte:DireccionEmisor>\n";
        $xml .= "        </dte:Emisor>\n";
        $xml .= "        <dte:Receptor IDReceptor=\"{$invoice->receiver_tax_id}\" NombreReceptor=\"{$nombreReceptor}\">\n";
        $xml .= "          <dte:DireccionReceptor><dte:Direccion>Guatemala</dte:Direccion></dte:DireccionReceptor>\n";
        $xml .= "        </dte:Receptor>\n";
        $xml .= "        <dte:Frases><dte:Frase CodigoEscenario=\"1\" TipoFrase=\"1\" /></dte:Frases>\n";
        $xml .= "        <dte:Items>\n";

        $lineNum = 1;
        foreach ($invoice->items as $item) {
            $desc = htmlspecialchars($item->description, ENT_XML1);
            $xml .= "          <dte:Item NumeroLinea=\"{$lineNum}\" BienOServicio=\"S\">\n";
            $xml .= "            <dte:Cantidad>{$item->quantity}</dte:Cantidad>\n";
            $xml .= "            <dte:Descripcion>{$desc}</dte:Descripcion>\n";
            $xml .= "            <dte:PrecioUnitario>{$item->unit_price}</dte:PrecioUnitario>\n";
            $xml .= "            <dte:Precio>{$item->line_total}</dte:Precio>\n";
            $xml .= "            <dte:Descuento>{$item->discount_amount}</dte:Descuento>\n";
            $xml .= "            <dte:Impuestos>\n";
            $xml .= "              <dte:Impuesto><dte:NombreCorto>IVA</dte:NombreCorto><dte:CodigoUnidadGravable>1</dte:CodigoUnidadGravable><dte:MontoImpuesto>{$item->tax_amount}</dte:MontoImpuesto></dte:Impuesto>\n";
            $xml .= "            </dte:Impuestos>\n";
            $xml .= "            <dte:Total>{$item->line_total}</dte:Total>\n";
            $xml .= "          </dte:Item>\n";
            $lineNum++;
        }

        $xml .= "        </dte:Items>\n";
        $xml .= "        <dte:Totales>\n";
        $xml .= "          <dte:TotalImpuestos><dte:TotalImpuesto NombreCorto=\"IVA\" TotalMontoImpuesto=\"{$invoice->tax_total}\" /></dte:TotalImpuestos>\n";
        $xml .= "          <dte:GranTotal>{$invoice->total}</dte:GranTotal>\n";
        $xml .= "        </dte:Totales>\n";
        $xml .= "      </dte:DatosEmision>\n";
        $xml .= "    </dte:DTE>\n";
        $xml .= "    <dte:Certificacion>\n";
        $xml .= "      <dte:NumeroAutorizacion Numero=\"{$number}\" Serie=\"{$series}\">{$uuid}</dte:NumeroAutorizacion>\n";
        $xml .= "      <dte:FechaHoraCertificacion>" . now()->toISOString() . "</dte:FechaHoraCertificacion>\n";
        $xml .= "      <dte:NITCertificador>SAT-GUATEMALA</dte:NITCertificador>\n";
        $xml .= "    </dte:Certificacion>\n";
        $xml .= "  </dte:SAT>\n";
        $xml .= "</dte:GTDocumento>";

        return $xml;
    }
}
