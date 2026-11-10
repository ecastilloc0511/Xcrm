<?php

namespace App\Modules\HR\Services;

use App\Core\Models\Branch;
use App\Modules\Finance\Models\BankAccount;
use App\Modules\Finance\Models\CashFlowTransaction;
use App\Modules\HR\Models\Attendance;
use App\Modules\HR\Models\Employee;
use App\Modules\HR\Models\Payroll;
use App\Modules\HR\Models\PayrollItem;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

class HRService
{
    /**
     * Obtener listado de empleados del tenant.
     */
    public function getEmployees(string $tenantId, ?string $branchId = null, ?string $status = null): Collection
    {
        $query = Employee::where('tenant_id', $tenantId)
            ->with(['branch', 'user'])
            ->orderBy('last_name', 'asc');

        if ($branchId) {
            $query->where('branch_id', $branchId);
        }
        if ($status) {
            $query->where('status', $status);
        }

        return $query->get();
    }

    /**
     * Crear un colaborador o empleado.
     */
    public function createEmployee(string $tenantId, array $data): Employee
    {
        $branch = Branch::where('id', $data['branch_id'])
            ->where('tenant_id', $tenantId)
            ->firstOrFail();

        $code = $data['employee_code'] ?? ('EMP-' . strtoupper(substr(uniqid(), -6)));

        return Employee::create([
            'tenant_id' => $tenantId,
            'branch_id' => $branch->id,
            'user_id' => $data['user_id'] ?? null,
            'employee_code' => $code,
            'first_name' => $data['first_name'],
            'last_name' => $data['last_name'],
            'dpi' => $data['dpi'],
            'nit' => $data['nit'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'position' => $data['position'],
            'department' => $data['department'],
            'hire_date' => $data['hire_date'],
            'base_salary' => (float) $data['base_salary'],
            'bonus_incentive' => (float) ($data['bonus_incentive'] ?? 250.00),
            'status' => 'active',
        ]);
    }

    /**
     * Generar nómina / planilla con cálculos automáticos de ley (IGSS e incentivo).
     */
    public function generatePayroll(string $tenantId, array $data, int $userId): Payroll
    {
        return DB::transaction(function () use ($tenantId, $data, $userId) {
            $code = 'NOM-' . date('Ym') . '-' . strtoupper(substr(uniqid(), -4));

            $payroll = Payroll::create([
                'tenant_id' => $tenantId,
                'payroll_code' => $code,
                'period_type' => $data['period_type'] ?? 'monthly',
                'period_start' => $data['period_start'],
                'period_end' => $data['period_end'],
                'total_gross' => 0,
                'total_deductions' => 0,
                'total_net' => 0,
                'status' => 'draft',
                'created_by' => $userId,
            ]);

            // Obtener empleados activos
            $employees = Employee::where('tenant_id', $tenantId)
                ->where('status', 'active')
                ->get();

            if ($employees->isEmpty()) {
                throw new HttpException(422, 'No hay empleados activos en la empresa para procesar la nómina.');
            }

            $totalGross = 0;
            $totalDeductions = 0;
            $totalNet = 0;

            foreach ($employees as $emp) {
                $baseSalary = (float) $emp->base_salary;
                $bonusIncentive = (float) $emp->bonus_incentive; // Dto. 37-2001 (Q250)
                $commissions = (float) ($data['items'][$emp->id]['commissions'] ?? 0);
                $overtimePay = (float) ($data['items'][$emp->id]['overtime_pay'] ?? 0);

                $grossTotal = $baseSalary + $bonusIncentive + $commissions + $overtimePay;

                // Cuota laboral IGSS Guatemala: 4.83% sobre ingresos afectos (base + comisiones + horas extras; bonificación de ley exenta)
                $subjectToIgss = $baseSalary + $commissions + $overtimePay;
                $igssDeduction = round($subjectToIgss * 0.0483, 2);

                $isrDeduction = (float) ($data['items'][$emp->id]['isr_deduction'] ?? 0);
                $otherDeductions = (float) ($data['items'][$emp->id]['other_deductions'] ?? 0);

                $employeeDeductions = $igssDeduction + $isrDeduction + $otherDeductions;
                $netPay = $grossTotal - $employeeDeductions;

                PayrollItem::create([
                    'tenant_id' => $tenantId,
                    'payroll_id' => $payroll->id,
                    'employee_id' => $emp->id,
                    'base_salary' => $baseSalary,
                    'bonus_incentive' => $bonusIncentive,
                    'commissions' => $commissions,
                    'overtime_pay' => $overtimePay,
                    'gross_total' => $grossTotal,
                    'igss_deduction' => $igssDeduction,
                    'isr_deduction' => $isrDeduction,
                    'other_deductions' => $otherDeductions,
                    'total_deductions' => $employeeDeductions,
                    'net_pay' => $netPay,
                    'notes' => $data['items'][$emp->id]['notes'] ?? null,
                ]);

                $totalGross += $grossTotal;
                $totalDeductions += $employeeDeductions;
                $totalNet += $netPay;
            }

            $payroll->update([
                'total_gross' => $totalGross,
                'total_deductions' => $totalDeductions,
                'total_net' => $totalNet,
            ]);

            return $payroll->load('items.employee');
        });
    }

    /**
     * Listar planillas del tenant.
     */
    public function getPayrolls(string $tenantId): Collection
    {
        return Payroll::where('tenant_id', $tenantId)
            ->with(['items.employee', 'bankAccount', 'creator'])
            ->orderBy('period_start', 'desc')
            ->get();
    }

    /**
     * Aprobar una planilla para su posterior dispersión.
     */
    public function approvePayroll(string $tenantId, int $payrollId): Payroll
    {
        $payroll = Payroll::where('id', $payrollId)
            ->where('tenant_id', $tenantId)
            ->firstOrFail();

        if ($payroll->status !== 'draft') {
            throw new HttpException(422, 'Solo se pueden aprobar planillas en estado borrador.');
        }

        $payroll->status = 'approved';
        $payroll->save();

        return $payroll;
    }

    /**
     * Dispersar / liquidar planilla contra una cuenta bancaria de tesorería.
     */
    public function disbursePayroll(string $tenantId, int $payrollId, int $bankAccountId, int $userId): Payroll
    {
        return DB::transaction(function () use ($tenantId, $payrollId, $bankAccountId, $userId) {
            $payroll = Payroll::where('id', $payrollId)
                ->where('tenant_id', $tenantId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($payroll->status !== 'approved') {
                throw new HttpException(422, 'La planilla debe estar en estado aprobada para poder ser pagada.');
            }

            $bankAccount = BankAccount::where('id', $bankAccountId)
                ->where('tenant_id', $tenantId)
                ->lockForUpdate()
                ->firstOrFail();

            $totalNet = (float) $payroll->total_net;

            // Descontar saldo bancario
            $bankAccount->current_balance = (float) $bankAccount->current_balance - $totalNet;
            $bankAccount->save();

            // Generar egreso en flujo de tesorería
            CashFlowTransaction::create([
                'tenant_id' => $tenantId,
                'bank_account_id' => $bankAccount->id,
                'type' => 'expense',
                'amount' => $totalNet,
                'currency' => $bankAccount->currency,
                'payment_method' => 'transfer',
                'category' => 'payroll',
                'description' => "Liquidación de Nómina {$payroll->payroll_code} ({$payroll->period_start->format('d/m/Y')} al {$payroll->period_end->format('d/m/Y')})",
                'transaction_date' => Carbon::now(),
                'created_by' => $userId,
            ]);

            $payroll->status = 'paid';
            $payroll->paid_at = Carbon::now();
            $payroll->bank_account_id = $bankAccount->id;
            $payroll->save();

            return $payroll;
        });
    }

    /**
     * Registrar marcaje de asistencia de colaborador.
     */
    public function recordAttendance(string $tenantId, array $data): Attendance
    {
        $employee = Employee::where('id', $data['employee_id'])
            ->where('tenant_id', $tenantId)
            ->firstOrFail();

        return Attendance::updateOrCreate(
            [
                'tenant_id' => $tenantId,
                'employee_id' => $employee->id,
                'date' => $data['date'],
            ],
            [
                'check_in' => $data['check_in'] ?? null,
                'check_out' => $data['check_out'] ?? null,
                'status' => $data['status'] ?? 'present',
                'notes' => $data['notes'] ?? null,
            ]
        );
    }

    /**
     * Resumen de Recursos Humanos.
     */
    public function getHRSummary(string $tenantId): array
    {
        $activeEmployees = Employee::where('tenant_id', $tenantId)
            ->where('status', 'active')
            ->count();

        $totalSalaries = (float) Employee::where('tenant_id', $tenantId)
            ->where('status', 'active')
            ->sum('base_salary');

        $projectedIgss = round($totalSalaries * 0.0483, 2);

        $lastPayroll = Payroll::where('tenant_id', $tenantId)
            ->orderBy('period_end', 'desc')
            ->first();

        return [
            'active_employees' => $activeEmployees,
            'total_base_salaries' => $totalSalaries,
            'projected_monthly_igss' => $projectedIgss,
            'last_payroll_code' => $lastPayroll?->payroll_code ?? 'N/A',
            'last_payroll_net' => (float) ($lastPayroll?->total_net ?? 0),
        ];
    }
}

