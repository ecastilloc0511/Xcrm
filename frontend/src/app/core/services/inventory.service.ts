import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Product,
  ProductCategory,
  InventoryMovement,
  CreateProductDto,
  AdjustStockDto,
} from '../models/inventory.model';

export interface ProductListResponse {
  data: Product[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface SingleProductResponse {
  data: Product;
  message?: string;
}

export interface MovementListResponse {
  data: InventoryMovement[];
}

export interface CategoryListResponse {
  data: ProductCategory[];
}

@Injectable({
  providedIn: 'root',
})
export class InventoryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/inventory';

  getProducts(params?: {
    search?: string;
    type?: string;
    category_id?: number;
    page?: number;
  }): Observable<ProductListResponse> {
    return this.http.get<ProductListResponse>(`${this.baseUrl}/products`, { params });
  }

  getProduct(id: number): Observable<SingleProductResponse> {
    return this.http.get<SingleProductResponse>(`${this.baseUrl}/products/${id}`);
  }

  createProduct(dto: CreateProductDto): Observable<SingleProductResponse> {
    return this.http.post<SingleProductResponse>(`${this.baseUrl}/products`, dto);
  }

  updateProduct(id: number, dto: Partial<CreateProductDto>): Observable<SingleProductResponse> {
    return this.http.put<SingleProductResponse>(`${this.baseUrl}/products/${id}`, dto);
  }

  deleteProduct(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/products/${id}`);
  }

  adjustStock(productId: number, dto: AdjustStockDto): Observable<{ message: string; movement: InventoryMovement }> {
    return this.http.post<{ message: string; movement: InventoryMovement }>(
      `${this.baseUrl}/products/${productId}/adjust-stock`,
      dto
    );
  }

  getKardex(productId: number): Observable<MovementListResponse> {
    return this.http.get<MovementListResponse>(`${this.baseUrl}/products/${productId}/kardex`);
  }

  getCategories(): Observable<CategoryListResponse> {
    return this.http.get<CategoryListResponse>(`${this.baseUrl}/categories`);
  }

  createCategory(payload: { name: string; code?: string; description?: string }): Observable<{ data: ProductCategory; message: string }> {
    return this.http.post<{ data: ProductCategory; message: string }>(`${this.baseUrl}/categories`, payload);
  }
}

