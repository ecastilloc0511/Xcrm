<?php

namespace App\Modules\Crm\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Crm\Models\Pipeline;
use App\Modules\Crm\Resources\PipelineResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PipelineController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $pipelines = Pipeline::with('stages')->orderBy('is_default', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => PipelineResource::collection($pipelines),
        ]);
    }
}

