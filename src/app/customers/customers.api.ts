import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  CustomerDetail,
  CustomerListItem,
  CustomerPage,
  CustomerStatus,
  ImportPersonInput,
  ImportResult,
  Interaction,
  InteractionAnswer,
  InteractionKind,
  LinkActivity,
  TrackingLink,
} from './types';

const base = environment.apiBaseUrl;

@Injectable({ providedIn: 'root' })
export class CustomersApi {
  private readonly http = inject(HttpClient);

  list(): Observable<CustomerListItem[]> {
    return this.http.get<CustomerListItem[]>(`${base}/admin/customers`);
  }

  detail(id: string): Observable<CustomerDetail> {
    return this.http.get<CustomerDetail>(`${base}/admin/customers/${id}`);
  }

  create(payload: { name: string; email?: string; notes?: string }): Observable<CustomerDetail> {
    return this.http.post<CustomerDetail>(`${base}/admin/customers`, payload);
  }

  update(
    id: string,
    payload: { name?: string; email?: string; notes?: string; status?: CustomerStatus },
  ): Observable<CustomerDetail> {
    return this.http.patch<CustomerDetail>(`${base}/admin/customers/${id}`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${base}/admin/customers/${id}`);
  }

  listLinks(customerId: string): Observable<TrackingLink[]> {
    return this.http.get<TrackingLink[]>(`${base}/admin/tracking-links/customer/${customerId}`);
  }

  createLink(customerId: string, label?: string, interactionId?: string): Observable<TrackingLink> {
    return this.http.post<TrackingLink>(`${base}/admin/tracking-links`, {
      customerId,
      label: label || undefined,
      interactionId: interactionId || undefined,
    });
  }

  deleteLink(linkId: string): Observable<void> {
    return this.http.delete<void>(`${base}/admin/tracking-links/${linkId}`);
  }

  getLinkActivity(linkId: string): Observable<LinkActivity> {
    return this.http.get<LinkActivity>(`${base}/admin/tracking-links/${linkId}/activity`);
  }

  upsertPage(
    id: string,
    payload: { introHtml?: string; outroHtml?: string; accentColor?: string; calendlyUrl?: string | null; isPublished?: boolean },
  ): Observable<CustomerPage> {
    return this.http.put<CustomerPage>(`${base}/admin/customers/${id}/page`, payload);
  }

  import(persons: ImportPersonInput[]): Observable<ImportResult> {
    return this.http.post<ImportResult>(`${base}/admin/customers/import`, { persons });
  }

  addInteraction(
    customerId: string,
    payload: {
      sourceUrl: string;
      kind: InteractionKind;
      title: string;
      body?: string;
      occurredOn?: string;
      sortOrder?: number;
    },
  ): Observable<Interaction> {
    return this.http.post<Interaction>(
      `${base}/admin/customers/${customerId}/interactions`,
      payload,
    );
  }

  updateInteraction(
    id: string,
    payload: {
      sourceUrl: string;
      kind: InteractionKind;
      title: string;
      body?: string;
      occurredOn?: string;
      sortOrder?: number;
    },
  ): Observable<Interaction> {
    return this.http.put<Interaction>(`${base}/admin/interactions/${id}`, payload);
  }

  removeInteraction(id: string): Observable<void> {
    return this.http.delete<void>(`${base}/admin/interactions/${id}`);
  }

  upsertAnswer(
    interactionId: string,
    payload: { contentHtml: string; productId?: string | null; isPublished?: boolean },
  ): Observable<InteractionAnswer> {
    return this.http.put<InteractionAnswer>(
      `${base}/admin/interactions/${interactionId}/answer`,
      payload,
    );
  }

  removeAnswer(interactionId: string): Observable<void> {
    return this.http.delete<void>(`${base}/admin/interactions/${interactionId}/answer`);
  }
}
