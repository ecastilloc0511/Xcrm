<?php

namespace App\Services\Fel;

use App\Modules\Fiscal\Models\CompanyFelConfig;
use App\Modules\Fiscal\Models\FelDocument;
use Carbon\Carbon;

class DteXmlBuilder
{
    /**
     * Construye el XML estándar SAT dte:GTDocumento v0.1.
     *
     * @param CompanyFelConfig $config
     * @param FelDocument $doc
     * @param array $items
     * @param array|null $complementoData
     * @return string
     */
    public function buildDocumentXml(
        CompanyFelConfig $config,
        FelDocument $doc,
        array $items,
        ?array $complementoData = null
    ): string {
        $tipoDte = strtoupper($doc->tipo_dte ?? 'FACT');
        $isPpeq = $config->isPequenoContribuyente() || $tipoDte === 'FPEQ';
        $afiliacionIva = $isPpeq ? 'PEQ' : 'GEN';

        // Fecha de emisión con zona horaria Guatemala (-06:00)
        $emisionDate = $doc->fecha_emision ? Carbon::parse($doc->fecha_emision) : Carbon::now();
        $emisionFormatted = $emisionDate->setTimezone('-06:00')->format('Y-m-d\TH:i:s-06:00');

        // Emisor
        $nitEmisor = $this->cleanString($config->nit_emisor);
        $nombreEmisor = $this->escapeXml($config->nombre_emisor);
        $nombreComercial = $this->escapeXml($config->nombre_comercial ?: $config->nombre_emisor);
        $correoEmisor = $this->escapeXml($config->correo_emisor ?? '');
        $codigoEstablecimiento = $this->cleanString($config->codigo_establecimiento ?: '1');
        $direccionEmisor = $this->escapeXml($config->direccion ?: 'Ciudad de Guatemala');
        $codigoPostalEmisor = $this->cleanString($config->codigo_postal ?: '01001');
        $municipioEmisor = $this->escapeXml($config->municipio ?: 'GUATEMALA');
        $departamentoEmisor = $this->escapeXml($config->departamento ?: 'GUATEMALA');
        $paisEmisor = $this->cleanString($config->pais ?: 'GT');

        // Receptor
        $receptorNit = $this->cleanString($doc->receiver_tax_id ?: 'CF');
        $receptorNombre = $this->escapeXml($doc->receiver_name ?: 'CONSUMIDOR FINAL');
        $receptorCorreo = $this->escapeXml($doc->receiver_email ?? '');
        $receptorDireccion = $this->escapeXml($doc->receiver_address ?: 'Ciudad de Guatemala');

        // Moneda
        $moneda = $this->cleanString($doc->currency ?: 'GTQ');

        $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
        $xml .= "<dte:GTDocumento xmlns:ds=\"http://w3.org\" xmlns:dte=\"http://sat.gob.gt\" Version=\"0.1\">\n";
        $xml .= "  <dte:SAT ClaseDocumento=\"dte\">\n";
        $xml .= "    <dte:DTE ID=\"DatosCertificados\">\n";
        $xml .= "      <dte:DatosEmision ID=\"DatosEmision\">\n";
        $xml .= "        <dte:DatosGenerales CodigoMoneda=\"{$moneda}\" FechaHoraEmision=\"{$emisionFormatted}\" Tipo=\"{$tipoDte}\"/>\n";

        // Nodo Emisor
        $xml .= "        <dte:Emisor AfiliacionIVA=\"{$afiliacionIva}\" CodigoEstablecimiento=\"{$codigoEstablecimiento}\" CorreoEmisor=\"{$correoEmisor}\" NITEmisor=\"{$nitEmisor}\" NombreComercial=\"{$nombreComercial}\" NombreEmisor=\"{$nombreEmisor}\">\n";
        $xml .= "          <dte:DireccionEmisor>\n";
        $xml .= "            <dte:Direccion>{$direccionEmisor}</dte:Direccion>\n";
        $xml .= "            <dte:CodigoPostal>{$codigoPostalEmisor}</dte:CodigoPostal>\n";
        $xml .= "            <dte:Municipio>{$municipioEmisor}</dte:Municipio>\n";
        $xml .= "            <dte:Departamento>{$departamentoEmisor}</dte:Departamento>\n";
        $xml .= "            <dte:Pais>{$paisEmisor}</dte:Pais>\n";
        $xml .= "          </dte:DireccionEmisor>\n";
        $xml .= "        </dte:Emisor>\n";

        // Nodo Receptor
        $xml .= "        <dte:Receptor CorreoReceptor=\"{$receptorCorreo}\" IDReceptor=\"{$receptorNit}\" NombreReceptor=\"{$receptorNombre}\">\n";
        $xml .= "          <dte:DireccionReceptor>\n";
        $xml .= "            <dte:Direccion>{$receptorDireccion}</dte:Direccion>\n";
        $xml .= "            <dte:CodigoPostal>01001</dte:CodigoPostal>\n";
        $xml .= "            <dte:Municipio>GUATEMALA</dte:Municipio>\n";
        $xml .= "            <dte:Departamento>GUATEMALA</dte:Departamento>\n";
        $xml .= "            <dte:Pais>GT</dte:Pais>\n";
        $xml .= "          </dte:DireccionReceptor>\n";
        $xml .= "        </dte:Receptor>\n";

        // Frases SAT: Omitir en Notas de Crédito / Débito (NCRE / NDEB)
        if (!in_array($tipoDte, ['NCRE', 'NDEB'])) {
            $xml .= "        <dte:Frases>\n";
            if ($isPpeq) {
                // Pequeño Contribuyente: TipoFrase 3, CodigoEscenario 1 (No genera crédito fiscal)
                $xml .= "          <dte:Frase CodigoEscenario=\"1\" TipoFrase=\"3\"/>\n";
            } else {
                // Régimen General: Frases configuradas o por defecto TipoFrase 1, CodigoEscenario 1
                $frases = $config->frases_config;
                if (!empty($frases) && is_array($frases)) {
                    foreach ($frases as $frase) {
                        $tf = $this->cleanString($frase['tipo_frase'] ?? $frase['TipoFrase'] ?? '1');
                        $ce = $this->cleanString($frase['codigo_escenario'] ?? $frase['CodigoEscenario'] ?? '1');
                        $xml .= "          <dte:Frase CodigoEscenario=\"{$ce}\" TipoFrase=\"{$tf}\"/>\n";
                    }
                } else {
                    $xml .= "          <dte:Frase CodigoEscenario=\"1\" TipoFrase=\"1\"/>\n";
                }
            }
            $xml .= "        </dte:Frases>\n";
        }

        // Items y Cálculos
        $xml .= "        <dte:Items>\n";
        $totalImpuestos = 0.0;
        $granTotal = 0.0;

        foreach ($items as $index => $item) {
            $lineNum = $index + 1;
            $bienOServicio = strtoupper($item['bien_o_servicio'] ?? 'S');
            if (!in_array($bienOServicio, ['B', 'S'])) {
                $bienOServicio = 'S';
            }

            $cantidad = (float)($item['cantidad'] ?? $item['quantity'] ?? 1);
            $unidadMedida = $this->cleanString($item['unidad_medida'] ?? 'UND');
            $descripcion = $this->escapeXml($item['descripcion'] ?? $item['description'] ?? "Item {$lineNum}");
            $precioUnitario = (float)($item['precio_unitario'] ?? $item['unit_price'] ?? 0);
            $descuento = (float)($item['descuento'] ?? $item['discount_amount'] ?? 0);

            $montoBruto = round($cantidad * $precioUnitario, 2);
            $precioConDescuento = round($montoBruto - $descuento, 2);

            $xml .= "          <dte:Item BienOServicio=\"{$bienOServicio}\" NumeroLinea=\"{$lineNum}\">\n";
            $xml .= "            <dte:Cantidad>" . number_format($cantidad, 2, '.', '') . "</dte:Cantidad>\n";
            $xml .= "            <dte:UnidadMedida>{$unidadMedida}</dte:UnidadMedida>\n";
            $xml .= "            <dte:Descripcion>{$descripcion}</dte:Descripcion>\n";
            $xml .= "            <dte:PrecioUnitario>" . number_format($precioUnitario, 2, '.', '') . "</dte:PrecioUnitario>\n";
            $xml .= "            <dte:Precio>" . number_format($montoBruto, 2, '.', '') . "</dte:Precio>\n";
            $xml .= "            <dte:Descuento>" . number_format($descuento, 2, '.', '') . "</dte:Descuento>\n";

            if (!$isPpeq) {
                // Cálculo de IVA 12%: MontoGravable = Precio / 1.12, Impuesto = Precio - MontoGravable
                $montoGravable = round($precioConDescuento / 1.12, 2);
                $montoImpuesto = round($precioConDescuento - $montoGravable, 2);
                $totalImpuestos += $montoImpuesto;

                $xml .= "            <dte:Impuestos>\n";
                $xml .= "              <dte:Impuesto>\n";
                $xml .= "                <dte:NombreCorto>IVA</dte:NombreCorto>\n";
                $xml .= "                <dte:CodigoUnidadGravable>1</dte:CodigoUnidadGravable>\n";
                $xml .= "                <dte:MontoGravable>" . number_format($montoGravable, 2, '.', '') . "</dte:MontoGravable>\n";
                $xml .= "                <dte:MontoImpuesto>" . number_format($montoImpuesto, 2, '.', '') . "</dte:MontoImpuesto>\n";
                $xml .= "              </dte:Impuesto>\n";
                $xml .= "            </dte:Impuestos>\n";
            }

            $xml .= "            <dte:Total>" . number_format($precioConDescuento, 2, '.', '') . "</dte:Total>\n";
            $xml .= "          </dte:Item>\n";

            $granTotal += $precioConDescuento;
        }

        $xml .= "        </dte:Items>\n";

        // Totales
        $xml .= "        <dte:Totales>\n";
        if (!$isPpeq) {
            $xml .= "          <dte:TotalImpuestos>\n";
            $xml .= "            <dte:TotalImpuesto NombreCorto=\"IVA\" TotalMontoImpuesto=\"" . number_format($totalImpuestos, 2, '.', '') . "\"/>\n";
            $xml .= "          </dte:TotalImpuestos>\n";
        }
        $xml .= "          <dte:GranTotal>" . number_format($granTotal, 2, '.', '') . "</dte:GranTotal>\n";
        $xml .= "        </dte:Totales>\n";

        // Complementos
        $complementoXml = $this->buildComplementosXml($tipoDte, $complementoData ?: $doc->complemento_data);
        if ($complementoXml !== '') {
            $xml .= $complementoXml;
        }

        $xml .= "      </dte:DatosEmision>\n";
        $xml .= "    </dte:DTE>\n";
        $xml .= "  </dte:SAT>\n";
        $xml .= "</dte:GTDocumento>";

        return $xml;
    }

