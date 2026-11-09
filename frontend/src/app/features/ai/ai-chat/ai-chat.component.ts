import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiAgentService } from '../../../core/services/ai-agent.service';
import {
  AiConversation,
  AiMessage,
  AiQuotaUsage,
  AiContextType,
} from '../../../core/models/ai-agent.model';

@Component({
  selector: 'app-ai-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="h-[calc(100vh-8.5rem)] max-w-7xl mx-auto flex flex-col space-y-3">
      <!-- Top Bar / Breadcrumb & Token Meter -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-xl font-bold text-slate-100 tracking-tight">Agente Comercial Autónomo (AI Copilot)</h1>
            <span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#2A1838] text-[#D8B4FE] border border-[#482068]">
              Enterprise AI
            </span>
          </div>
          <p class="text-xs text-[#8C9BBF] mt-0.5">
            Asistente cognitivo especializado en calificación BANT de prospectos, redacción de propuestas y análisis comercial.
          </p>
        </div>

        <!-- Token Usage Indicator -->
        @if (quota()) {
          <div class="bg-[#0B1021] border border-[#172347] rounded-xl px-4 py-2 flex items-center gap-4 text-xs shadow-xs">
            <div>
              <div class="text-[10px] text-[#8C9BBF] uppercase font-semibold">Tokens Mensuales</div>
              <div class="font-mono font-bold text-white text-[11px]">
                {{ quota()?.tokens_used_this_month | number }} / {{ quota()?.monthly_token_limit | number }}
              </div>
            </div>
            <div class="w-24 bg-[#172347] rounded-full h-2 overflow-hidden">
              <div
                class="bg-[#2B7BFF] h-full rounded-full transition-all duration-500"
                [style.width.%]="quota()?.usage_percentage || 0"
              ></div>
            </div>
            <span class="font-mono text-[11px] text-[#38BDF8] font-bold">
              {{ quota()?.usage_percentage }}%
            </span>
          </div>
        }
      </div>

      <!-- Main Container: Split-Pane -->
      <div class="flex-1 bg-[#0B1021] border border-[#172347] rounded-xl overflow-hidden flex shadow-sm min-h-0">
        <!-- LEFT PANEL: Conversation History -->
        <div class="w-72 border-r border-[#172347] flex flex-col shrink-0 bg-[#070B1A]">
          <div class="p-3 border-b border-[#172347] flex items-center justify-between shrink-0">
            <span class="text-xs font-bold text-[#8C9BBF] uppercase tracking-wider">Historial de Sesiones</span>
            <button
              (click)="startNewChat()"
              class="px-2.5 py-1 rounded-lg bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-[11px] font-semibold transition cursor-pointer flex items-center gap-1"
            >
              <span>+ Nuevo Chat</span>
            </button>
          </div>

          <div class="flex-1 overflow-y-auto divide-y divide-[#172347]/60">
            @if (loadingConversations()) {
              <div class="p-6 text-center text-xs text-[#8C9BBF]">Cargando sesiones...</div>
            } @else if (conversations().length === 0) {
              <div class="p-6 text-center text-xs text-[#8C9BBF]">No hay consultas previas registradas.</div>
            } @else {
              @for (conv of conversations(); track conv.id) {
                <div
                  (click)="selectConversation(conv)"
                  [class.bg-[#131B36]]="selectedConversation()?.id === conv.id"
                  [class.hover:bg-[#0F172A]]="selectedConversation()?.id !== conv.id"
                  class="p-3 cursor-pointer transition space-y-1"
                >
                  <div class="text-xs font-semibold text-white truncate">
                    {{ conv.title }}
                  </div>
                  <div class="flex items-center justify-between text-[10px] text-[#627096] font-mono">
                    <span class="capitalize text-[#38BDF8]">{{ conv.context_type }}</span>
                    <span>{{ conv.created_at | date:'dd/MM HH:mm' }}</span>
                  </div>
                </div>
              }
            }
          </div>
        </div>

        <!-- RIGHT PANEL: Active Copilot Chat Feed -->
        <div class="flex-1 flex flex-col bg-[#0B1021]">
          <!-- Chat Feed Area -->
          <div class="flex-1 overflow-y-auto p-4 space-y-4">
            @if (messages().length === 0) {
              <div class="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8 text-[#8C9BBF]">
                <div class="w-14 h-14 rounded-2xl bg-[#070B1A] border border-[#172347] flex items-center justify-center text-[#2B7BFF] mb-3">
                  <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                  </svg>
                </div>
                <h3 class="text-sm font-bold text-white">¿En qué puedo asistirte hoy?</h3>
                <p class="text-xs mt-1 text-[#8C9BBF]">
                  Selecciona una acción rápida sugerida o escribe tu consulta comercial personalizada abajo:
                </p>

                <!-- Prompt suggestion chips -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-5 w-full text-left">
                  <button
                    (click)="applyPromptTemplate('Calificar lead de telecomunicaciones y calcular score BANT')"
                    class="p-3 rounded-xl bg-[#070B1A] border border-[#1E293B] hover:border-[#2B7BFF] text-white text-xs transition cursor-pointer"
                  >
                    <div class="font-semibold text-[#38BDF8] mb-0.5">🎯 Calificación Lead BANT</div>
                    <div class="text-[10px] text-[#8C9BBF]">Evaluar presupuesto, autoridad, necesidad y tiempos.</div>
                  </button>

                  <button
                    (click)="applyPromptTemplate('Redactar propuesta comercial ejecutiva con cálculo de IVA y condiciones de pago')"
                    class="p-3 rounded-xl bg-[#070B1A] border border-[#1E293B] hover:border-[#2B7BFF] text-white text-xs transition cursor-pointer"
                  >
                    <div class="font-semibold text-emerald-400 mb-0.5">📝 Propuesta Comercial</div>
                    <div class="text-[10px] text-[#8C9BBF]">Generar carta de cotización formal para cliente.</div>
                  </button>

                  <button
                    (click)="applyPromptTemplate('Redactar mensaje de seguimiento por WhatsApp para reactivar prospecto inactivo')"
                    class="p-3 rounded-xl bg-[#070B1A] border border-[#1E293B] hover:border-[#2B7BFF] text-white text-xs transition cursor-pointer"
                  >
                    <div class="font-semibold text-[#25D366] mb-0.5">💬 Seguimiento WhatsApp</div>
                    <div class="text-[10px] text-[#8C9BBF]">Mensaje breve y persuasivo de reactivación.</div>
                  </button>

                  <button
                    (click)="applyPromptTemplate('Diagnóstico de objeción de precio alto en negociación corporativa')"
                    class="p-3 rounded-xl bg-[#070B1A] border border-[#1E293B] hover:border-[#2B7BFF] text-white text-xs transition cursor-pointer"
                  >
                    <div class="font-semibold text-[#FBBF24] mb-0.5">💡 Manejo de Objeciones</div>
                    <div class="text-[10px] text-[#8C9BBF]">Argumentos de valor agregado y retorno de inversión.</div>
                  </button>
                </div>
              </div>
            } @else {
              @for (msg of messages(); track msg.id) {
                <div
                  class="flex gap-3"
                  [class.justify-end]="msg.role === 'user'"
                >
                  @if (msg.role === 'assistant') {
                    <div class="w-8 h-8 rounded-xl bg-[#131B36] text-[#2B7BFF] font-bold text-xs flex items-center justify-center shrink-0 border border-[#1E293B]">
                      AI
                    </div>
                  }

                  <div
                    class="max-w-[75%] rounded-2xl p-4 text-xs shadow-xs"
                    [class.bg-[#1E3A8A]]="msg.role === 'user'"
                    [class.text-white]="msg.role === 'user'"
                    [class.rounded-br-xs]="msg.role === 'user'"
                    [class.bg-[#070B1A]]="msg.role === 'assistant'"
                    [class.text-[#E2E8F0]]="msg.role === 'assistant'"
                    [class.border]="msg.role === 'assistant'"
                    [class.border-[#172347]]="msg.role === 'assistant'"
                    [class.rounded-bl-xs]="msg.role === 'assistant'"
                  >
                    <div class="whitespace-pre-wrap leading-relaxed">{{ msg.content }}</div>

                    <div class="mt-2 flex items-center justify-between text-[9px] text-[#8C9BBF] font-mono border-t border-white/10 pt-1.5">
                      <span>{{ msg.tokens }} tokens</span>
                      <span>{{ msg.created_at | date:'HH:mm' }}</span>
                    </div>
                  </div>
                </div>
              }

              @if (submitting()) {
                <div class="flex gap-3">
                  <div class="w-8 h-8 rounded-xl bg-[#131B36] text-[#2B7BFF] font-bold text-xs flex items-center justify-center shrink-0 border border-[#1E293B]">
                    AI
                  </div>
                  <div class="bg-[#070B1A] border border-[#172347] rounded-2xl px-4 py-3 text-xs text-[#38BDF8] flex items-center gap-2">
                    <div class="w-3.5 h-3.5 border-2 border-[#2B7BFF] border-t-transparent rounded-full animate-spin"></div>
                    <span>Analizando parámetros comerciales y generando respuesta...</span>
                  </div>
                </div>
              }
            }
          </div>

          <!-- Bottom Prompt Input Area -->
          <div class="p-3.5 border-t border-[#172347] bg-[#070B1A] shrink-0 space-y-2">
            <div class="flex items-center gap-2">
              <span class="text-[10px] text-[#627096] uppercase font-semibold">Contexto:</span>
              <select
                [(ngModel)]="selectedContextType"
                class="px-2 py-0.5 bg-[#0B1021] border border-[#1E293B] rounded text-[11px] text-[#B8C2DA] focus:outline-hidden focus:border-[#2B7BFF]"
              >
                <option value="general">General (Empresa)</option>
                <option value="customer">Ficha de Cliente</option>
                <option value="lead">Prospecto (Lead)</option>
                <option value="opportunity">Oportunidad / Trato</option>
                <option value="quote">Cotización</option>
              </select>
            </div>

            <form (ngSubmit)="sendPrompt()" class="flex items-center gap-2">
              <input
                type="text"
                [(ngModel)]="promptInput"
                name="prompt"
                placeholder="Escribe tu instrucción al asistente (ej. Calificar este lead o redactar propuesta)..."
                class="flex-1 px-4 py-2.5 bg-[#0B1021] border border-[#1E293B] rounded-xl text-xs text-white placeholder-[#627096] focus:outline-hidden focus:border-[#2B7BFF]"
              />
              <button
                type="submit"
                [disabled]="!promptInput.trim() || submitting()"
                class="px-5 py-2.5 rounded-xl bg-[#2B7BFF] hover:bg-[#1A68EE] text-white text-xs font-semibold transition disabled:opacity-50 cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <span>Generar</span>
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
                </svg>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AiChatComponent implements OnInit {
  private readonly aiService = inject(AiAgentService);

  readonly conversations = signal<AiConversation[]>([]);
  readonly messages = signal<AiMessage[]>([]);
  readonly quota = signal<AiQuotaUsage | null>(null);

  readonly selectedConversation = signal<AiConversation | null>(null);
  readonly loadingConversations = signal(false);
  readonly submitting = signal(false);

  promptInput = '';
  selectedContextType: AiContextType = 'general';

  ngOnInit(): void {
    this.loadUsage();
    this.loadConversations();
  }

  loadUsage(): void {
    this.aiService.getUsage().subscribe({
      next: (res) => this.quota.set(res.data),
      error: () => {},
    });
  }

  loadConversations(): void {
    this.loadingConversations.set(true);
    this.aiService.getConversations().subscribe({
      next: (res) => {
        this.loadingConversations.set(false);
        this.conversations.set(res.data || []);
      },
      error: () => this.loadingConversations.set(false),
    });
  }

  selectConversation(conv: AiConversation): void {
    this.selectedConversation.set(conv);
    this.aiService.getMessages(conv.id).subscribe({
      next: (res) => this.messages.set(res.data || []),
      error: () => {},
    });
  }

  startNewChat(): void {
    this.selectedConversation.set(null);
    this.messages.set([]);
    this.promptInput = '';
  }

  applyPromptTemplate(prompt: string): void {
    this.promptInput = prompt;
    this.sendPrompt();
  }

  sendPrompt(): void {
    const text = this.promptInput.trim();
    if (!text || this.submitting()) return;

    this.submitting.set(true);
    this.promptInput = '';

    // Add optimistic user message
    const tempUserMsg: AiMessage = {
      id: Date.now(),
      tenant_id: '',
      conversation_id: this.selectedConversation()?.id || 0,
      role: 'user',
      content: text,
      tokens: Math.ceil(text.length / 4),
      created_at: new Date().toISOString(),
    };
    this.messages.update((list) => [...list, tempUserMsg]);

    this.aiService.chat({
      prompt: text,
      conversation_id: this.selectedConversation()?.id || null,
      context_type: this.selectedContextType,
    }).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.messages.update((list) => [...list, res.message]);
        this.selectedConversation.set(res.conversation);
        this.loadUsage();
        this.loadConversations();
      },
      error: (err) => {
        this.submitting.set(false);
        const errMsg: AiMessage = {
          id: Date.now(),
          tenant_id: '',
          conversation_id: 0,
          role: 'assistant',
          content: 'Error: ' + (err.error?.message || 'No fue posible completar la consulta con el agente de IA.'),
          tokens: 0,
          created_at: new Date().toISOString(),
        };
        this.messages.update((list) => [...list, errMsg]);
      },
    });
  }
}

