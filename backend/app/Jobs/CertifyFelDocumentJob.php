<?php

namespace App\Jobs;

use App\Modules\Fiscal\Models\FelDocument;
use App\Services\Fel\FelService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

class CertifyFelDocumentJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public array $backoff = [10, 30, 60];

    public string $documentId;

    public function __construct(string $documentId)
    {
        $this->documentId = $documentId;
    }

    public function handle(FelService $felService): void
    {
        $doc = FelDocument::find($this->documentId);
        if (!$doc) {
            Log::warning("CertifyFelDocumentJob: Documento {$this->documentId} no encontrado.");
            return;
        }

        if ($doc->isCertified()) {
            return;
        }

        try {
            $felService->certifyDocument($doc);
            Log::info("CertifyFelDocumentJob: Documento {$doc->id} certificado exitosamente ante SAT.");
        } catch (Throwable $e) {
            Log::error("CertifyFelDocumentJob: Intento {$this->attempts()} falló para {$doc->id}: {$e->getMessage()}");
            throw $e;
        }
    }

    public function failed(?Throwable $exception): void
    {
        $doc = FelDocument::find($this->documentId);
        if ($doc && !$doc->isCertified()) {
            $doc->update([
                'estado' => 'contingency',
                'numero_acceso_contingencia' => (string)random_int(100000000, 999999999),
                'error_log' => [
                    'message' => 'Fallo definitivo en certificación asíncrona tras 3 reintentos: ' . ($exception?->getMessage() ?? 'Desconocido'),
                    'failed_at' => now()->toIso8601String(),
                ],
            ]);
            Log::alert("CertifyFelDocumentJob: Documento {$doc->id} movido a contingencia tras agotar reintentos.");
        }
    }
}
