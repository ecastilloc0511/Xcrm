<?php

namespace App\Modules\HR\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\HR\Requests\DisbursePayrollRequest;
use App\Modules\HR\Requests\GeneratePayrollRequest;
use App\Modules\HR\Requests\StoreAttendanceRequest;
use App\Modules\HR\Requests\StoreEmployeeRequest;
use App\Modules\HR\Resources\AttendanceResource;
use App\Modules\HR\Resources\EmployeeResource;
use App\Modules\HR\Resources\PayrollResource;
use App\Modules\HR\Services\HRService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HRController extends Controller
{
    public function __construct(
        protected HRService $hrService
    ) {}

    public function employees(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $branchId = $request->query('branch_id');
        $status = $request->query('status');

        $employees = $this->hrService->getEmployees($tenantId, $branchId, $status);

        return response()->json([
            'data' => EmployeeResource::collection($employees),
        ]);
    }

    public function storeEmployee(StoreEmployeeRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $employee = $this->hrService->createEmployee($tenantId, $request->validated());

        return response()->json([
            'message' => 'Colaborador registrado exitosamente.',
            'data' => new EmployeeResource($employee),
        ], 201);
    }

    public function payrolls(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $payrolls = $this->hrService->getPayrolls($tenantId);

        return response()->json([
            'data' => PayrollResource::collection($payrolls),
        ]);
    }

    public function generatePayroll(GeneratePayrollRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $userId = $request->user()->id;

        $payroll = $this->hrService->generatePayroll($tenantId, $request->validated(), $userId);

        return response()->json([
            'message' => 'Planilla generada y calculada exitosamente.',
            'data' => new PayrollResource($payroll),
        ], 201);
    }

    public function approvePayroll(Request $request, int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $payroll = $this->hrService->approvePayroll($tenantId, $id);

        return response()->json([
            'message' => 'Planilla aprobada exitosamente para dispersión.',
            'data' => new PayrollResource($payroll),
        ]);
    }

    public function disbursePayroll(DisbursePayrollRequest $request, int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $userId = $request->user()->id;
        $bankAccountId = (int) $request->validated('bank_account_id');

        $payroll = $this->hrService->disbursePayroll($tenantId, $id, $bankAccountId, $userId);

        return response()->json([
            'message' => 'Planilla liquidada y dispersada exitosamente.',
            'data' => new PayrollResource($payroll),
        ]);
    }

    public function storeAttendance(StoreAttendanceRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $attendance = $this->hrService->recordAttendance($tenantId, $request->validated());

        return response()->json([
            'message' => 'Asistencia registrada exitosamente.',
            'data' => new AttendanceResource($attendance),
        ], 201);
    }

    public function summary(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $summary = $this->hrService->getHRSummary($tenantId);

        return response()->json([
            'data' => $summary,
        ]);
    }
}

