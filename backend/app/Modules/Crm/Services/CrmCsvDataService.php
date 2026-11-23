<?php

namespace App\Modules\Crm\Services;

use App\Core\Models\Tenant;
use App\Modules\Crm\Models\Customer;
use App\Modules\Crm\Models\Lead;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CrmCsvDataService
{
    /**
     * Previsualiza un archivo CSV retornando cabeceras y filas de muestra.
     */
    public function previewCsv(UploadedFile|string $file): array
    {
        $handle = $this->openFile($file);
        if (! $handle) {
            return ['error' => 'No se pudo abrir el archivo CSV.'];
        }

        $headers = [];
        $rows = [];
        $delimiter = $this->detectDelimiter($handle);

        $line = 0;
        while (($data = fgetcsv($handle, 4096, $delimiter)) !== false && $line < 6) {
            // Eliminar BOM de UTF-8 en la primera celda si existe
            if ($line === 0) {
                $data[0] = preg_replace('/^\xEF\xBB\xBF/', '', $data[0] ?? '');
                $headers = array_map('trim', $data);
            } else {
                if (count($data) === count($headers)) {
                    $rows[] = array_combine($headers, array_map('trim', $data));
                }
            }
            $line++;
        }
        fclose($handle);

        return [
            'headers' => $headers,
            'sample_rows' => $rows,
            'total_sample' => count($rows),
        ];
    }

    /**
     * Importa clientes desde un archivo CSV con mapeo personalizado de columnas.
     */
    public function importCustomers(Tenant $tenant, UploadedFile|string $file, array $mappings, bool $skipDuplicates = true): array
    {
        $handle = $this->openFile($file);
        if (! $handle) {
            return ['error' => 'No se pudo abrir el archivo CSV.'];
        }

        $delimiter = $this->detectDelimiter($handle);
        $headers = [];
        $lineNum = 0;

        $imported = 0;
        $skipped = 0;
        $errors = [];

        DB::beginTransaction();
        try {
            while (($data = fgetcsv($handle, 4096, $delimiter)) !== false) {
                $lineNum++;
                if ($lineNum === 1) {
                    $data[0] = preg_replace('/^\xEF\xBB\xBF/', '', $data[0] ?? '');
                    $headers = array_map('trim', $data);

                    continue;
                }

                if (empty(array_filter($data))) {
                    continue; // Fila vacía
                }

                if (count($data) !== count($headers)) {
                    $errors[] = [
                        'row' => $lineNum,
                        'reason' => 'El número de columnas no coincide con la cabecera.',
                    ];

                    continue;
                }

                $row = array_combine($headers, array_map('trim', $data));

                // Extraer valores según mapeo
                $name = $this->getMappedValue($row, $mappings, 'name');
                $taxId = $this->getMappedValue($row, $mappings, 'tax_id') ?: 'CF';
                $email = $this->getMappedValue($row, $mappings, 'email');
                $phone = $this->getMappedValue($row, $mappings, 'phone');
                $commercialName = $this->getMappedValue($row, $mappings, 'commercial_name');
                $address = $this->getMappedValue($row, $mappings, 'address');
                $department = $this->getMappedValue($row, $mappings, 'department');

                if (empty($name)) {
                    $errors[] = [
                        'row' => $lineNum,
                        'reason' => 'El nombre del cliente es obligatorio.',
                    ];

                    continue;
                }

                // Detección de duplicados por empresa (Tenant)
                if ($skipDuplicates) {
                    $existsQuery = Customer::withoutGlobalScopes()
                        ->where('tenant_id', $tenant->id)
                        ->whereNull('deleted_at');

                    $isDuplicate = false;
                    if (! empty($taxId) && strtoupper($taxId) !== 'CF') {
                        $isDuplicate = (clone $existsQuery)->where('tax_id', $taxId)->exists();
                    } elseif (! empty($email)) {
                        $isDuplicate = (clone $existsQuery)->where('email', $email)->exists();
                    }

                    if ($isDuplicate) {
                        $skipped++;

                        continue;
                    }
                }

                // Generar código único de cliente
                $code = 'CLI-'.date('Y').'-'.sprintf('%04d', random_int(1000, 9999));

                Customer::create([
                    'tenant_id' => $tenant->id,
                    'code' => $code,
                    'name' => $name,
                    'commercial_name' => $commercialName,
                    'tax_id' => $taxId,
                    'email' => $email,
                    'phone' => $phone,
                    'address' => $address,
                    'department' => $department ?: 'GUATEMALA',
                    'status' => 'active',
                ]);

                $imported++;
            }
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            fclose($handle);
            throw $e;
        }

        fclose($handle);

        return [
            'total_processed' => $lineNum > 0 ? $lineNum - 1 : 0,
            'imported' => $imported,
            'skipped_duplicates' => $skipped,
            'errors_count' => count($errors),
            'errors' => array_slice($errors, 0, 50),
        ];
    }

    /**
     * Importa prospectos (leads) desde un archivo CSV.
     */
    public function importLeads(Tenant $tenant, UploadedFile|string $file, array $mappings, bool $skipDuplicates = true): array
    {
        $handle = $this->openFile($file);
        if (! $handle) {
            return ['error' => 'No se pudo abrir el archivo CSV.'];
        }

        $delimiter = $this->detectDelimiter($handle);
        $headers = [];
        $lineNum = 0;

        $imported = 0;
        $skipped = 0;
        $errors = [];

        DB::beginTransaction();
        try {
            while (($data = fgetcsv($handle, 4096, $delimiter)) !== false) {
                $lineNum++;
                if ($lineNum === 1) {
                    $data[0] = preg_replace('/^\xEF\xBB\xBF/', '', $data[0] ?? '');
                    $headers = array_map('trim', $data);

                    continue;
                }

                if (empty(array_filter($data))) {
                    continue;
                }

                if (count($data) !== count($headers)) {
                    $errors[] = [
                        'row' => $lineNum,
                        'reason' => 'El número de columnas no coincide.',
                    ];

                    continue;
                }

                $row = array_combine($headers, array_map('trim', $data));

                $firstName = $this->getMappedValue($row, $mappings, 'first_name') ?: $this->getMappedValue($row, $mappings, 'name');
                $lastName = $this->getMappedValue($row, $mappings, 'last_name') ?: '';
                $companyName = $this->getMappedValue($row, $mappings, 'company_name');
                $email = $this->getMappedValue($row, $mappings, 'email');
                $phone = $this->getMappedValue($row, $mappings, 'phone');
                $title = $this->getMappedValue($row, $mappings, 'title') ?: "Oportunidad {$companyName}";
                $estimatedValue = (float) ($this->getMappedValue($row, $mappings, 'estimated_value') ?: 0);

                if (empty($firstName) && empty($companyName)) {
                    $errors[] = [
                        'row' => $lineNum,
                        'reason' => 'Se requiere al menos un nombre o empresa para el prospecto.',
                    ];

                    continue;
                }

                if ($skipDuplicates && ! empty($email)) {
                    $exists = Lead::withoutGlobalScopes()
                        ->where('tenant_id', $tenant->id)
                        ->where('email', $email)
                        ->whereNull('deleted_at')
                        ->exists();

                    if ($exists) {
                        $skipped++;

                        continue;
                    }
                }

                $leadCode = 'LEAD-'.date('Y').'-'.sprintf('%04d', random_int(1000, 9999));

                Lead::create([
                    'tenant_id' => $tenant->id,
                    'code' => $leadCode,
                    'title' => $title,
                    'first_name' => $firstName ?: 'Contacto',
                    'last_name' => $lastName,
                    'company_name' => $companyName ?: $firstName,
                    'email' => $email,
                    'phone' => $phone,
                    'source' => $this->getMappedValue($row, $mappings, 'source') ?: 'import',
                    'status' => 'new',
                    'estimated_value' => $estimatedValue,
                ]);

                $imported++;
            }
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            fclose($handle);
            throw $e;
        }

        fclose($handle);

        return [
            'total_processed' => $lineNum > 0 ? $lineNum - 1 : 0,
            'imported' => $imported,
            'skipped_duplicates' => $skipped,
            'errors_count' => count($errors),
            'errors' => array_slice($errors, 0, 50),
        ];
    }

    /**
     * Exporta clientes en formato CSV descargable.
     */
    public function exportCustomers(Tenant $tenant): StreamedResponse
    {
        $filename = 'clientes-'.$tenant->slug.'-'.date('Y-m-d').'.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        return new StreamedResponse(function () use ($tenant) {
            $handle = fopen('php://output', 'w');
            // Escribir BOM UTF-8 para compatibilidad nativa con Excel
            fwrite($handle, "\xEF\xBB\xBF");

            // Cabecera CSV
            fputcsv($handle, ['Codigo', 'Nombre', 'Nombre Comercial', 'NIT', 'Email', 'Telefono', 'Direccion', 'Departamento', 'Estado']);

            Customer::where('tenant_id', $tenant->id)
                ->orderBy('created_at', 'desc')
                ->chunk(200, function ($customers) use ($handle) {
                    foreach ($customers as $c) {
                        fputcsv($handle, array_map([$this, 'safeCsvCell'], [
                            $c->code,
                            $c->name,
                            $c->commercial_name,
                            $c->tax_id,
                            $c->email,
                            $c->phone,
                            $c->address,
                            $c->department,
                            $c->status,
                        ]));
                    }
                });

            fclose($handle);
        }, 200, $headers);
    }

    /**
     * Exporta prospectos en formato CSV descargable.
     */
    public function exportLeads(Tenant $tenant): StreamedResponse
    {
        $filename = 'prospectos-'.$tenant->slug.'-'.date('Y-m-d').'.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ];

        return new StreamedResponse(function () use ($tenant) {
            $handle = fopen('php://output', 'w');
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, ['Codigo', 'Titulo', 'Nombre', 'Apellido', 'Empresa', 'Email', 'Telefono', 'Origen', 'Estado', 'Valor Estimado']);

            Lead::where('tenant_id', $tenant->id)
                ->orderBy('created_at', 'desc')
                ->chunk(200, function ($leads) use ($handle) {
                    foreach ($leads as $l) {
                        fputcsv($handle, array_map([$this, 'safeCsvCell'], [
                            $l->code,
                            $l->title,
                            $l->first_name,
                            $l->last_name,
                            $l->company_name,
                            $l->email,
                            $l->phone,
                            $l->source,
                            $l->status,
                            $l->estimated_value,
                        ]));
                    }
                });

            fclose($handle);
        }, 200, $headers);
    }

    protected function openFile(UploadedFile|string $file)
    {
        $path = $file instanceof UploadedFile ? $file->getRealPath() : $file;

        return fopen($path, 'r');
    }

    /** Keep untrusted text literal when a spreadsheet opens the export. */
    public function safeCsvCell(mixed $value): mixed
    {
        if (! is_string($value)) {
            return $value;
        }

        return preg_match('/^[\x00-\x20]*[=+@-]/', $value) || preg_match('/^[\t\r\n]/', $value)
            ? "'".$value : $value;
    }

    protected function detectDelimiter($handle): string
    {
        $pos = ftell($handle);
        $firstLine = fgets($handle);
        fseek($handle, $pos);

        if (! $firstLine) {
            return ',';
        }

        $semicolons = substr_count($firstLine, ';');
        $commas = substr_count($firstLine, ',');
        $tabs = substr_count($firstLine, "\t");

        if ($semicolons > $commas && $semicolons > $tabs) {
            return ';';
        }
        if ($tabs > $commas && $tabs > $semicolons) {
            return "\t";
        }

        return ',';
    }

    protected function getMappedValue(array $row, array $mappings, string $targetField): ?string
    {
        $mappedColumn = $mappings[$targetField] ?? null;
        if ($mappedColumn && isset($row[$mappedColumn])) {
            return trim((string) $row[$mappedColumn]);
        }
        // Búsqueda por coincidencia directa de cabecera si no está en el mapa explícito
        if (isset($row[$targetField])) {
            return trim((string) $row[$targetField]);
        }

        return null;
    }
}
