<?php

namespace App\Modules\Crm\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Crm\Models\Activity;
use App\Modules\Crm\Requests\CreateActivityRequest;
use App\Modules\Crm\Requests\UpdateActivityRequest;
use App\Modules\Crm\Resources\ActivityResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ActivityController extends Controller
{
    /**
     * Display a listing of activities.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Activity::with(['customer', 'lead', 'opportunity', 'assignedUser']);

        if ($request->filled('type')) {
            $query->where('type', $request->query('type'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('priority')) {
            $query->where('priority', $request->query('priority'));
        }

        if ($request->filled('customer_id')) {
            $query->where('customer_id', $request->query('customer_id'));
        }

        if ($request->filled('lead_id')) {
            $query->where('lead_id', $request->query('lead_id'));
        }

        if ($request->filled('opportunity_id')) {
            $query->where('opportunity_id', $request->query('opportunity_id'));
        }

        if ($request->filled('search')) {
            $search = $request->query('search');
            $query->where('subject', 'like', "%{$search}%");
        }

        $perPage = min(max((int) $request->query('per_page', 20), 5), 100);
        $activities = $query->orderBy('due_date', 'asc')->paginate($perPage);

        return ActivityResource::collection($activities);
    }

    /**
     * Store a newly created activity.
     */
    public function store(CreateActivityRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['tenant_id'] = TenantContext::id();

        $activity = Activity::create($data);
        $activity->load(['customer', 'lead', 'opportunity', 'assignedUser']);

        return (new ActivityResource($activity))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Display the specified activity.
     */
    public function show(string $id): ActivityResource
    {
        $activity = Activity::with(['customer', 'lead', 'opportunity', 'assignedUser'])
            ->findOrFail($id);

        return new ActivityResource($activity);
    }

    /**
     * Update the specified activity.
     */
    public function update(UpdateActivityRequest $request, string $id): ActivityResource
    {
        $activity = Activity::findOrFail($id);
        $activity->update($request->validated());
        $activity->load(['customer', 'lead', 'opportunity', 'assignedUser']);

        return new ActivityResource($activity);
    }

    /**
     * Remove the specified activity.
     */
    public function destroy(string $id): JsonResponse
    {
        $activity = Activity::findOrFail($id);
        $activity->delete();

        return response()->json([
            'message' => 'Actividad eliminada correctamente.'
        ]);
    }

    /**
     * Mark activity as completed.
     */
    public function complete(Request $request, string $id): ActivityResource
    {
        $activity = Activity::findOrFail($id);
        $activity->markAsCompleted($request->input('result'));
        $activity->load(['customer', 'lead', 'opportunity', 'assignedUser']);

        return new ActivityResource($activity);
    }
}

