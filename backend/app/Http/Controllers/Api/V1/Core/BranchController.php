<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Core\Models\Branch;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Http\Requests\Core\CreateBranchRequest;
use App\Http\Resources\Core\BranchResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BranchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // Branch model automatically applies TenantScope via BelongsToTenant trait
        $branches = Branch::orderBy('is_main', 'desc')
            ->orderBy('name', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => BranchResource::collection($branches),
        ]);
    }

    public function store(CreateBranchRequest $request): JsonResponse
    {
        // Branch creation automatically assigns tenant_id from TenantContext
        $branch = Branch::create($request->validated());

        return response()->json([
            'success' => true,
            'data' => new BranchResource($branch),
        ], 201);
    }
}

