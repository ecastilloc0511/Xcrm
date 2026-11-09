<?php

namespace App\Modules\Appointments\Services;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Models\User;
use App\Modules\Appointments\Models\Appointment;
use App\Modules\Comms\Services\WhatsAppService;
use App\Modules\Crm\Models\Customer;
use App\Modules\Inventory\Models\Product;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class AppointmentService
{
    public function __construct(
        protected ?WhatsAppService $whatsAppService = null
    ) {}

    /**
     * Schedule a new appointment with overlap detection.
     */
    public function schedule(
        Tenant $tenant,
        Branch $branch,
        Customer $customer,
        array $data,
        ?User $creator = null
    ): Appointment {
        if ($branch->tenant_id !== $tenant->id) {
            throw new InvalidArgumentException('La sucursal no pertenece a la empresa actual.');
        }

        if ($customer->tenant_id !== $tenant->id) {
            throw new InvalidArgumentException('El cliente no pertenece a la empresa actual (Tenant Isolation Violation).');
        }

        $startTime = Carbon::parse($data['start_time']);
        $endTime = isset($data['end_time'])
            ? Carbon::parse($data['end_time'])
            : $startTime->copy()->addMinutes(45);

        if ($endTime->lessThanOrEqualTo($startTime)) {
            throw new InvalidArgumentException('La hora de fin debe ser posterior a la hora de inicio.');
        }

        // Check specialist calendar overlap
        if (!empty($data['user_id'])) {
            $overlap = Appointment::where('tenant_id', $tenant->id)
                ->where('user_id', $data['user_id'])
                ->where('status', '!=', 'cancelled')
                ->where(function ($q) use ($startTime, $endTime) {
                    $q->where(function ($sub) use ($startTime, $endTime) {
                        $sub->where('start_time', '<', $endTime)
                            ->where('end_time', '>', $startTime);
                    });
                })
                ->exists();

            if ($overlap) {
                throw new InvalidArgumentException('El profesional seleccionado ya cuenta con una cita en ese rango de horario.');
            }
        }

        // Fetch price from service product if available
        $price = $data['price'] ?? 0;
        if (!empty($data['product_id']) && $price == 0) {
            $product = Product::where('id', $data['product_id'])->where('tenant_id', $tenant->id)->first();
            if ($product) {
                $price = $product->sale_price;
            }
        }

        return DB::transaction(function () use ($tenant, $branch, $customer, $data, $startTime, $endTime, $price) {
            return Appointment::create([
                'tenant_id' => $tenant->id,
                'branch_id' => $branch->id,
                'customer_id' => $customer->id,
                'user_id' => $data['user_id'] ?? null,
                'product_id' => $data['product_id'] ?? null,
                'title' => $data['title'],
                'start_time' => $startTime,
                'end_time' => $endTime,
                'status' => $data['status'] ?? 'scheduled',
                'price' => $price,
                'notes' => $data['notes'] ?? null,
            ]);
        });
    }

    /**
     * Update appointment status workflow.
     */
    public function updateStatus(
        Appointment $appointment,
        string $status,
        ?string $cancellationReason = null
    ): Appointment {
        $update = ['status' => $status];
        if ($status === 'cancelled' && $cancellationReason) {
            $update['cancellation_reason'] = $cancellationReason;
        }

        $appointment->update($update);

        return $appointment;
    }

    /**
     * Dispatch WhatsApp appointment reminder to the customer.
     */
    public function sendWhatsAppReminder(Appointment $appointment): bool
    {
        $customer = $appointment->customer;
        if (!$customer || empty($customer->phone) || !$this->whatsAppService) {
            return false;
        }

        $branchName = $appointment->branch?->name ?? 'nuestra sede';
        $dateFormatted = $appointment->start_time->format('d/m/Y \a \l\a\s H:i');
        $message = "Hola {$customer->name}, le recordamos su cita '{$appointment->title}' agendada para el {$dateFormatted} en {$branchName}. ¡Le esperamos!";

        $this->whatsAppService->sendMessage(
            tenant: $appointment->tenant ?? \App\Core\TenantContext::getTenant(),
            phone: $customer->phone,
            body: $message,
            customer: $customer
        );

        $appointment->update(['reminder_sent_at' => now()]);

        return true;
    }
}

