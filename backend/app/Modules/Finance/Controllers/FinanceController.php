<?php

namespace App\Modules\Finance\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Finance\Requests\RecordDirectCashFlowRequest;
use App\Modules\Finance\Requests\RecordPaymentRequest;
use App\Modules\Finance\Requests\StoreBankAccountRequest;
use App\Modules\Finance\Requests\StorePayableRequest;
use App\Modules\Finance\Requests\StoreReceivableRequest;
use App\Modules\Finance\Resources\AccountPayableResource;
use App\Modules\Finance\Resources\AccountReceivableResource;
use App\Modules\Finance\Resources\BankAccountResource;
use App\Modules\Finance\Resources\CashFlowTransactionResource;
use App\Modules\Finance\Services\FinanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FinanceController extends Controller
{
    public function __construct(
        protected FinanceService $financeService
    ) {}

    public function accounts(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $accounts = $this->financeService->getAccounts($tenantId);

        return response()->json([
            'data' => BankAccountResource::collection($accounts),
        ]);
    }

    public function storeAccount(StoreBankAccountRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $account = $this->financeService->createAccount($tenantId, $request->validated());

        return response()->json([
            'message' => 'Cuenta bancaria creada exitosamente.',
            'data' => new BankAccountResource($account),
        ], 201);
    }

    public function receivables(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $status = $request->query('status');
        $receivables = $this->financeService->getReceivables($tenantId, $status);

        return response()->json([
            'data' => AccountReceivableResource::collection($receivables),
        ]);
    }

    public function storeReceivable(StoreReceivableRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $receivable = $this->financeService->createReceivable($tenantId, $request->validated());

        return response()->json([
            'message' => 'Cuenta por cobrar registrada exitosamente.',
            'data' => new AccountReceivableResource($receivable),
        ], 201);
    }

    public function recordReceivablePayment(RecordPaymentRequest $request, int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $userId = $request->user()->id;

        $transaction = $this->financeService->recordReceivablePayment($tenantId, $id, $request->validated(), $userId);

        return response()->json([
            'message' => 'Abono registrado exitosamente.',
            'data' => new CashFlowTransactionResource($transaction),
        ], 201);
    }

    public function payables(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $status = $request->query('status');
        $payables = $this->financeService->getPayables($tenantId, $status);

        return response()->json([
            'data' => AccountPayableResource::collection($payables),
        ]);
    }

    public function storePayable(StorePayableRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $payable = $this->financeService->createPayable($tenantId, $request->validated());

        return response()->json([
            'message' => 'Cuenta por pagar registrada exitosamente.',
            'data' => new AccountPayableResource($payable),
        ], 201);
    }

    public function recordPayablePayment(RecordPaymentRequest $request, int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $userId = $request->user()->id;

        $transaction = $this->financeService->recordPayablePayment($tenantId, $id, $request->validated(), $userId);

        return response()->json([
            'message' => 'Pago a proveedor registrado exitosamente.',
            'data' => new CashFlowTransactionResource($transaction),
        ], 201);
    }

    public function cashFlow(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');

        $transactions = $this->financeService->getCashFlow($tenantId, $startDate, $endDate);

        return response()->json([
            'data' => CashFlowTransactionResource::collection($transactions),
        ]);
    }

    public function recordDirectCashFlow(RecordDirectCashFlowRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $userId = $request->user()->id;

        $transaction = $this->financeService->recordDirectCashFlow($tenantId, $request->validated(), $userId);

        return response()->json([
            'message' => 'Movimiento de tesorería registrado exitosamente.',
            'data' => new CashFlowTransactionResource($transaction),
        ], 201);
    }

    public function summary(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $summary = $this->financeService->getFinanceSummary($tenantId);

        return response()->json([
            'data' => $summary,
        ]);
    }
}
