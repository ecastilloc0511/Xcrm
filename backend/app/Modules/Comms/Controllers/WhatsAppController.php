<?php

namespace App\Modules\Comms\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Comms\Models\WhatsAppConversation;
use App\Modules\Comms\Models\WhatsAppMessage;
use App\Modules\Comms\Models\WhatsAppTemplate;
use App\Modules\Comms\Requests\SendWhatsAppMessageRequest;
use App\Modules\Comms\Requests\SendWhatsAppTemplateRequest;
use App\Modules\Comms\Requests\StoreWhatsAppTemplateRequest;
use App\Modules\Comms\Resources\WhatsAppConversationResource;
use App\Modules\Comms\Resources\WhatsAppMessageResource;
use App\Modules\Comms\Resources\WhatsAppTemplateResource;
use App\Modules\Comms\Services\WhatsAppService;
use App\Modules\Crm\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class WhatsAppController extends Controller
{
    public function __construct(
        protected WhatsAppService $whatsAppService
    ) {}

    /**
     * List all conversation threads.
     */
    public function conversations(Request $request): AnonymousResourceCollection
    {
        $query = WhatsAppConversation::with(['customer']);

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('contact_phone', 'like', "%{$search}%")
                  ->orWhere('contact_name', 'like', "%{$search}%");
            });
        }

        $conversations = $query->orderByDesc('last_message_at')->paginate(30);

        return WhatsAppConversationResource::collection($conversations);
    }

    /**
     * Retrieve messages for a specific conversation.
     */
    public function messages(string|int $conversationId): AnonymousResourceCollection
    {
        /** @var WhatsAppConversation $conversation */
        $conversation = WhatsAppConversation::findOrFail($conversationId);

        // Mark as read
        if ($conversation->unread_count > 0) {
            $conversation->update(['unread_count' => 0]);
        }

        $messages = WhatsAppMessage::with(['user'])
            ->where('conversation_id', $conversation->id)
            ->orderBy('created_at', 'asc')
            ->get();

        return WhatsAppMessageResource::collection($messages);
    }

    /**
     * Send a direct text message.
     */
    public function send(SendWhatsAppMessageRequest $request): JsonResponse
    {
        $tenant = TenantContext::getTenant();
        $customer = $request->customer_id
            ? Customer::findOrFail($request->customer_id)
            : null;

        $message = $this->whatsAppService->sendMessage(
            tenant: $tenant,
            phone: $request->phone,
            body: $request->body,
            customer: $customer,
            user: $request->user()
        );

        return (new WhatsAppMessageResource($message->load(['user'])))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Send an approved HSM template.
     */
    public function sendTemplate(SendWhatsAppTemplateRequest $request): JsonResponse
    {
        $tenant = TenantContext::getTenant();
        /** @var WhatsAppTemplate $template */
        $template = WhatsAppTemplate::findOrFail($request->template_id);
        $customer = $request->customer_id
            ? Customer::findOrFail($request->customer_id)
            : null;

        $message = $this->whatsAppService->sendTemplate(
            tenant: $tenant,
            phone: $request->phone,
            template: $template,
            params: $request->params ?? [],
            customer: $customer,
            user: $request->user()
        );

        return (new WhatsAppMessageResource($message->load(['user'])))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * List HSM templates.
     */
    public function templates(): AnonymousResourceCollection
    {
        $templates = WhatsAppTemplate::latest()->get();

        return WhatsAppTemplateResource::collection($templates);
    }

    /**
     * Create an HSM template.
     */
    public function storeTemplate(StoreWhatsAppTemplateRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['tenant_id'] = TenantContext::id();

        $template = WhatsAppTemplate::create($data);

        return (new WhatsAppTemplateResource($template))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Simulate an incoming message (webhook / simulator).
     */
    public function simulateInbound(Request $request): JsonResponse
    {
        $request->validate([
            'phone' => ['required', 'string'],
            'body' => ['required', 'string'],
            'contact_name' => ['nullable', 'string'],
        ]);

        $tenant = TenantContext::getTenant();

        $message = $this->whatsAppService->receiveInboundMessage(
            tenant: $tenant,
            phone: $request->phone,
            body: $request->body,
            contactName: $request->contact_name
        );

        return (new WhatsAppMessageResource($message))
            ->response()
            ->setStatusCode(201);
    }
}
