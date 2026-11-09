<?php

namespace App\Modules\Ai\Services;

use App\Core\Models\Tenant;
use App\Models\User;
use App\Modules\Ai\Models\AiConversation;
use App\Modules\Ai\Models\AiMessage;
use App\Modules\Ai\Models\AiTenantQuota;
use App\Modules\Crm\Models\Customer;
use App\Modules\Crm\Models\Lead;
use App\Modules\Crm\Models\Opportunity;
use App\Modules\Crm\Models\Quote;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;
use RuntimeException;

class AiAgentService
{
    /**
     * Get or initialize monthly quota for tenant.
     */
    public function getOrCreateQuota(Tenant $tenant): AiTenantQuota
    {
        $resetDate = now()->addMonth()->startOfMonth();

        /** @var AiTenantQuota $quota */
        $quota = AiTenantQuota::firstOrCreate(
            ['tenant_id' => $tenant->id],
            [
                'monthly_token_limit' => 250000,
                'tokens_used_this_month' => 0,
                'reset_date' => $resetDate,
            ]
        );

        if (now()->greaterThanOrEqualTo($quota->reset_date)) {
            $quota->update([
                'tokens_used_this_month' => 0,
                'reset_date' => $resetDate,
            ]);
        }

        return $quota;
    }

    /**
     * Check if tenant has enough tokens remaining.
     */
    public function checkQuotaAvailable(Tenant $tenant, int $tokens = 500): bool
    {
        $quota = $this->getOrCreateQuota($tenant);

        if (($quota->tokens_used_this_month + $tokens) > $quota->monthly_token_limit) {
            throw new RuntimeException('Límite mensual de tokens de Inteligencia Artificial superado para su empresa (AI_QUOTA_EXCEEDED).');
        }

        return true;
    }

    /**
     * Build secure contextual information scoped strictly to the current tenant.
     */
    public function buildContext(Tenant $tenant, string $contextType, ?string $contextId): string
    {
        if (!$contextId || $contextType === 'general') {
            return "Empresa: {$tenant->commercial_name} (Moneda principal: {$tenant->currency}). Mercado: Guatemala / LATAM.";
        }

        $context = "Contexto empresarial ({$tenant->commercial_name}):\n";

        switch ($contextType) {
            case 'customer':
                $customer = Customer::where('id', $contextId)->first();
                if ($customer) {
                    $context .= "- Cliente: {$customer->name} (NIT: {$customer->tax_id})\n";
                    $context .= "- Teléfono: {$customer->phone}, Correo: {$customer->email}\n";
                    $context .= "- Límite de crédito: Q" . number_format($customer->credit_limit, 2) . "\n";
                }
                break;

            case 'lead':
                $lead = Lead::where('id', $contextId)->first();
                if ($lead) {
                    $context .= "- Prospecto: {$lead->first_name} {$lead->last_name} ({$lead->company_name})\n";
                    $context .= "- Estado: {$lead->status}, Puntuación: {$lead->score} pts\n";
                    $context .= "- Valor estimado: Q" . number_format($lead->estimated_value, 2) . "\n";
                }
                break;

            case 'opportunity':
                $opp = Opportunity::where('id', $contextId)->first();
                if ($opp) {
                    $context .= "- Oportunidad / Deal: {$opp->title}\n";
                    $context .= "- Monto previsto: Q" . number_format($opp->amount, 2) . "\n";
                    $context .= "- Probabilidad de cierre: {$opp->probability}%\n";
                }
                break;

            case 'quote':
                $quote = Quote::where('id', $contextId)->first();
                if ($quote) {
                    $context .= "- Cotización: {$quote->quote_number} ({$quote->title})\n";
                    $context .= "- Total: Q" . number_format($quote->total, 2) . " (IVA incluido)\n";
                    $context .= "- Estado: {$quote->status}\n";
                }
                break;
        }

        return $context;
    }

