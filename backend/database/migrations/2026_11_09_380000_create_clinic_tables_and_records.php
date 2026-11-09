<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clinic_medical_records', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('record_number', 50);
            $table->string('blood_type', 10)->nullable();
            $table->text('allergies')->nullable();
            $table->text('pathological_history')->nullable();
            $table->text('family_history')->nullable();
            $table->string('emergency_contact_name', 150)->nullable();
            $table->string('emergency_contact_phone', 30)->nullable();
            $table->timestamps();

            $table->unique(['tenant_id', 'record_number']);
            $table->index(['tenant_id', 'customer_id']);
        });

        Schema::create('clinic_consultations', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->foreignId('doctor_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('medical_record_id')->constrained('clinic_medical_records')->cascadeOnDelete();
            $table->foreignId('appointment_id')->nullable()->constrained('appointments')->nullOnDelete();
            $table->string('consultation_number', 50);
            $table->text('reason_for_visit');
            $table->string('blood_pressure', 20)->nullable();
            $table->unsignedSmallInteger('heart_rate')->nullable();
            $table->unsignedSmallInteger('respiratory_rate')->nullable();
            $table->decimal('temperature', 4, 1)->nullable();
            $table->decimal('weight_kg', 5, 2)->nullable();
            $table->decimal('height_cm', 5, 2)->nullable();
            $table->text('physical_examination')->nullable();
            $table->text('diagnosis');
            $table->text('treatment_plan');
            $table->dateTime('consultation_date');
            $table->enum('status', ['in_progress', 'completed', 'cancelled'])->default('completed');
            $table->timestamps();

            $table->index(['tenant_id', 'medical_record_id']);
            $table->index(['tenant_id', 'doctor_id']);
            $table->index(['tenant_id', 'consultation_date']);
        });

        Schema::create('clinic_prescriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('consultation_id')->constrained('clinic_consultations')->cascadeOnDelete();
            $table->string('prescription_code', 50);
            $table->json('medications');
            $table->text('general_recommendations')->nullable();
            $table->dateTime('expires_at')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'consultation_id']);
            $table->index(['tenant_id', 'prescription_code']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clinic_prescriptions');
        Schema::dropIfExists('clinic_consultations');
        Schema::dropIfExists('clinic_medical_records');
    }
};

