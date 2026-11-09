<?php

namespace App\Modules\Clinic\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Clinic\Models\ClinicConsultation;
use App\Modules\Clinic\Requests\StoreConsultationRequest;
use App\Modules\Clinic\Requests\StoreMedicalRecordRequest;
use App\Modules\Clinic\Resources\ClinicConsultationResource;
use App\Modules\Clinic\Resources\MedicalRecordResource;
use App\Modules\Clinic\Services\ClinicService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ClinicController extends Controller
{
    public function __construct(
        protected ClinicService $clinicService
    ) {}

    public function indexConsultations(Request $request): AnonymousResourceCollection
    {
        $tenantId = TenantContext::id();
        $recordId = $request->input('medical_record_id') ? (int) $request->input('medical_record_id') : null;
        $doctorId = $request->input('doctor_id') ? (int) $request->input('doctor_id') : null;

        $consultations = $this->clinicService->listConsultations($tenantId, $recordId, $doctorId);

        return ClinicConsultationResource::collection($consultations);
    }

    public function storeRecord(StoreMedicalRecordRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $data = $request->validated();
        $record = $this->clinicService->getOrCreateRecord($tenantId, $data['customer_id'], $data);

        return response()->json([
            'message' => 'Expediente clínico actualizado exitosamente.',
            'data' => new MedicalRecordResource($record),
        ], 201);
    }

    public function showRecord(Request $request, string $customerId): JsonResponse
    {
        $tenantId = TenantContext::id();
        $record = $this->clinicService->getOrCreateRecord($tenantId, $customerId);

        return response()->json([
            'data' => new MedicalRecordResource($record),
        ]);
    }

    public function storeConsultation(StoreConsultationRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $data = $request->validated();

        $consultation = $this->clinicService->recordConsultation(
            $tenantId,
            (string) $data['branch_id'],
            (int) $request->user()->id,
            (int) $data['medical_record_id'],
            $data,
            $data['prescription'] ?? null
        );

        return response()->json([
            'message' => "Consulta médica #{$consultation->consultation_number} registrada exitosamente.",
            'data' => new ClinicConsultationResource($consultation),
        ], 201);
    }

    public function showConsultation(Request $request, int $consultationId): JsonResponse
    {
        $tenantId = TenantContext::id();
        $consultation = ClinicConsultation::where('tenant_id', $tenantId)
            ->where('id', $consultationId)
            ->with(['medicalRecord.customer', 'doctor', 'branch', 'prescription'])
            ->firstOrFail();

        return response()->json([
            'data' => new ClinicConsultationResource($consultation),
        ]);
    }
}

