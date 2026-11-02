<?php

namespace App\Modules\Crm\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Crm\Models\Customer;
use App\Modules\Crm\Requests\CreateCustomerRequest;
use App\Modules\Crm\Requests\UpdateCustomerRequest;
use App\Modules\Crm\Resources\CustomerResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Customer::with(['primaryContact', 'contacts'])
            ->orderBy('created_at', 'desc');

        // Search filter
        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('commercial_name', 'like', "%{$search}%")
                  ->orWhere('code', 'like', "%{$search}%")
                  ->orWhere('tax_id', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Status filter
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        // Type filter
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }

        $perPage = min((int) ($request->query('per_page', 20)), 100);
        $customers = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => CustomerResource::collection($customers->items()),
            'meta' => [
                'pagination' => [
                    'current_page' => $customers->currentPage(),
                    'per_page' => $customers->perPage(),
                    'total' => $customers->total(),
                    'last_page' => $customers->lastPage(),
                ]
            ]
        ]);
    }

    public function store(CreateCustomerRequest $request): JsonResponse
    {
        $customer = DB::transaction(function () use ($request) {
            $data = $request->validated();
            $contactsData = $data['contacts'] ?? [];
            unset($data['contacts']);

            // Auto-assigns tenant_id via BelongsToTenant trait
            $customer = Customer::create($data);

            if (!empty($contactsData)) {
                foreach ($contactsData as $contactItem) {
                    $customer->contacts()->create($contactItem);
                }
            }

            return $customer->load('contacts');
        });

        return response()->json([
            'success' => true,
            'message' => 'Cliente registrado exitosamente.',
            'data' => new CustomerResource($customer),
        ], 201);
    }

    public function show(Customer $customer): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => new CustomerResource($customer->load('contacts')),
        ]);
    }

    public function update(UpdateCustomerRequest $request, Customer $customer): JsonResponse
    {
        $customer->update($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Cliente actualizado exitosamente.',
            'data' => new CustomerResource($customer->fresh('contacts')),
        ]);
    }

    public function destroy(Customer $customer): JsonResponse
    {
        $customer->delete();

        return response()->json([
            'success' => true,
            'message' => 'Cliente eliminado correctamente.',
        ]);
    }
}