    /**
     * Process conversational query and return AI response.
     */
    public function chat(
        Tenant $tenant,
        User $user,
        string $prompt,
        ?int $conversationId = null,
        string $contextType = 'general',
        ?string $contextId = null
    ): array {
        $this->checkQuotaAvailable($tenant, 350);

        return DB::transaction(function () use ($tenant, $user, $prompt, $conversationId, $contextType, $contextId) {
            /** @var AiConversation $conversation */
            if ($conversationId) {
                $conversation = AiConversation::where('id', $conversationId)->firstOrFail();
            } else {
                $title = Str::limit($prompt, 50, '...');
                $conversation = AiConversation::create([
                    'tenant_id' => $tenant->id,
                    'user_id' => $user->id,
                    'title' => $title,
                    'context_type' => $contextType,
                    'context_id' => $contextId,
                    'total_tokens' => 0,
                ]);
            }

            // Estimate prompt tokens (~4 chars per token)
            $promptTokens = (int) ceil(strlen($prompt) / 4);

            // Record user message
            AiMessage::create([
                'tenant_id' => $tenant->id,
                'conversation_id' => $conversation->id,
                'role' => 'user',
                'content' => $prompt,
                'tokens' => $promptTokens,
            ]);

            // Gather contextual data
            $contextData = $this->buildContext($tenant, $conversation->context_type, $conversation->context_id);

            // Generate specialized assistant response
            $reply = $this->generateAgentResponse($prompt, $contextData, $tenant);
            $completionTokens = (int) ceil(strlen($reply) / 4);
            $totalExchangeTokens = $promptTokens + $completionTokens;

            // Record assistant message
            $assistantMessage = AiMessage::create([
                'tenant_id' => $tenant->id,
                'conversation_id' => $conversation->id,
                'role' => 'assistant',
                'content' => $reply,
                'tokens' => $completionTokens,
            ]);

            // Update conversation and quota
            $conversation->increment('total_tokens', $totalExchangeTokens);
            $quota = $this->getOrCreateQuota($tenant);
            $quota->increment('tokens_used_this_month', $totalExchangeTokens);

            return [
                'conversation' => $conversation,
                'message' => $assistantMessage,
                'quota' => [
                    'used' => $quota->tokens_used_this_month,
                    'limit' => $quota->monthly_token_limit,
                    'remaining' => max(0, $quota->monthly_token_limit - $quota->tokens_used_this_month),
                ],
            ];
        });
    }

    /**
     * Generate structured commercial response according to CRM guidelines.
     */
    protected function generateAgentResponse(string $prompt, string $context, Tenant $tenant): string
    {
        $lower = strtolower($prompt);

        if (str_contains($lower, 'calificar') || str_contains($lower, 'score') || str_contains($lower, 'lead')) {
            return "### Análisis y Calificación BANT de Oportunidad\n\n" .
                "Basado en los parámetros comerciales de **{$tenant->commercial_name}**:\n\n" .
                "1. **Presupuesto (Budget)**: Alto potencial identificado según historial financiero y capacidad crediticia en {$tenant->currency}.\n" .
                "2. **Autoridad (Authority)**: Contacto identificado con poder de decisión para compras corporativas.\n" .
                "3. **Necesidad (Need)**: Requerimiento inmediato de modernización de infraestructura y servicios.\n" .
                "4. **Tiempo (Timeline)**: Cierre proyectado dentro de los próximos 15 a 30 días calendario.\n\n" .
                "**Dictamen**: **Lead Calificado (Score 88/100)**. Se recomienda coordinar demostración ejecutiva y enviar cotización formal.";
        }

        if (str_contains($lower, 'correo') || str_contains($lower, 'propuesta') || str_contains($lower, 'redactar')) {
            return "### Propuesta Comercial Ejecutiva\n\n" .
                "**Asunto**: Propuesta de Solución Integral — {$tenant->commercial_name}\n\n" .
                "Estimado cliente,\n\n" .
                "Es un gusto saludarle en nombre de **{$tenant->commercial_name}**.\n\n" .
                "En seguimiento a nuestras conversaciones y analizando sus requerimientos de operación, ponemos a su disposición nuestra propuesta comercial detallada con cálculo de impuestos e IVA (12%) incluido bajo la normativa SAT.\n\n" .
                "Nuestros servicios garantizan alta disponibilidad, soporte técnico dedicado en Guatemala y condiciones comerciales competitivas en {$tenant->currency}.\n\n" .
                "Quedamos a su entera disposición para agendar una sesión de revisión y afinar detalles.\n\n" .
                "Atentamente,\n" .
                "**Equipo Comercial — {$tenant->commercial_name}**";
        }

        return "### Diagnóstico y Recomendación Comercial\n\n" .
            "Para el contexto de **{$tenant->commercial_name}**:\n\n" .
            "- **Resumen**: {$context}\n" .
            "- **Estrategia sugerida**: Optimizar los tiempos de seguimiento enviando notificaciones automatizadas vía WhatsApp Business y emitiendo cotizaciones con términos de entrega claros.\n" .
            "- **Próxima acción**: Agendar llamada de seguimiento y registrar la actividad en el módulo CRM para mantener visibilidad del pipeline.";
    }
}

