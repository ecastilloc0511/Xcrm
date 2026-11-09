export type AppointmentStatus = 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';

export interface Appointment {
  id: number;
  tenant_id: string;
  branch_id: string;
  branch_name?: string;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  user_id?: number | null;
  specialist_name?: string | null;
  product_id?: number | null;
  service_name?: string | null;
  title: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
  price: number;
  notes?: string | null;
  cancellation_reason?: string | null;
  reminder_sent_at?: string | null;
  created_at: string;
}

export interface CreateAppointmentDto {
  branch_id: string;
  customer_id: string;
  user_id?: number | null;
  product_id?: number | null;
  title: string;
  start_time: string;
  end_time?: string;
  price?: number;
  notes?: string;
}