    /**
     * Construye el XML de Anulación SAT dte:GTAnulacionDocumento.
     */
    public function buildAnnulmentXml(
        CompanyFelConfig $config,
        FelDocument $doc,
        string $motivoAnulacion
    ): string {
        $emisionDate = $doc->fecha_emision ? Carbon::parse($doc->fecha_emision) : Carbon::now();
        $fechaEmisionAnular = $emisionDate->setTimezone('-06:00')->format('Y-m-d\TH:i:s-06:00');
        $fechaHoraAnulacion = Carbon::now()->setTimezone('-06:00')->format('Y-m-d\TH:i:s-06:00');

        $nitEmisor = $this->cleanString($config->nit_emisor);
        $idReceptor = $this->cleanString($doc->receiver_tax_id ?: 'CF');
        $motivo = $this->escapeXml($motivoAnulacion);
        $uuidAnular = $this->cleanString($doc->uuid_autorizacion);

        $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
        $xml .= "<dte:GTAnulacionDocumento xmlns:ds=\"http://w3.org\" xmlns:dte=\"http://sat.gob.gt\" Version=\"0.1\">\n";
        $xml .= "  <dte:SAT>\n";
        $xml .= "    <dte:AnulacionDTE ID=\"DatosCertificados\">\n";
        $xml .= "      <dte:DatosGenerales FechaEmisionDocumentoAnular=\"{$fechaEmisionAnular}\" FechaHoraAnulacion=\"{$fechaHoraAnulacion}\" ID=\"DatosAnulacion\" IDReceptor=\"{$idReceptor}\" MotivoAnulacion=\"{$motivo}\" NITEmisor=\"{$nitEmisor}\" NumeroDocumentoAAnular=\"{$uuidAnular}\"/>\n";
        $xml .= "    </dte:AnulacionDTE>\n";
        $xml .= "  </dte:SAT>\n";
        $xml .= "</dte:GTAnulacionDocumento>";

        return $xml;
    }

