<?php

namespace App\Modules\Crm\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Crm\Models\Opportunity;
use App\Modules\Crm\Models\PipelineStage;
use App\Modules\Crm\Requests\CreateOpportunityRequest;
use App\Modules\Crm\Requests\UpdateOpportunityRequest;
use App\Modules\Crm\Resources\OpportunityResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class OpportunityController extends Controller
{
    /**
     * Display a listing of opportunities.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Opportunity::with(['customer', 'pipeline', 'stage', 'assignedUser', 'lead']);

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('pipeline_id')) {
            $query->where('pipeline_id', $request->query('pipeline_id'));
        }

        if ($request->filled('pipeline_stage_id')) {
            $query->where('pipeline_stage_id', $request->query('pipeline_stage_id'));
        }

        if ($request->filled('customer_id')) {
            $query->where('customer_id', $request->query('customer_id'));
        }

        if ($request->filled('currency')) {
            $query->where('currency', $request->query('currency'));
        }

        if ($request->filled('search')) {
            $search = $request->query('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('code', 'like', "%{$search}%");
            });
        }

        $perPage = min(max((int) $request->query('per_page', 15), 5), 100);
        $opportunities = $query->orderBy('created_at', 'desc')->paginate($perPage);

        return OpportunityResource::collection($opportunities);
    }

    /**
     * Store a newly created opportunity.
     */
    public function store(CreateOpportunityRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['tenant_id'] = TenantContext::id();

        // If probability is not explicitly passed, get it from the stage
        if (!isset($data['probability']) || $data['probability'] === null) {
            $stage = PipelineStage::find($data['pipeline_stage_id']);
            if ($stage) {
                $data['probability'] = $stage->probability;
            }
        }

        $opportunity = Opportunity::create($data);
        $opportunity->load(['customer', 'pipeline', 'stage', 'assignedUser']);

        return (new OpportunityResource($opportunity))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Display the specified opportunity.
     */
    public function show(string $id): OpportunityResource
    {
        $opportunity = Opportunity::with(['customer', 'pipeline', 'stage', 'assignedUser', 'lead'])
            ->findOrFail($id);

        return new OpportunityResource($opportunity);
    }

    /**
     * Update the specified opportunity.
     */
    public function update(UpdateOpportunityRequest $request, string $id): OpportunityResource
    {
        $opportunity = Opportunity::findOrFail($id);
        $opportunity->update($request->validated());
        $opportunity->load(['customer', 'pipeline', 'stage', 'assignedUser', 'lead']);

        return new OpportunityResource($opportunity);
    }

    /**
     * Remove the specified opportunity.
     */
    public function destroy(string $id): JsonResponse
    {
        $opportunity = Opportunity::findOrFail($id);
        $opportunity->delete();

        return response()->json([
            'message' => 'Oportunidad eliminada correctamente.'
        ]);
    }

    /**
     * Mark opportunity as won.
     */
    public function won(Request $request, string $id): OpportunityResource
    {
        $opportunity = Opportunity::findOrFail($id);
        $opportunity->markAsWon($request->input('notes'));
        $opportunity->load(['customer', 'pipeline', 'stage', 'assignedUser']);

        return new OpportunityResource($opportunity);
    }

    /**
     * Mark opportunity as lost.
     */
    public function lost(Request $request, string $id): OpportunityResource
    {
        $request->validate([
            'reason' => 'required|string|max:255',
            'notes' => 'nullable|string'
        ]);

        $opportunity = Opportunity::findOrFail($id);
        $opportunity->markAsLost($request->input('reason'), $request->input('notes'));
        $opportunity->load(['customer', 'pipeline', 'stage', 'assignedUser']);

        return new OpportunityResource($opportunity);
    }

    /**
     * Move opportunity to a different stage.
     */
    public function moveStage(Request $request, string $id): OpportunityResource
    {
        $tenantId = TenantContext::id();

        $request->validate([
            'pipeline_stage_id' => [
                'required',
                'uuid',
                'exists:pipeline_stages,id'
            ]
        ]);

        $stage = PipelineStage::where('tenant_id', $tenantId)
            ->where('id', $request->input('pipeline_stage_id'))
            ->firstOrFail();

        $opportunity = Opportunity::findOrFail($id);
        $opportunity->moveToStage($stage);
        $opportunity->load(['customer', 'pipeline', 'stage', 'assignedUser']);

        return new OpportunityResource($opportunity);
    }
}

