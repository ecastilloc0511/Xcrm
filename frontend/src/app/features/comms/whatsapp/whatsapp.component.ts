import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { WhatsAppService } from '../../../core/services/whatsapp.service';
import { CustomerService } from '../../../core/services/customer.service';
import {
  WhatsAppConversation,
  WhatsAppMessage,
  WhatsAppTemplate,
} from '../../../core/models/whatsapp.model';
import { Customer } from '../../../core/models/customer.model';

@Component({
  selector: 'app-whatsapp',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="h-[calc(100vh-8.5rem)] max-w-7xl mx-auto flex flex-col space-y-3">
      <!-- Top Bar / Breadcrumb & Actions -->
      <div class="flex items-center justify-between shrink-0">
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-xl font-bold text-slate-100 tracking-tight">Comunicaciones & WhatsApp Business</h1>
            <span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#0A2E1D] text-[#34D399] border border-[#14532D]">
              Cloud API Oficial
            </span>
          </div>
          <p class="text-xs text-[#8C9BBF] mt-0.5">
            Bandeja unificada omnicanal, envío de plantillas HSM certificadas y sincronización automática con clientes.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button
            (click)="showTemplateModal.set(true)"
            class="px-3.5 py-1.5 rounded-lg bg-[#131B36] hover:bg-[#1C284C] text-[#38BDF8] border border-[#1E293B] text-xs font-medium transition cursor-pointer flex items-center gap-1.5"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            Plantillas HSM
          </button>

          <button
            (click)="openNewChatModal()"
            class="px-4 py-1.5 rounded-lg bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
            </svg>
            Nuevo Mensaje
          </button>
        </div>
      </div>

      <!-- Main Chat Container (Split-Pane) -->
      <div class="flex-1 bg-[#0B1021] border border-[#172347] rounded-xl overflow-hidden flex shadow-sm min-h-0">
        <!-- LEFT PANEL: Conversation Thread List -->
        <div class="w-80 border-r border-[#172347] flex flex-col shrink-0 bg-[#070B1A]">
          <!-- Search Header -->
          <div class="p-3 border-b border-[#172347] shrink-0">
            <div class="relative">
              <svg class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#627096]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
              </svg>
              <input
                type="text"
                [(ngModel)]="searchQuery"
                (ngModelChange)="loadConversations()"
                placeholder="Buscar conversación o teléfono..."
                class="w-full pl-8 pr-3 py-1.5 bg-[#0B1021] border border-[#1E293B] rounded-lg text-xs text-white placeholder-[#627096] focus:outline-hidden focus:border-[#2B7BFF]"
              />
            </div>
          </div>

          <!-- Conversations list scrollable -->
          <div class="flex-1 overflow-y-auto divide-y divide-[#172347]/60">
            @if (loadingConversations()) {
              <div class="p-6 text-center text-xs text-[#8C9BBF]">
                Cargando conversaciones...
              </div>
            } @else if (conversations().length === 0) {
              <div class="p-6 text-center text-xs text-[#8C9BBF]">
                No hay conversaciones activas. Inicia una con el botón "Nuevo Mensaje".
              </div>
            } @else {
              @for (conv of conversations(); track conv.id) {
                <div
                  (click)="selectConversation(conv)"
                  [class.bg-[#131B36]]="selectedConversation()?.id === conv.id"
                  [class.hover:bg-[#0F172A]]="selectedConversation()?.id !== conv.id"
                  class="p-3.5 cursor-pointer transition flex items-start gap-3"
                >
                  <!-- Avatar circle -->
                  <div class="w-9 h-9 rounded-full bg-[#172347] text-[#38BDF8] font-bold text-xs flex items-center justify-center shrink-0">
                    {{ (conv.contact_name || conv.contact_phone).substring(0, 2).toUpperCase() }}
                  </div>

                  <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between gap-1">
                      <div class="text-xs font-semibold text-white truncate">
                        {{ conv.contact_name || conv.contact_phone }}
                      </div>
                      <span class="text-[10px] text-[#627096] font-mono shrink-0">
                        {{ conv.last_message_at | date:'HH:mm' }}
                      </span>
                    </div>

                    <div class="text-[11px] text-[#8C9BBF] truncate mt-0.5">
                      {{ conv.last_message_preview || 'Sin mensajes aún' }}
                    </div>

                    @if (conv.customer_name) {
                      <div class="mt-1 flex items-center gap-1.5">
                        <span class="text-[9px] px-1.5 py-0.2 rounded bg-[#102A43] text-[#38BDF8] font-medium truncate">
                          {{ conv.customer_name }}
                        </span>
                      </div>
                    }
                  </div>

                  @if (conv.unread_count > 0) {
                    <span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#2B7BFF] text-white shrink-0">
                      {{ conv.unread_count }}
                    </span>
                  }
                </div>
              }
            }
          </div>
        </div>

        <!-- RIGHT PANEL: Active Chat Thread -->
        <div class="flex-1 flex flex-col bg-[#0B1021]">
          @if (!selectedConversation()) {
            <div class="flex-1 flex flex-col items-center justify-center text-center p-6 text-[#8C9BBF]">
              <div class="w-16 h-16 rounded-2xl bg-[#070B1A] border border-[#172347] flex items-center justify-center text-[#2B7BFF] mb-3">
                <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                </svg>
              </div>
              <h3 class="text-sm font-semibold text-white">Selecciona una conversación</h3>
              <p class="text-xs max-w-sm mt-1">
                Elige un contacto del panel izquierdo o envía un nuevo mensaje para iniciar una interacción comercial.
              </p>
            </div>
          } @else {
            <!-- Chat Header -->
            <div class="p-3.5 border-b border-[#172347] bg-[#070B1A] flex items-center justify-between shrink-0">
              <div class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-full bg-[#172347] text-[#38BDF8] font-bold text-xs flex items-center justify-center shrink-0">
                  {{ (selectedConversation()?.contact_name || selectedConversation()?.contact_phone)?.substring(0, 2)?.toUpperCase() }}
                </div>
                <div>
                  <div class="text-xs font-bold text-white flex items-center gap-2">
                    <span>{{ selectedConversation()?.contact_name || selectedConversation()?.contact_phone }}</span>
                    @if (selectedConversation()?.customer_name) {
                      <span class="text-[10px] font-normal px-2 py-0.5 rounded bg-[#102A43] text-[#38BDF8]">
                        Cliente: {{ selectedConversation()?.customer_name }}
                      </span>
                    }
                  </div>
                  <div class="text-[10px] text-[#8C9BBF] font-mono mt-0.5">
                    WhatsApp: {{ selectedConversation()?.contact_phone }}
                  </div>
                </div>
              </div>

              <!-- Quick simulator action for test -->
              <div class="flex items-center gap-2">
                <button
                  (click)="simulateCustomerReply()"
                  title="Simula un mensaje entrante de este cliente para probar el flujo"
                  class="px-2.5 py-1 rounded bg-[#131B36] hover:bg-[#1C284C] text-[#38BDF8] border border-[#1E293B] text-[11px] font-medium transition cursor-pointer"
                >
                  Simular Respuesta Entrante
                </button>
              </div>
            </div>

            <!-- Messages Thread Area -->
            <div class="flex-1 overflow-y-auto p-4 space-y-3">
              @if (loadingMessages()) {
                <div class="text-center py-12 text-xs text-[#8C9BBF]">Cargando mensajes...</div>
              } @else if (messages().length === 0) {
                <div class="text-center py-12 text-xs text-[#8C9BBF]">No hay mensajes en este chat. Escribe el primero abajo.</div>
              } @else {
                @for (msg of messages(); track msg.id) {
                  <div
                    class="flex flex-col"
                    [class.items-end]="msg.direction === 'outbound'"
                    [class.items-start]="msg.direction === 'inbound'"
                  >
                    <div
                      class="max-w-[70%] rounded-2xl px-4 py-2.5 text-xs shadow-xs"
                      [class.bg-[#1E3A8A]]="msg.direction === 'outbound'"
                      [class.text-white]="msg.direction === 'outbound'"
                      [class.rounded-br-xs]="msg.direction === 'outbound'"
                      [class.bg-[#131B36]]="msg.direction === 'inbound'"
                      [class.text-[#E2E8F0]]="msg.direction === 'inbound'"
                      [class.rounded-bl-xs]="msg.direction === 'inbound'"
                    >
                      @if (msg.message_type === 'template') {
                        <div class="text-[10px] font-bold uppercase tracking-wider text-[#93C5FD] mb-1 flex items-center gap-1">
                          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                          </svg>
                          Plantilla HSM Aprobada
                        </div>
                      }

                      <p class="whitespace-pre-wrap leading-relaxed">{{ msg.body }}</p>

                      <div class="mt-1 flex items-center justify-end gap-1.5 text-[9px] text-[#B8C2DA] font-mono">
                        <span>{{ msg.created_at | date:'HH:mm' }}</span>
                        @if (msg.direction === 'outbound') {
                          <span>✓✓</span>
                        }
                      </div>
                    </div>
                  </div>
                }
              }
            </div>

            <!-- Message Input Footer -->
            <div class="p-3 border-t border-[#172347] bg-[#070B1A] shrink-0">
              <form (ngSubmit)="sendDirectMessage()" class="flex items-center gap-2">
                <input
                  type="text"
                  [(ngModel)]="newMessageText"
                  name="message"
                  placeholder="Escribe un mensaje de WhatsApp para el cliente..."
                  class="flex-1 px-3.5 py-2.5 bg-[#0B1021] border border-[#1E293B] rounded-xl text-xs text-white placeholder-[#627096] focus:outline-hidden focus:border-[#2B7BFF]"
                />
                <button
                  type="submit"
                  [disabled]="!newMessageText.trim() || sendingMessage()"
                  class="px-4 py-2.5 rounded-xl bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  <span>Enviar</span>
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
                  </svg>
                </button>
              </form>
            </div>
          }
        </div>
      </div>

      <!-- MODAL: NUEVO MENSAJE / NUEVA CONVERSACIÓN -->
      @if (showNewChatModal()) {
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-[#0B1021] border border-[#172347] rounded-xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[#172347] pb-3">
              <h2 class="text-sm font-bold text-white uppercase tracking-wider">Iniciar Conversación WhatsApp</h2>
              <button (click)="showNewChatModal.set(false)" class="text-[#8C9BBF] hover:text-white cursor-pointer font-bold text-lg">&times;</button>
            </div>

            <form [formGroup]="newChatForm" (ngSubmit)="onStartNewChat()" class="space-y-4">
              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Vincular Cliente (Opcional)</label>
                <select
                  formControlName="customer_id"
                  (change)="onCustomerSelected($event)"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                >
                  <option [value]="null">Contacto independiente / nuevo</option>
                  @for (c of customers(); track c.id) {
                    <option [value]="c.id">{{ c.name }} ({{ c.phone || 'Sin tel' }})</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Número de WhatsApp (con código de país) *</label>
                <input
                  type="text"
                  formControlName="phone"
                  placeholder="ej. +502 5555 1234"
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white font-mono focus:outline-hidden focus:border-[#2B7BFF]"
                />
              </div>

              <div>
                <label class="block text-[11px] font-medium text-[#8C9BBF] mb-1">Primer Mensaje *</label>
                <textarea
                  formControlName="body"
                  rows="3"
                  placeholder="Escribe el mensaje inicial..."
                  class="w-full px-3 py-2 bg-[#070B1A] border border-[#1E293B] rounded-lg text-xs text-white focus:outline-hidden focus:border-[#2B7BFF]"
                ></textarea>
              </div>

              <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-[#172347]">
                <button
                  type="button"
                  (click)="showNewChatModal.set(false)"
                  class="px-4 py-2 rounded-lg bg-[#131B36] text-[#B8C2DA] text-xs font-semibold hover:bg-[#1C284C] transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  [disabled]="newChatForm.invalid || sendingMessage()"
                  class="px-4 py-2 rounded-lg bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  {{ sendingMessage() ? 'Enviando...' : 'Iniciar Conversación' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- MODAL: PLANTILLAS HSM -->
      @if (showTemplateModal()) {
        <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-[#0B1021] border border-[#172347] rounded-xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div class="flex items-center justify-between border-b border-[#172347] pb-3 shrink-0">
              <h2 class="text-sm font-bold text-white uppercase tracking-wider">Plantillas Oficiales HSM Meta</h2>
              <button (click)="showTemplateModal.set(false)" class="text-[#8C9BBF] hover:text-white cursor-pointer font-bold text-lg">&times;</button>
            </div>

            <div class="flex-1 overflow-y-auto space-y-3">
              @if (templates().length === 0) {
                <div class="text-center py-8 text-xs text-[#8C9BBF]">
                  No hay plantillas HSM registradas. Se pueden cargar desde la consola de Meta Business.
                </div>
              } @else {
                @for (tpl of templates(); track tpl.id) {
                  <div class="bg-[#070B1A] border border-[#172347] rounded-xl p-4 space-y-2">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2">
                        <span class="text-xs font-bold text-white font-mono">{{ tpl.name }}</span>
                        <span class="text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#102A43] text-[#38BDF8]">
                          {{ tpl.category }}
                        </span>
                      </div>
                      <span class="text-[10px] font-semibold text-emerald-400">APROBADA</span>
                    </div>

                    <p class="text-xs text-[#B8C2DA] bg-[#0B1021] p-3 rounded-lg border border-[#1E293B] font-mono leading-relaxed">
                      {{ tpl.body_text }}
                    </p>
                  </div>
                }
              }
            </div>

            <div class="flex items-center justify-end pt-3 border-t border-[#172347] shrink-0">
              <button
                (click)="showTemplateModal.set(false)"
                class="px-4 py-2 rounded-lg bg-[#131B36] text-[#B8C2DA] text-xs font-semibold hover:bg-[#1C284C] transition cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class WhatsAppComponent implements OnInit {
  private readonly whatsAppService = inject(WhatsAppService);
  private readonly customerService = inject(CustomerService);
  private readonly fb = inject(FormBuilder);

  readonly conversations = signal<WhatsAppConversation[]>([]);
  readonly messages = signal<WhatsAppMessage[]>([]);
  readonly templates = signal<WhatsAppTemplate[]>([]);
  readonly customers = signal<Customer[]>([]);

  readonly selectedConversation = signal<WhatsAppConversation | null>(null);
  readonly loadingConversations = signal(false);
  readonly loadingMessages = signal(false);
  readonly sendingMessage = signal(false);

  readonly showNewChatModal = signal(false);
  readonly showTemplateModal = signal(false);

  searchQuery = '';
  newMessageText = '';

  readonly newChatForm = this.fb.group({
    customer_id: [null as string | null],
    phone: ['', [Validators.required, Validators.maxLength(30)]],
    body: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  ngOnInit(): void {
    this.loadConversations();
    this.loadTemplates();
    this.loadCustomers();
  }

  loadConversations(): void {
    this.loadingConversations.set(true);
    this.whatsAppService.getConversations(this.searchQuery).subscribe({
      next: (res) => {
        this.loadingConversations.set(false);
        this.conversations.set(res.data || []);
      },
      error: () => this.loadingConversations.set(false),
    });
  }

  loadTemplates(): void {
    this.whatsAppService.getTemplates().subscribe({
      next: (res) => this.templates.set(res.data || []),
      error: () => {},
    });
  }

  loadCustomers(): void {
    this.customerService.getCustomers({ per_page: 100 }).subscribe({
      next: (res) => this.customers.set(res.data || []),
      error: () => {},
    });
  }

  selectConversation(conv: WhatsAppConversation): void {
    this.selectedConversation.set(conv);
    this.loadMessages(conv.id);
  }

  loadMessages(conversationId: number): void {
    this.loadingMessages.set(true);
    this.whatsAppService.getMessages(conversationId).subscribe({
      next: (res) => {
        this.loadingMessages.set(false);
        this.messages.set(res.data || []);
      },
      error: () => this.loadingMessages.set(false),
    });
  }

  sendDirectMessage(): void {
    const text = this.newMessageText.trim();
    const conv = this.selectedConversation();
    if (!text || !conv) return;

    this.sendingMessage.set(true);
    this.whatsAppService.sendMessage({
      phone: conv.contact_phone,
      body: text,
      customer_id: conv.customer_id,
    }).subscribe({
      next: (res) => {
        this.sendingMessage.set(false);
        this.newMessageText = '';
        this.messages.update((list) => [...list, res.data]);
        this.loadConversations();
      },
      error: () => this.sendingMessage.set(false),
    });
  }

  openNewChatModal(): void {
    this.newChatForm.reset();
    this.showNewChatModal.set(true);
  }

  onCustomerSelected(event: any): void {
    const custId = event.target.value;
    const customer = this.customers().find((c) => c.id === custId);
    if (customer && customer.phone) {
      this.newChatForm.patchValue({ phone: customer.phone });
    }
  }

  onStartNewChat(): void {
    if (this.newChatForm.invalid) return;

    this.sendingMessage.set(true);
    const val = this.newChatForm.value as any;

    this.whatsAppService.sendMessage({
      phone: val.phone,
      body: val.body,
      customer_id: val.customer_id,
    }).subscribe({
      next: (res) => {
        this.sendingMessage.set(false);
        this.showNewChatModal.set(false);
        this.loadConversations();
        // find conversation
        setTimeout(() => {
          const match = this.conversations().find((c) => c.id === res.data.conversation_id);
          if (match) this.selectConversation(match);
        }, 300);
      },
      error: () => this.sendingMessage.set(false),
    });
  }

  simulateCustomerReply(): void {
    const conv = this.selectedConversation();
    if (!conv) return;

    this.whatsAppService.simulateInbound(
      conv.contact_phone,
      'Recibido, muchas gracias. Procedemos con la confirmación de la propuesta.',
      conv.contact_name || undefined
    ).subscribe({
      next: (res) => {
        this.messages.update((list) => [...list, res.data]);
        this.loadConversations();
      },
      error: () => {},
    });
  }
}
