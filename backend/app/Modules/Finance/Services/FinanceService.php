<?php

namespace App\Modules\Finance\Services;

use App\Modules\Crm\Models\Customer;
use App\Modules\Finance\Models\AccountPayable;
use App\Modules\Finance\Models\AccountReceivable;
use App\Modules\Finance\Models\BankAccount;
use App\Modules\Finance\Models\CashFlowTransaction;
use App\Modules\Purchases\Models\Supplier;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

class FinanceService
{
    /**
     * Obtener listado de cuentas bancarias y cajas del tenant.
     */
    public function getAccounts(string $tenantId): Collection
    {
        return BankAccount::where('tenant_id', $tenantId)->get();
    }

    /**
     * Registrar una nueva cuenta bancaria o caja.
     */
    public function createAccount(string $tenantId, array $data): BankAccount
    {
        $initialBalance = (float) ($data['initial_balance'] ?? 0);

        return BankAccount::create([
            'tenant_id' => $tenantId,
            'name' => $data['name'],
            'bank_name' => $data['bank_name'],
            'account_number' => $data['account_number'],
            'account_type' => $data['account_type'] ?? 'monetary',
            'currency' => $data['currency'] ?? 'GTQ',
            'initial_balance' => $initialBalance,
            'current_balance' => $initialBalance,
            'status' => 'active',
        ]);
    }

    /**
     * Obtener cuentas por cobrar (CxC).
     */
    public function getReceivables(string $tenantId, ?string $status = null): Collection
    {
        $query = AccountReceivable::where('tenant_id', $tenantId)
            ->with(['customer', 'invoice'])
            ->orderBy('due_date', 'asc');

        if ($status) {
            $query->where('status', $status);
        }

        return $query->get();
    }

    /**
     * Crear una cuenta por cobrar (CxC).
     */
    public function createReceivable(string $tenantId, array $data): AccountReceivable
    {
        // Validar que el cliente pertenezca al tenant
        $customer = Customer::where('id', $data['customer_id'])
            ->where('tenant_id', $tenantId)
            ->firstOrFail();

        $totalAmount = (float) $data['total_amount'];

        return AccountReceivable::create([
            'tenant_id' => $tenantId,
            'customer_id' => $customer->id,
            'invoice_id' => $data['invoice_id'] ?? null,
            'document_number' => $data['document_number'],
            'description' => $data['description'] ?? null,
            'currency' => $data['currency'] ?? 'GTQ',
            'total_amount' => $totalAmount,
            'paid_amount' => 0,
            'balance' => $totalAmount,
            'due_date' => $data['due_date'],
            'status' => 'pending',
        ]);
    }

