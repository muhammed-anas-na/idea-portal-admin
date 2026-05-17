import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AdminProfile {
  id: string;
  email: string;
}

interface AuthResponse {
  accessToken: string;
  admin: AdminProfile;
}

const TOKEN_KEY = 'feebak.admin.access';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly accessTokenSignal = signal<string | null>(this.readToken());
  private readonly adminSignal = signal<AdminProfile | null>(null);

  readonly accessToken = this.accessTokenSignal.asReadonly();
  readonly admin = this.adminSignal.asReadonly();
  readonly isAuthenticated = computed(() => this.accessTokenSignal() !== null);

  adminExists(): Observable<{ exists: boolean }> {
    return this.http.get<{ exists: boolean }>(`${environment.apiBaseUrl}/auth/admin-exists`);
  }

  signup(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(
        `${environment.apiBaseUrl}/auth/signup`,
        { email, password },
        { withCredentials: true },
      )
      .pipe(tap((res) => this.persistAuth(res)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(
        `${environment.apiBaseUrl}/auth/login`,
        { email, password },
        { withCredentials: true },
      )
      .pipe(tap((res) => this.persistAuth(res)));
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(`${environment.apiBaseUrl}/auth/logout`, {}, { withCredentials: true })
      .pipe(
        tap(() => {
          this.clearLocal();
        }),
      );
  }

  rehydrate(): void {
    if (!this.accessTokenSignal()) return;
    this.http.get<AdminProfile>(`${environment.apiBaseUrl}/auth/me`).subscribe({
      next: (admin) => this.adminSignal.set(admin),
      error: () => this.clearLocal(),
    });
  }

  clearLocal(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.accessTokenSignal.set(null);
    this.adminSignal.set(null);
  }

  private persistAuth(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    this.accessTokenSignal.set(res.accessToken);
    this.adminSignal.set(res.admin);
  }

  private readToken(): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  }
}
