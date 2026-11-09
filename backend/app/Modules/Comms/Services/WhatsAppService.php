<?php

namespace App\Modules\Comms\Services;

use App\Core\Models\Tenant;
use App\Models\User;
use App\Modules\Comms\Models\WhatsAppConversation;
use App\Modules\Comms\Models\WhatsAppMessage;
use App\Modules\Comms\Models\WhatsAppTemplate;
use App\Modules\Crm\Models\Customer;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class WhatsAppService
{
    /**
     * Normalize international phone numbers (e.g. +502 5555-1234 -> +50255551234).
     */
    public function normalizePhone(string $phone): string
    {
        $clean = preg_replace('/[^\d+]/', '', $phone);
        if (!str_starts_with($clean, '+') && strlen($clean) === 8) {
            // Default to Guatemala country code +502 if 8 digits
            $clean = '+502' . $clean;
        }
        return $clean;
    }

    /**
     * Find or initialize a conversation thread.
     */
    public function getOrCreateConversation(
        Tenant $tenant,
        string $phone,
        ?Customer $customer = null,
        ?string $contactName = null
    ): WhatsAppConversation {
        $normalizedPhone = $this->normalizePhone($phone);

        if ($customer && $customer->tenant_id !== $tenant->id) {
            throw new InvalidArgumentException('El cliente no pertenece a la empresa actual (Tenant Isolation Violation).');
        }

        /** @var WhatsAppConversation $conversation */
        $conversation = WhatsAppConversation::firstOrCreate(
            [
                'tenant_id' => $tenant->id,
                'contact_phone' => $normalizedPhone,
            ],
            [
                'customer_id' => $customer?->id,
                'contact_name' => $contactName ?? $customer?->name ?? 'Contacto ' . $normalizedPhone,
                'unread_count' => 0,
                'status' => 'open',
            ]
        );

        if ($customer && !$conversation->customer_id) {
            $conversation->customer_id = $customer->id;
            $conversation->save();
        }

        return $conversation;
    }

    /**
     * Send an outbound text message to a customer or phone.
     */
    public function sendMessage(
        Tenant $tenant,
        string $phone,
        string $body,
        ?Customer $customer = null,
        ?User $user = null
    ): WhatsAppMessage {
        $conversation = $this->getOrCreateConversation($tenant, $phone, $customer);

        return DB::transaction(function () use ($tenant, $conversation, $body, $user) {
            $metaMessageId = 'wamid.' . Str::random(24);

            $message = WhatsAppMessage::create([
                'tenant_id' => $tenant->id,
                'conversation_id' => $conversation->id,
                'user_id' => $user?->id,
                'direction' => 'outbound',
                'message_type' => 'text',
                'body' => $body,
                'meta_message_id' => $metaMessageId,
                'status' => 'sent',
            ]);

            $conversation->update([
                'last_message_at' => now(),
                'last_message_preview' => Str::limit($body, 120),
            ]);

            return $message;
        });
    }

    /**
     * Send an approved HSM template message with variable substitution.
     */
    public function sendTemplate(
        Tenant $tenant,
        string $phone,
        WhatsAppTemplate $template,
        array $params = [],
        ?Customer $customer = null,
        ?User $user = null
    ): WhatsAppMessage {
        if ($template->tenant_id !== $tenant->id) {
            throw new InvalidArgumentException('La plantilla seleccionada no pertenece a la empresa actual.');
        }

        $body = $template->body_text;
        foreach ($params as $key => $val) {
            // Replace {{1}}, {{2}} or {{name}}
            $body = str_replace(["{{{$key}}}", '{{' . ($key + 1) . '}}'], (string) $val, $body);
        }

        $conversation = $this->getOrCreateConversation($tenant, $phone, $customer);

        return DB::transaction(function () use ($tenant, $conversation, $template, $body, $params, $user) {
            $metaMessageId = 'wamid.' . Str::random(24);

            $message = WhatsAppMessage::create([
                'tenant_id' => $tenant->id,
                'conversation_id' => $conversation->id,
                'user_id' => $user?->id,
                'direction' => 'outbound',
                'message_type' => 'template',
                'body' => $body,
                'meta_message_id' => $metaMessageId,
                'status' => 'sent',
                'metadata' => [
                    'template_id' => $template->id,
                    'template_name' => $template->name,
                    'params' => $params,
                ],
            ]);

            $conversation->update([
                'last_message_at' => now(),
                'last_message_preview' => Str::limit($body, 120),
            ]);

            return $message;
        });
    }

    /**
     * Process an inbound message received via webhook or manual inbound simulation.
     */
    public function receiveInboundMessage(
        Tenant $tenant,
        string $phone,
        string $body,
        ?string $contactName = null,
        ?string $metaMessageId = null
    ): WhatsAppMessage {
        $conversation = $this->getOrCreateConversation($tenant, $phone, null, $contactName);

        return DB::transaction(function () use ($tenant, $conversation, $body, $metaMessageId) {
            $message = WhatsAppMessage::create([
                'tenant_id' => $tenant->id,
                'conversation_id' => $conversation->id,
                'user_id' => null,
                'direction' => 'inbound',
                'message_type' => 'text',
                'body' => $body,
                'meta_message_id' => $metaMessageId ?? ('wamid.in.' . Str::random(24)),
                'status' => 'delivered',
            ]);

            $conversation->update([
                'last_message_at' => now(),
                'last_message_preview' => Str::limit($body, 120),
                'unread_count' => $conversation->unread_count + 1,
            ]);

            return $message;
        });
    }
}