    /**
     * Registrar abono o pago a una Cuenta por Cobrar (CxC).
     */
    public function recordReceivablePayment(string $tenantId, int $receivableId, array $paymentData, int $userId): CashFlowTransaction
    {
        return DB::transaction(function () use ($tenantId, $receivableId, $paymentData, $userId) {
            $receivable = AccountReceivable::where('id', $receivableId)
                ->where('tenant_id', $tenantId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($receivable->status === 'paid' || $receivable->balance <= 0) {
                throw new HttpException(422, 'La cuenta por cobrar ya se encuentra completamente liquidada.');
            }

            $bankAccount = BankAccount::where('id', $paymentData['bank_account_id'])
                ->where('tenant_id', $tenantId)
                ->lockForUpdate()
                ->firstOrFail();

            $amount = (float) $paymentData['amount'];
            if ($amount <= 0) {
                throw new HttpException(422, 'El monto del pago debe ser mayor a cero.');
            }

            if ($amount > (float) $receivable->balance) {
                throw new HttpException(422, "El abono (Q{$amount}) excede el saldo pendiente (Q{$receivable->balance}).");
            }

            // Registrar movimiento de ingreso
            $transaction = CashFlowTransaction::create([
                'tenant_id' => $tenantId,
                'bank_account_id' => $bankAccount->id,
                'type' => 'income',
                'amount' => $amount,
                'currency' => $receivable->currency,
                'payment_method' => $paymentData['payment_method'] ?? 'transfer',
                'reference_number' => $paymentData['reference_number'] ?? null,
                'category' => 'customer_payment',
                'receivable_id' => $receivable->id,
                'description' => $paymentData['description'] ?? "Abono a CxC #{$receivable->document_number}",
                'transaction_date' => $paymentData['transaction_date'] ?? Carbon::now(),
                'created_by' => $userId,
            ]);

            // Actualizar saldo de cuenta bancaria
            $bankAccount->current_balance = (float) $bankAccount->current_balance + $amount;
            $bankAccount->save();

            // Actualizar cuenta por cobrar
            $newPaidAmount = (float) $receivable->paid_amount + $amount;
            $newBalance = (float) $receivable->total_amount - $newPaidAmount;

            $receivable->paid_amount = $newPaidAmount;
            $receivable->balance = $newBalance;
            $receivable->status = $newBalance <= 0.0001 ? 'paid' : 'partial';
            $receivable->save();

            return $transaction;
        });
    }

    /**
     * Obtener cuentas por pagar (CxP).
     */
    public function getPayables(string $tenantId, ?string $status = null): Collection
    {
        $query = AccountPayable::where('tenant_id', $tenantId)
            ->with(['supplier', 'purchaseOrder'])
            ->orderBy('due_date', 'asc');

        if ($status) {
            $query->where('status', $status);
        }

        return $query->get();
    }

    /**
     * Crear una cuenta por pagar (CxP).
     */
    public function createPayable(string $tenantId, array $data): AccountPayable
    {
        // Validar que el proveedor pertenezca al tenant
        $supplier = Supplier::where('id', $data['supplier_id'])
            ->where('tenant_id', $tenantId)
            ->firstOrFail();

        $totalAmount = (float) $data['total_amount'];

        return AccountPayable::create([
            'tenant_id' => $tenantId,
            'supplier_id' => $supplier->id,
            'purchase_order_id' => $data['purchase_order_id'] ?? null,
            'document_number' => $data['document_number'],
            'description' => $data['description'] ?? null,
            'currency' => $data['currency'] ?? 'GTQ',
            'total_amount' => $totalAmount,
            'paid_amount' => 0,
            'balance' => $totalAmount,
            'due_date' => $data['due_date'],
            'status' => 'pending',
        ]);
    }

    /**
     * Registrar pago a una Cuenta por Pagar (CxP).
     */
    public function recordPayablePayment(string $tenantId, int $payableId, array $paymentData, int $userId): CashFlowTransaction
    {
        return DB::transaction(function () use ($tenantId, $payableId, $paymentData, $userId) {
            $payable = AccountPayable::where('id', $payableId)
                ->where('tenant_id', $tenantId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($payable->status === 'paid' || $payable->balance <= 0) {
                throw new HttpException(422, 'La cuenta por pagar ya se encuentra completamente liquidada.');
            }

            $bankAccount = BankAccount::where('id', $paymentData['bank_account_id'])
                ->where('tenant_id', $tenantId)
                ->lockForUpdate()
                ->firstOrFail();

            $amount = (float) $paymentData['amount'];
            if ($amount <= 0) {
                throw new HttpException(422, 'El monto del pago debe ser mayor a cero.');
            }

            if ($amount > (float) $payable->balance) {
                throw new HttpException(422, "El pago (Q{$amount}) excede el saldo pendiente (Q{$payable->balance}).");
            }

            // Registrar movimiento de egreso
            $transaction = CashFlowTransaction::create([
                'tenant_id' => $tenantId,
                'bank_account_id' => $bankAccount->id,
                'type' => 'expense',
                'amount' => $amount,
                'currency' => $payable->currency,
                'payment_method' => $paymentData['payment_method'] ?? 'transfer',
                'reference_number' => $paymentData['reference_number'] ?? null,
                'category' => 'supplier_payment',
                'payable_id' => $payable->id,
                'description' => $paymentData['description'] ?? "Pago a CxP #{$payable->document_number}",
                'transaction_date' => $paymentData['transaction_date'] ?? Carbon::now(),
                'created_by' => $userId,
            ]);

            // Descontar saldo de la cuenta bancaria
            $bankAccount->current_balance = (float) $bankAccount->current_balance - $amount;
            $bankAccount->save();

            // Actualizar cuenta por pagar
            $newPaidAmount = (float) $payable->paid_amount + $amount;
            $newBalance = (float) $payable->total_amount - $newPaidAmount;

            $payable->paid_amount = $newPaidAmount;
            $payable->balance = $newBalance;
            $payable->status = $newBalance <= 0.0001 ? 'paid' : 'partial';
            $payable->save();

            return $transaction;
        });
    }

    /**
     * Registrar movimiento directo de tesorería (ingreso o egreso directo).
     */
    public function recordDirectCashFlow(string $tenantId, array $data, int $userId): CashFlowTransaction
    {
        return DB::transaction(function () use ($tenantId, $data, $userId) {
            $bankAccount = BankAccount::where('id', $data['bank_account_id'])
                ->where('tenant_id', $tenantId)
                ->lockForUpdate()
                ->firstOrFail();

            $amount = (float) $data['amount'];
            $type = $data['type']; // 'income' o 'expense'

            $transaction = CashFlowTransaction::create([
                'tenant_id' => $tenantId,
                'bank_account_id' => $bankAccount->id,
                'type' => $type,
                'amount' => $amount,
                'currency' => $bankAccount->currency,
                'payment_method' => $data['payment_method'] ?? 'transfer',
                'reference_number' => $data['reference_number'] ?? null,
                'category' => $data['category'] ?? 'other',
                'description' => $data['description'] ?? null,
                'transaction_date' => $data['transaction_date'] ?? Carbon::now(),
                'created_by' => $userId,
            ]);

            if ($type === 'income') {
                $bankAccount->current_balance = (float) $bankAccount->current_balance + $amount;
            } else {
                $bankAccount->current_balance = (float) $bankAccount->current_balance - $amount;
            }
            $bankAccount->save();

            return $transaction;
        });
    }

    /**
     * Obtener histórico de flujo de caja.
     */
    public function getCashFlow(string $tenantId, ?string $startDate = null, ?string $endDate = null): Collection
    {
        $query = CashFlowTransaction::where('tenant_id', $tenantId)
            ->with(['bankAccount', 'creator'])
            ->orderBy('transaction_date', 'desc');

        if ($startDate) {
            $query->where('transaction_date', '>=', Carbon::parse($startDate)->startOfDay());
        }
        if ($endDate) {
            $query->where('transaction_date', '<=', Carbon::parse($endDate)->endOfDay());
        }

        return $query->get();
    }

    /**
     * Obtener resumen financiero ejecutivo del tenant.
     */
    public function getFinanceSummary(string $tenantId): array
    {
        $accounts = BankAccount::where('tenant_id', $tenantId)->get();

        $totalBalanceGTQ = (float) $accounts->where('currency', 'GTQ')->sum('current_balance');
        $totalBalanceUSD = (float) $accounts->where('currency', 'USD')->sum('current_balance');

        $pendingReceivablesGTQ = (float) AccountReceivable::where('tenant_id', $tenantId)
            ->where('status', '!=', 'paid')
            ->where('currency', 'GTQ')
            ->sum('balance');

        $pendingPayablesGTQ = (float) AccountPayable::where('tenant_id', $tenantId)
            ->where('status', '!=', 'paid')
            ->where('currency', 'GTQ')
            ->sum('balance');

        $startOfMonth = Carbon::now()->startOfMonth();
        $endOfMonth = Carbon::now()->endOfMonth();

        $monthlyIncomeGTQ = (float) CashFlowTransaction::where('tenant_id', $tenantId)
            ->where('type', 'income')
            ->where('currency', 'GTQ')
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->sum('amount');

        $monthlyExpenseGTQ = (float) CashFlowTransaction::where('tenant_id', $tenantId)
            ->where('type', 'expense')
            ->where('currency', 'GTQ')
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->sum('amount');

        return [
            'total_balance_gtq' => $totalBalanceGTQ,
            'total_balance_usd' => $totalBalanceUSD,
            'pending_receivables_gtq' => $pendingReceivablesGTQ,
            'pending_payables_gtq' => $pendingPayablesGTQ,
            'monthly_income_gtq' => $monthlyIncomeGTQ,
            'monthly_expense_gtq' => $monthlyExpenseGTQ,
            'net_flow_gtq' => $monthlyIncomeGTQ - $monthlyExpenseGTQ,
        ];
    }
}
