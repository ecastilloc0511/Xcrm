import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Plan, SubscriptionUsage } from '../models/subscription.model';

@Injectable({
  providedIn: 'root',
})
export class SubscriptionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/subscriptions';

  getCurrentSubscription(): Observable<{ success: boolean; data: SubscriptionUsage }> {
    return this.http.get<{ success: boolean; data: SubscriptionUsage }>(`${this.baseUrl}/current`);
  }

  getPlans(): Observable<{ success: boolean; data: Plan[] }> {
    return this.http.get<{ success: boolean; data: Plan[] }>(`${this.baseUrl}/plans`);
  }

  changePlan(planId: string, billingCycle: 'monthly' | 'annual' = 'monthly'): Observable<{ success: boolean; message: string; data: any }> {
    return this.http.post<{ success: boolean; message: string; data: any }>(`${this.baseUrl}/change-plan`, {
      plan_id: planId,
      billing_cycle: billingCycle,
    });
  }

  cancelSubscription(): Observable<{ success: boolean; message: string; data: any }> {
    return this.http.post<{ success: boolean; message: string; data: any }>(`${this.baseUrl}/cancel`, {});
  }
}

