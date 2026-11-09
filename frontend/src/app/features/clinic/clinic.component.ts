import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ClinicService } from '../../core/services/clinic.service';
import { CustomerService } from '../../core/services/customer.service';
import { TenantService } from '../../core/services/tenant.service';
import {
  MedicalRecord,
  ClinicConsultation,
  PrescriptionMedication,
} from '../../core/models/clinic.model';
import { Customer } from '../../core/models/customer.model';
import { Branch } from '../../core/models/tenant.model';
import { ApiResponse } from '../../core/models/api-response.model';

@Component({
  selector: 'app-clinic',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 space-y-6 max-w-7xl mx-auto">
      <!-- Header -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#0A1024] p-6 rounded-2xl border border-[#172347] shadow-lg">
        <div class="flex items-center gap-3">
          <div class="p-2.5 bg-[#2B7BFF]/10 text-[#2B7BFF] rounded-xl border border-[#2B7BFF]/20">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path>
            </svg>
          </div>
          <div>
            <h1 class="text-xl font-bold text-white tracking-tight">Clínicas & Expedientes Médicos</h1>
            <p class="text-xs text-[#8C9BBF]">Ficha clínica, signos vitales, evolución médica cronológica y recetas digitales.</p>
          </div>
        </div>

        <!-- Patient Quick Selector -->
        <div class="flex items-center gap-3">
          <div class="min-w-[260px]">
            <label class="block text-[10px] font-bold uppercase tracking-wider text-[#8C9BBF] mb-1">Paciente Activo</label>
            <select
              [ngModel]="selectedCustomerId()"
              (ngModelChange)="onSelectPatient($event)"
              class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white text-xs outline-hidden focus:border-[#2B7BFF]"
            >
              <option value="">-- Seleccionar Paciente --</option>
              @for (c of customers(); track c.id) {
                <option [value]="c.id">{{ c.name }} ({{ c.phone || 'Sin tel.' }})</option>
              }
            </select>
          </div>
        </div>
      </div>

      @if (currentRecord()) {
        <!-- Patient Clinical Card -->
        <div class="bg-[#0A1024] p-5 rounded-2xl border border-[#172347] shadow-md grid grid-cols-1 md:grid-cols-4 gap-4">
          <div class="md:col-span-1 border-r border-[#172347] pr-4">
            <span class="text-[10px] font-mono text-[#2B7BFF] bg-[#2B7BFF]/10 px-2 py-0.5 rounded font-bold">
              Expediente: {{ currentRecord()?.record_number }}
            </span>
            <h2 class="text-base font-bold text-white mt-1.5">{{ currentRecord()?.patient_name }}</h2>
            <p class="text-xs text-[#8C9BBF] mt-0.5">Tel: {{ currentRecord()?.patient_phone || 'No registrado' }}</p>
            <div class="mt-3 flex items-center gap-2">
              <span class="text-xs font-bold text-white bg-[#131B36] px-2.5 py-1 rounded-lg border border-[#1E2B52]">
                Tipo: {{ currentRecord()?.blood_type || 'No especificado' }}
              </span>
              <button
                (click)="showEditRecordModal.set(true)"
                class="text-[11px] text-[#2B7BFF] hover:underline font-semibold"
              >
                Editar Antecedentes
              </button>
            </div>
          </div>

          <div class="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <!-- Allergies Alert -->
            <div class="p-3 bg-[#FF3347]/10 border border-[#FF3347]/30 rounded-xl">
              <span class="text-[10px] font-bold uppercase tracking-wider text-[#FF3347] flex items-center gap-1 mb-1">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                </svg>
                Alergias Conocidas
              </span>
              <p class="text-white text-xs font-semibold">{{ currentRecord()?.allergies || 'Ninguna alergia reportada' }}</p>
            </div>

            <!-- Pathological History -->
            <div class="p-3 bg-[#131B36] border border-[#1E2B52] rounded-xl">
              <span class="text-[10px] font-bold uppercase tracking-wider text-[#8C9BBF] block mb-1">Antecedentes Personales</span>
              <p class="text-slate-300 text-xs">{{ currentRecord()?.pathological_history || 'Sin antecedentes patológicos relevantes' }}</p>
            </div>

            <!-- Emergency Contact -->
            <div class="p-3 bg-[#131B36] border border-[#1E2B52] rounded-xl">
              <span class="text-[10px] font-bold uppercase tracking-wider text-[#8C9BBF] block mb-1">Contacto de Emergencia</span>
              <p class="text-slate-200 text-xs font-semibold">{{ currentRecord()?.emergency_contact_name || 'No registrado' }}</p>
              <p class="text-[#8C9BBF] text-[11px] font-mono">{{ currentRecord()?.emergency_contact_phone || '-' }}</p>
            </div>
          </div>
        </div>

        <!-- Consultation Tabs & Actions -->
        <div class="flex justify-between items-center">
          <div class="bg-[#131B36] p-1 rounded-xl border border-[#1E2B52] flex items-center gap-1 text-xs font-semibold">
            <button
              (click)="activeTab.set('history')"
              [class.bg-[#2B7BFF]]="activeTab() === 'history'"
              [class.text-white]="activeTab() === 'history'"
              [class.text-[#8C9BBF]]="activeTab() !== 'history'"
              class="px-3.5 py-1.5 rounded-lg transition"
            >
              Historial Clínico ({{ patientConsultations().length }})
            </button>
            <button
              (click)="activeTab.set('new')"
              [class.bg-[#2B7BFF]]="activeTab() === 'new'"
              [class.text-white]="activeTab() === 'new'"
              [class.text-[#8C9BBF]]="activeTab() !== 'new'"
              class="px-3.5 py-1.5 rounded-lg transition"
            >
              + Nueva Consulta Médica
            </button>
          </div>
        </div>

        <!-- TAB 1: HISTORIAL CLINICO -->
        @if (activeTab() === 'history') {
          <div class="space-y-4">
            @for (cons of patientConsultations(); track cons.id) {
              <div class="bg-[#0A1024] border border-[#172347] rounded-2xl p-5 shadow-lg space-y-3">
                <div class="flex justify-between items-start pb-3 border-b border-[#172347]">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="text-sm font-bold text-white font-mono">{{ cons.consultation_number }}</span>
                      <span class="text-xs px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-400 font-bold border border-emerald-500/20">
                        Atendida
                      </span>
                    </div>
                    <span class="text-xs text-[#8C9BBF]">
                      Fecha: {{ cons.consultation_date | date:'dd/MM/yyyy HH:mm' }} • Dr(a). {{ cons.doctor_name || 'Médico Titular' }}
                    </span>
                  </div>

                  <!-- Vitals Pills -->
                  <div class="flex flex-wrap gap-2 text-[11px] font-mono">
                    @if (cons.vitals.blood_pressure) {
                      <span class="px-2 py-0.5 rounded bg-[#131B36] text-[#38BDF8] border border-[#1E2B52]">
                        P/A: {{ cons.vitals.blood_pressure }}
                      </span>
                    }
                    @if (cons.vitals.heart_rate) {
                      <span class="px-2 py-0.5 rounded bg-[#131B36] text-[#FF3347] border border-[#1E2B52]">
                        FC: {{ cons.vitals.heart_rate }} lpm
                      </span>
                    }
                    @if (cons.vitals.temperature) {
                      <span class="px-2 py-0.5 rounded bg-[#131B36] text-amber-400 border border-[#1E2B52]">
                        T: {{ cons.vitals.temperature }}°C
                      </span>
                    }
                    @if (cons.vitals.weight_kg) {
                      <span class="px-2 py-0.5 rounded bg-[#131B36] text-emerald-400 border border-[#1E2B52]">
                        Peso: {{ cons.vitals.weight_kg }} kg
                      </span>
                    }
                  </div>
                </div>

                <!-- Reason & Diagnosis -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div class="p-3 bg-[#131B36] rounded-xl border border-[#1E2B52]">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-[#8C9BBF] block mb-1">Motivo de Consulta</span>
                    <p class="text-slate-200">{{ cons.reason_for_visit }}</p>
                  </div>
                  <div class="p-3 bg-[#131B36] rounded-xl border border-[#1E2B52]">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-1">Diagnóstico (CIE-10)</span>
                    <p class="text-white font-semibold">{{ cons.diagnosis }}</p>
                  </div>
                </div>

                <!-- Treatment Plan -->
                <div class="p-3 bg-[#070B1A] rounded-xl border border-[#172347] text-xs">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-[#2B7BFF] block mb-1">Plan de Tratamiento / Indicaciones</span>
                  <p class="text-slate-300 whitespace-pre-line">{{ cons.treatment_plan }}</p>
                </div>

                <!-- Digital Prescription Card -->
                @if (cons.prescription) {
                  <div class="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl space-y-2">
                    <div class="flex justify-between items-center pb-2 border-b border-emerald-500/20">
                      <div class="flex items-center gap-2">
                        <span class="text-xs font-black text-emerald-400">Receta Médica Digital</span>
                        <span class="text-[10px] font-mono text-emerald-300">#{{ cons.prescription.prescription_code }}</span>
                      </div>
                    </div>

                    <div class="space-y-1.5 text-xs">
                      @for (med of cons.prescription.medications; track med.name) {
                        <div class="p-2 bg-[#0A1024] rounded-lg flex justify-between items-center">
                          <div>
                            <span class="font-bold text-white">{{ med.name }} ({{ med.dose }})</span>
                            <span class="text-[11px] text-[#8C9BBF] block">{{ med.frequency }} - Durante {{ med.duration_days || 7 }} días</span>
                          </div>
                          @if (med.instructions) {
                            <span class="text-[10px] text-amber-300 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-500/20">
                              {{ med.instructions }}
                            </span>
                          }
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>
            }
            @if (patientConsultations().length === 0) {
              <div class="py-16 text-center bg-[#0A1024] rounded-2xl border border-[#172347]">
                <svg class="w-12 h-12 text-[#2E3C66] mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                </svg>
                <h3 class="text-base font-bold text-white">Sin consultas previas</h3>
                <p class="text-xs text-[#8C9BBF] mt-1">Este paciente aún no registra consultas médicas registradas en el sistema.</p>
              </div>
            }
          </div>
        }

        <!-- TAB 2: FORMULARIO DE NUEVA CONSULTA -->
        @if (activeTab() === 'new') {
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl p-6 shadow-xl space-y-5">
            <h3 class="text-base font-bold text-white pb-3 border-b border-[#172347]">
              Atención Médica & Registro de Signos Vitales
            </h3>

            <!-- Signos Vitales -->
            <div>
              <h4 class="text-xs font-bold uppercase tracking-wider text-[#2B7BFF] mb-2.5">Signos Vitales & Somatometría</h4>
              <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-xs">
                <div>
                  <label class="block text-[#8C9BBF] font-semibold mb-1">Presión Arterial</label>
                  <input
                    type="text"
                    [(ngModel)]="newConsultationBloodPressure"
                    placeholder="120/80"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-2.5 py-2 text-white font-mono outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
                <div>
                  <label class="block text-[#8C9BBF] font-semibold mb-1">FC (lpm)</label>
                  <input
                    type="number"
                    [(ngModel)]="newConsultationHeartRate"
                    placeholder="75"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-2.5 py-2 text-white font-mono outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
                <div>
                  <label class="block text-[#8C9BBF] font-semibold mb-1">Temp (°C)</label>
                  <input
                    type="number"
                    step="0.1"
                    [(ngModel)]="newConsultationTemperature"
                    placeholder="36.5"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-2.5 py-2 text-white font-mono outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
                <div>
                  <label class="block text-[#8C9BBF] font-semibold mb-1">Peso (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    [(ngModel)]="newConsultationWeight"
                    placeholder="70.0"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-2.5 py-2 text-white font-mono outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
                <div>
                  <label class="block text-[#8C9BBF] font-semibold mb-1">Talla (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    [(ngModel)]="newConsultationHeight"
                    placeholder="170"
                    class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-2.5 py-2 text-white font-mono outline-hidden focus:border-[#2B7BFF]"
                  />
                </div>
                <div>
                  <label class="block text-[#8C9BBF] font-semibold mb-1">IMC Calculado</label>
                  <div class="px-2.5 py-2 rounded-xl bg-[#070B1A] border border-[#1E2B52] text-xs font-mono font-bold"
                    [class.text-emerald-400]="computedBmi() >= 18.5 && computedBmi() <= 24.9"
                    [class.text-amber-400]="computedBmi() > 24.9"
                  >
                    {{ computedBmi() > 0 ? (computedBmi() | number:'1.1-1') : '-' }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Reason, Exam, Diagnosis -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Motivo de Consulta *</label>
                <textarea
                  [(ngModel)]="newConsultationReason"
                  rows="3"
                  placeholder="Síntomas principales expresados por el paciente..."
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                ></textarea>
              </div>
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Examen Físico</label>
                <textarea
                  [(ngModel)]="newConsultationPhysicalExam"
                  rows="3"
                  placeholder="Hallazgos clínicos relevantes durante la auscultación, palpación, etc."
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                ></textarea>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Diagnóstico (CIE-10) *</label>
                <input
                  type="text"
                  [(ngModel)]="newConsultationDiagnosis"
                  placeholder="Ej: Faringitis aguda (J02.9) / Hipertensión esencial (I10)"
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white font-semibold outline-hidden focus:border-[#2B7BFF]"
                />
              </div>
              <div>
                <label class="block font-semibold text-[#8C9BBF] mb-1">Plan de Tratamiento / Indicaciones *</label>
                <textarea
                  [(ngModel)]="newConsultationTreatmentPlan"
                  rows="2"
                  placeholder="Reposo, dieta, cuidados generales y fecha de próximo control..."
                  class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
                ></textarea>
              </div>
            </div>

            <!-- Prescription Builder -->
            <div class="p-4 bg-[#070B1A] border border-[#172347] rounded-xl space-y-3">
              <div class="flex justify-between items-center">
                <h4 class="text-xs font-bold uppercase tracking-wider text-emerald-400">Receta Médica Digital</h4>
                <button
                  (click)="addMedicationRow()"
                  class="text-xs text-[#2B7BFF] hover:underline font-bold"
                >
                  + Agregar Medicamento
                </button>
              </div>

              <div class="space-y-2">
                @for (med of prescriptionMedications; track $index) {
                  <div class="grid grid-cols-1 md:grid-cols-12 gap-2 bg-[#131B36] p-2.5 rounded-xl text-xs">
                    <div class="md:col-span-4">
                      <input
                        type="text"
                        placeholder="Nombre medicamento (ej: Amoxicilina 500mg)"
                        [(ngModel)]="med.name"
                        class="w-full bg-[#0A1024] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-white outline-hidden"
                      />
                    </div>
                    <div class="md:col-span-2">
                      <input
                        type="text"
                        placeholder="Dosis (1 cápsula)"
                        [(ngModel)]="med.dose"
                        class="w-full bg-[#0A1024] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-white outline-hidden"
                      />
                    </div>
                    <div class="md:col-span-3">
                      <input
                        type="text"
                        placeholder="Frecuencia (Cada 8 horas)"
                        [(ngModel)]="med.frequency"
                        class="w-full bg-[#0A1024] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-white outline-hidden"
                      />
                    </div>
                    <div class="md:col-span-2">
                      <input
                        type="number"
                        placeholder="Días (7)"
                        [(ngModel)]="med.duration_days"
                        class="w-full bg-[#0A1024] border border-[#1E2B52] rounded-lg px-2.5 py-1.5 text-white outline-hidden"
                      />
                    </div>
                    <div class="md:col-span-1 flex items-center justify-center">
                      <button (click)="removeMedicationRow($index)" class="text-[#FF3347] hover:text-red-400 font-bold">✕</button>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Submit Consultation -->
            <div class="pt-3 border-t border-[#172347] flex justify-end gap-2">
              <button
                (click)="activeTab.set('history')"
                class="px-4 py-2 bg-[#131B36] text-slate-300 rounded-xl text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                (click)="saveConsultation()"
                [disabled]="!newConsultationReason.trim() || !newConsultationDiagnosis.trim()"
                class="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-lg"
              >
                Guardar Consulta & Emitir Receta
              </button>
            </div>
          </div>
        }
      } @else {
        <div class="py-20 text-center bg-[#0A1024] rounded-2xl border border-[#172347]">
          <svg class="w-16 h-16 text-[#2E3C66] mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
          </svg>
          <h3 class="text-base font-bold text-white">Selecciona un paciente</h3>
          <p class="text-xs text-[#8C9BBF] mt-1 max-w-sm mx-auto">
            Elige un paciente del selector superior para acceder a su expediente clínico, historial de consultas y emitir recetas.
          </p>
        </div>
      }

      <!-- MODAL ANTECEDENTES -->
      @if (showEditRecordModal()) {
        <div class="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div class="bg-[#0A1024] border border-[#172347] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-xs">
            <div class="flex justify-between items-center pb-3 border-b border-[#172347]">
              <h3 class="text-base font-bold text-white">Actualizar Antecedentes Clínicos</h3>
              <button (click)="showEditRecordModal.set(false)" class="text-[#8C9BBF] hover:text-white">✕</button>
            </div>

            <div>
              <label class="block font-semibold text-[#8C9BBF] mb-1">Tipo de Sangre</label>
              <select
                [(ngModel)]="editBloodType"
                class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
              >
                <option value="O+">O Positivo (O+)</option>
                <option value="O-">O Negativo (O-)</option>
                <option value="A+">A Positivo (A+)</option>
                <option value="A-">A Negativo (A-)</option>
                <option value="B+">B Positivo (B+)</option>
                <option value="B-">B Negativo (B-)</option>
                <option value="AB+">AB Positivo (AB+)</option>
                <option value="AB-">AB Negativo (AB-)</option>
              </select>
            </div>

            <div>
              <label class="block font-semibold text-[#8C9BBF] mb-1">Alergias a Medicamentos / Sustancias</label>
              <input
                type="text"
                [(ngModel)]="editAllergies"
                placeholder="Penicilina, sulfamidas, mariscos..."
                class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
              />
            </div>

            <div>
              <label class="block font-semibold text-[#8C9BBF] mb-1">Antecedentes Patológicos Personales</label>
              <textarea
                [(ngModel)]="editPathologicalHistory"
                rows="2"
                placeholder="Hipertensión, diabetes, cirugías previas..."
                class="w-full bg-[#131B36] border border-[#1E2B52] rounded-xl px-3 py-2 text-white outline-hidden focus:border-[#2B7BFF]"
              ></textarea>
            </div>

            <div class="pt-3 flex justify-end gap-2">
              <button
                (click)="showEditRecordModal.set(false)"
                class="px-4 py-2 bg-[#131B36] text-slate-300 rounded-xl font-semibold"
              >
                Cancelar
              </button>
              <button
                (click)="saveRecordChanges()"
                class="px-5 py-2 bg-[#2B7BFF] hover:bg-blue-600 text-white rounded-xl font-semibold"
              >
                Guardar Antecedentes
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ClinicComponent implements OnInit {
  private readonly clinicService = inject(ClinicService);
  private readonly customerService = inject(CustomerService);
  private readonly tenantService = inject(TenantService);
  private readonly http = inject(HttpClient);

  readonly customers = signal<Customer[]>([]);
  readonly branches = signal<Branch[]>([]);
  readonly selectedCustomerId = signal<string>('');
  readonly currentRecord = signal<MedicalRecord | null>(null);
  readonly patientConsultations = signal<ClinicConsultation[]>([]);

  readonly activeTab = signal<'history' | 'new'>('history');
  readonly showEditRecordModal = signal(false);

  // Edit Record Form
  editBloodType = 'O+';
  editAllergies = '';
  editPathologicalHistory = '';

  // New Consultation Form
  newConsultationBloodPressure = '120/80';
  newConsultationHeartRate: number | null = 72;
  newConsultationTemperature: number | null = 36.5;
  newConsultationWeight: number | null = 70.0;
  newConsultationHeight: number | null = 170.0;
  newConsultationReason = '';
  newConsultationPhysicalExam = '';
  newConsultationDiagnosis = '';
  newConsultationTreatmentPlan = '';

  // Prescription builder
  prescriptionMedications: PrescriptionMedication[] = [
    { name: '', dose: '1 tableta', frequency: 'Cada 8 horas', duration_days: 7, instructions: 'Con alimentos' },
  ];

  readonly computedBmi = computed(() => {
    const weight = this.newConsultationWeight;
    const height = this.newConsultationHeight;
    if (!weight || !height || height <= 0) return 0;
    const heightM = height / 100;
    return weight / (heightM * heightM);
  });

  ngOnInit(): void {
    this.loadCustomers();
    this.loadBranches();
  }

  loadCustomers(): void {
    this.customerService.getCustomers().subscribe({
      next: (res) => {
        this.customers.set(res.data ?? []);
      },
    });
  }

  loadBranches(): void {
    this.http.get<ApiResponse<Branch[]>>('/api/v1/branches').subscribe({
      next: (res) => {
        this.branches.set(res.data ?? []);
      },
    });
  }

  onSelectPatient(customerId: string): void {
    this.selectedCustomerId.set(customerId);
    if (!customerId) {
      this.currentRecord.set(null);
      this.patientConsultations.set([]);
      return;
    }

    this.clinicService.getRecord(customerId).subscribe({
      next: (res) => {
        this.currentRecord.set(res.data);
        this.editBloodType = res.data.blood_type || 'O+';
        this.editAllergies = res.data.allergies || '';
        this.editPathologicalHistory = res.data.pathological_history || '';
        this.loadConsultations(res.data.id);
      },
    });
  }

  loadConsultations(recordId: number): void {
    this.clinicService.getConsultations(recordId).subscribe({
      next: (res) => {
        this.patientConsultations.set(res.data);
      },
    });
  }

  saveRecordChanges(): void {
    const record = this.currentRecord();
    if (!record) return;

    this.clinicService
      .saveRecord({
        customer_id: record.customer_id,
        blood_type: this.editBloodType,
        allergies: this.editAllergies,
        pathological_history: this.editPathologicalHistory,
      })
      .subscribe({
        next: (res) => {
          this.currentRecord.set(res.data);
          this.showEditRecordModal.set(false);
        },
      });
  }

  addMedicationRow(): void {
    this.prescriptionMedications.push({
      name: '',
      dose: '1 tableta',
      frequency: 'Cada 8 horas',
      duration_days: 7,
      instructions: '',
    });
  }

  removeMedicationRow(index: number): void {
    this.prescriptionMedications.splice(index, 1);
  }

  saveConsultation(): void {
    const record = this.currentRecord();
    const branchId = this.branches()[0]?.id;
    if (!record || !branchId || !this.newConsultationReason.trim() || !this.newConsultationDiagnosis.trim()) return;

    const validMeds = this.prescriptionMedications.filter((m) => m.name.trim().length > 0);

    this.clinicService
      .saveConsultation({
        branch_id: branchId,
        medical_record_id: record.id,
        reason_for_visit: this.newConsultationReason,
        blood_pressure: this.newConsultationBloodPressure,
        heart_rate: this.newConsultationHeartRate,
        temperature: this.newConsultationTemperature,
        weight_kg: this.newConsultationWeight,
        height_cm: this.newConsultationHeight,
        physical_examination: this.newConsultationPhysicalExam,
        diagnosis: this.newConsultationDiagnosis,
        treatment_plan: this.newConsultationTreatmentPlan,
        prescription: validMeds.length > 0 ? { medications: validMeds } : undefined,
      })
      .subscribe({
        next: () => {
          this.activeTab.set('history');
          this.loadConsultations(record.id);
          this.newConsultationReason = '';
          this.newConsultationPhysicalExam = '';
          this.newConsultationDiagnosis = '';
          this.newConsultationTreatmentPlan = '';
          this.prescriptionMedications = [
            { name: '', dose: '1 tableta', frequency: 'Cada 8 horas', duration_days: 7, instructions: '' },
          ];
        },
      });
  }
}

