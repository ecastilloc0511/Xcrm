import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  RestaurantTable,
  RestaurantOrder,
  RestaurantOrderItem,
} from '../models/restaurant.model';

@Injectable({
  providedIn: 'root',
})
export class RestaurantService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/restaurant';

  getTables(branchId?: string, area?: string): Observable<{ data: RestaurantTable[] }> {
    const params: Record<string, string> = {};
    if (branchId) params['branch_id'] = branchId;
    if (area) params['area'] = area;

    return this.http.get<{ data: RestaurantTable[] }>(`${this.baseUrl}/tables`, { params });
  }

  createTable(dto: {
    branch_id: string;
    area: string;
    table_number: string;
    capacity: number;
  }): Observable<{ message: string; data: RestaurantTable }> {
    return this.http.post<{ message: string; data: RestaurantTable }>(`${this.baseUrl}/tables`, dto);
  }

  openOrder(dto: {
    branch_id: string;
    table_id: number;
    diners_count: number;
    customer_id?: string | null;
    notes?: string | null;
  }): Observable<{ message: string; data: RestaurantOrder }> {
    return this.http.post<{ message: string; data: RestaurantOrder }>(`${this.baseUrl}/orders/open`, dto);
  }

  addItems(orderId: number, items: Array<{
    product_id?: number | null;
    name: string;
    quantity: number;
    unit_price: number;
    kitchen_notes?: string | null;
  }>): Observable<{ message: string; data: RestaurantOrder }> {
    return this.http.post<{ message: string; data: RestaurantOrder }>(`${this.baseUrl}/orders/${orderId}/items`, { items });
  }

  updateKitchenStatus(itemId: number, kitchenStatus: 'pending' | 'cooking' | 'ready' | 'served'): Observable<{ message: string; data: { id: number; kitchen_status: string } }> {
    return this.http.post<{ message: string; data: { id: number; kitchen_status: string } }>(`${this.baseUrl}/items/${itemId}/kitchen-status`, {
      kitchen_status: kitchenStatus,
    });
  }

  billOrder(orderId: number, dto: {
    tip_percentage?: number;
    custom_tip_amount?: number;
  }): Observable<{ message: string; data: RestaurantOrder }> {
    return this.http.post<{ message: string; data: RestaurantOrder }>(`${this.baseUrl}/orders/${orderId}/bill`, dto);
  }
}

