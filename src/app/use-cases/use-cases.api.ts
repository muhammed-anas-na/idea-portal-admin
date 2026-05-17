import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AdminProduct, AdminUseCase } from '../customers/types';

const base = environment.apiBaseUrl;

@Injectable({ providedIn: 'root' })
export class UseCasesApi {
  private readonly http = inject(HttpClient);

  list(): Observable<AdminUseCase[]> {
    return this.http.get<AdminUseCase[]>(`${base}/admin/use-cases`);
  }

  create(payload: {
    title: string;
    summary?: string;
    contentHtml: string;
    productId?: string;
    sortOrder?: number;
    isPublished?: boolean;
  }): Observable<AdminUseCase> {
    return this.http.post<AdminUseCase>(`${base}/admin/use-cases`, payload);
  }

  update(
    id: string,
    payload: {
      title: string;
      summary?: string;
      contentHtml: string;
      productId?: string;
      sortOrder?: number;
      isPublished?: boolean;
    },
  ): Observable<AdminUseCase> {
    return this.http.patch<AdminUseCase>(`${base}/admin/use-cases/${id}`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${base}/admin/use-cases/${id}`);
  }

  listProducts(): Observable<AdminProduct[]> {
    return this.http.get<AdminProduct[]>(`${base}/admin/products`);
  }
}