    /**
     * Construye nodos de complementos para FCAM y NCRE/NDEB.
     */
    protected function buildComplementosXml(string $tipoDte, ?array $complementoData): string
    {
        if (empty($complementoData)) {
            return '';
        }

        $xml = '';

        // Complemento FCAM: AbonosFacturaCambiaria
        if ($tipoDte === 'FCAM' && !empty($complementoData['abonos'])) {
            $xml .= "        <dte:Complementos>\n";
            $xml .= "          <dte:Complemento IDComplemento=\"AbonosFacturaCambiaria\" NombreComplemento=\"AbonosFacturaCambiaria\" URIComplemento=\"http://sat.gob.gt\">\n";
            $xml .= "            <cfc:AbonosFacturaCambiaria xmlns:cfc=\"http://sat.gob.gt\" Version=\"1\">\n";

            foreach ($complementoData['abonos'] as $abono) {
                $numAbono = (int)($abono['numero_abono'] ?? 1);
                $fechaVenc = $this->cleanString($abono['fecha_vencimiento'] ?? now()->addMonth()->toDateString());
                $monto = number_format((float)($abono['monto'] ?? 0), 2, '.', '');

                $xml .= "              <cfc:Abono>\n";
                $xml .= "                <cfc:NumeroAbono>{$numAbono}</cfc:NumeroAbono>\n";
                $xml .= "                <cfc:FechaVencimiento>{$fechaVenc}</cfc:FechaVencimiento>\n";
                $xml .= "                <cfc:MontoAbono>{$monto}</cfc:MontoAbono>\n";
                $xml .= "              </cfc:Abono>\n";
            }

            $xml .= "            </cfc:AbonosFacturaCambiaria>\n";
            $xml .= "          </dte:Complemento>\n";
            $xml .= "        </dte:Complementos>\n";
        }

        // Complemento NCRE / NDEB: ReferenciasNota
        if (in_array($tipoDte, ['NCRE', 'NDEB']) && !empty($complementoData['referencia_origen'])) {
            $ref = $complementoData['referencia_origen'];
            $fechaOrigen = $this->cleanString($ref['fecha_emision_documento_origen'] ?? $ref['fecha_origen'] ?? now()->toDateString());
            $motivo = $this->escapeXml($ref['motivo_ajuste'] ?? 'Ajuste contable / Descuento posterior');
            $uuidOrigen = $this->cleanString($ref['numero_autorizacion_documento_origen'] ?? $ref['uuid_origen'] ?? '');
            $numOrigen = $this->cleanString($ref['numero_documento_origen'] ?? $ref['numero_origen'] ?? '');
            $serieOrigen = $this->cleanString($ref['serie_documento_origen'] ?? $ref['serie_origen'] ?? '');

            $xml .= "        <dte:Complementos>\n";
            $xml .= "          <dte:Complemento IDComplemento=\"ReferenciasNota\" NombreComplemento=\"ReferenciasNota\" URIComplemento=\"http://sat.gob.gt\">\n";
            $xml .= "            <cno:ReferenciasNota xmlns:cno=\"http://sat.gob.gt\" FechaEmisionDocumentoOrigen=\"{$fechaOrigen}\" MotivoAjuste=\"{$motivo}\" NumeroAutorizacionDocumentoOrigen=\"{$uuidOrigen}\" NumeroDocumentoOrigen=\"{$numOrigen}\" SerieDocumentoOrigen=\"{$serieOrigen}\" Version=\"0.0\"/>\n";
            $xml .= "          </dte:Complemento>\n";
            $xml .= "        </dte:Complementos>\n";
        }

        return $xml;
    }

    protected function escapeXml(string $string): string
    {
        return htmlspecialchars($string, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }

    protected function cleanString(string $string): string
    {
        return trim(strip_tags($string));
    }
}
