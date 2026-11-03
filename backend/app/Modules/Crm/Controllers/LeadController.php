<?php

namespace App\Modules\Crm\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Crm\Models\Lead;
use App\Modules\Crm\Requests\ConvertLeadRequest;
use App\Modules\Crm\Requests\CreateLeadRequest;
use App\Modules\Crm\Requests\UpdateLeadRequest;
use App\Modules\Crm\Resources\CustomerResource;
use App\Modules\Crm\Resources\LeadResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class LeadController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Lead::orderBy('created_at', 'desc');

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('first_name', 'like', "%{$search}%")
                  ->orWhere('last_name', 'like', "%{$search}%")
                  ->orWhere('company_name', 'like', "%{$search}%")
                  ->orWhere('code', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($rating = $request->query('rating')) {
            $query->where('rating', $rating);
        }

        if ($source = $request->query('source')) {
            $query->where('source', $source);
        }

        $perPage = min((int) ($request->query('per_page', 20)), 100);
        $leads = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => LeadResource::collection($leads->items()),
            'meta' => [
                'pagination' => [
                    'current_page' => $leads->currentPage(),
                    'per_page' => $leads->perPage(),
                    'total' => $leads->total(),
                    'last_page' => $leads->lastPage(),
                ]
            ]
        ]);
    }

    public function store(CreateLeadRequest $request): JsonResponse
    {
        $lead = Lead::create($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Prospecto registrado exitosamente.',
            'data' => new LeadResource($lead),
        ], 201);
    }

    public function show(Lead $lead): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => new LeadResource($lead),
        ]);
    }

    public function update(UpdateLeadRequest $request, Lead $lead): JsonResponse
    {
        $lead->update($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Prospecto actualizado exitosamente.',
            'data' => new LeadResource($lead->fresh()),
        ]);
    }

    public function destroy(Lead $lead): JsonResponse
    {
        $lead->delete();

        return response()->json([
            'success' => true,
            'message' => 'Prospecto eliminado correctamente.',
        ]);
    }

    public function convert(ConvertLeadRequest $request, Lead $lead): JsonResponse
    {
        try {
            $customer = $lead->convert($request->validated());

            return response()->json([
                'success' => true,
                'message' => "Prospecto '{$lead->code}' convertido exitosamente en el cliente '{$customer->name}'.",
                'data' => [
                    'lead' => new LeadResource($lead->fresh()),
                    'customer' => new CustomerResource($customer),
                ]
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'LEAD_CONVERSION_FAILED',
                    'message' => $e->getMessage(),
                ]
            ], 422);
        }
    }
}

