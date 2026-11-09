<?php

namespace App\Modules\Appointments\Controllers;

use App\Core\Models\Branch;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Appointments\Models\Appointment;
use App\Modules\Appointments\Requests\StoreAppointmentRequest;
use App\Modules\Appointments\Requests\UpdateAppointmentStatusRequest;
use App\Modules\Appointments\Resources\AppointmentResource;
use App\Modules\Appointments\Services\AppointmentService;
use App\Modules\Crm\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AppointmentController extends Controller
{
    public function __construct(
        protected AppointmentService $appointmentService
    ) {}

    /**
     * List appointments with optional date and branch filters.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Appointment::with(['customer', 'branch', 'specialist', 'service']);

        if ($branchId = $request->query('branch_id')) {
            $query->where('branch_id', $branchId);
        }

        if ($userId = $request->query('user_id')) {
            $query->where('user_id', $userId);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($startDate = $request->query('start_date')) {
            $query->where('start_time', '>=', $startDate);
        }

        if ($endDate = $request->query('end_date')) {
            $query->where('end_time', '<=', $endDate);
        }

        $appointments = $query->orderBy('start_time', 'asc')->paginate(50);

        return AppointmentResource::collection($appointments);
    }

    /**
     * Store a new appointment.
     */
    public function store(StoreAppointmentRequest $request): JsonResponse
    {
        $tenant = TenantContext::getTenant();
        $branch = Branch::findOrFail($request->branch_id);
        $customer = Customer::findOrFail($request->customer_id);

        $appointment = $this->appointmentService->schedule(
            tenant: $tenant,
            branch: $branch,
            customer: $customer,
            data: $request->validated(),
            creator: $request->user()
        );

        return (new AppointmentResource($appointment->load(['customer', 'branch', 'specialist', 'service'])))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Display a specific appointment.
     */
    public function show(string|int $id): AppointmentResource
    {
        $appointment = Appointment::with(['customer', 'branch', 'specialist', 'service'])->findOrFail($id);

        return new AppointmentResource($appointment);
    }

    /**
     * Update appointment status.
     */
    public function updateStatus(UpdateAppointmentStatusRequest $request, string|int $id): JsonResponse
    {
        /** @var Appointment $appointment */
        $appointment = Appointment::findOrFail($id);

        $updated = $this->appointmentService->updateStatus(
            appointment: $appointment,
            status: $request->status,
            cancellationReason: $request->cancellation_reason
        );

        return response()->json([
            'message' => 'Estado de cita actualizado exitosamente.',
            'data' => new AppointmentResource($updated->load(['customer', 'branch', 'specialist', 'service'])),
        ]);
    }

    /**
     * Dispatch WhatsApp reminder for this appointment.
     */
    public function sendReminder(string|int $id): JsonResponse
    {
        /** @var Appointment $appointment */
        $appointment = Appointment::with(['customer', 'branch'])->findOrFail($id);

        $sent = $this->appointmentService->sendWhatsAppReminder($appointment);

        return response()->json([
            'success' => $sent,
            'message' => $sent
                ? 'Recordatorio de WhatsApp enviado exitosamente al cliente.'
                : 'No se pudo enviar el recordatorio (verifique que el cliente tenga número de teléfono válido).',
        ]);
    }
}

