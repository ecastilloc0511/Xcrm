<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDemoRequestRequest;
use App\Models\DemoRequest;
use Illuminate\Http\JsonResponse;

class PublicDemoRequestController extends Controller
{
    public function store(StoreDemoRequestRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $demoRequest = DemoRequest::create([
            'name' => $validated['name'],
            'company_name' => $validated['company_name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'employees_range' => $validated['employees_range'] ?? null,
            'notes' => $validated['notes'] ?? null,
            'status' => 'pending',
            'ip_address' => $request->ip(),
            'user_agent' => substr((string)$request->userAgent(), 0, 255),
        ]);

        return response()->json([
            'success' => true,
            'message' => '¡Gracias por tu interés! Hemos recibido tu solicitud de demostración. Nuestro equipo se comunicará contigo a la brevedad.',
            'data' => [
                'id' => $demoRequest->id,
                'name' => $demoRequest->name,
                'company_name' => $demoRequest->company_name,
                'created_at' => $demoRequest->created_at,
            ],
        ], 201);
    }
}
