import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../models';

interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
  message?: string;
  emailVerificationPreviewToken?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private readonly tokenKey = 'adbridge_token';
  private readonly userKey = 'adbridge_user';

  readonly currentUser = signal<User | null>(this.loadStoredUser());
  readonly isAuthenticated = computed(() => !!this.currentUser() && !!this.getToken());
  readonly userRole = computed(() => this.currentUser()?.role || null);

  private loadStoredUser(): User | null {
    try {
      const raw = localStorage.getItem(this.userKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  register(payload: any): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/register`, payload).pipe(
      tap((res) => this.persistSession(res.token, res.user))
    );
  }

  login(payload: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, payload).pipe(
      tap((res) => this.persistSession(res.token, res.user))
    );
  }

  refreshMe(): Observable<{ success: boolean; user: User }> {
    return this.http.get<{ success: boolean; user: User }>(`${environment.apiUrl}/auth/me`).pipe(
      tap((res) => {
        if (res.user) {
          localStorage.setItem(this.userKey, JSON.stringify(res.user));
          this.currentUser.set(res.user);
        }
      })
    );
  }

  forgotPassword(email: string): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/forgot-password`, { email });
  }

  resetPassword(token: string, password: string): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/reset-password`, { token, password });
  }

  verifyEmail(token: string): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/verify-email`, { token });
  }

  resendVerification(): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/resend-verification`, {});
  }

  updateSettings(payload: any): Observable<{ success: boolean; user: User }> {
    return this.http.put<{ success: boolean; user: User }>(`${environment.apiUrl}/auth/settings`, payload).pipe(
      tap((res) => {
        if (res.user) {
          localStorage.setItem(this.userKey, JSON.stringify(res.user));
          this.currentUser.set(res.user);
        }
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this.currentUser.set(null);
    this.router.navigate(['/auth/login']);
  }

  getDefaultDashboardRoute(role?: string | null): string {
    switch (role) {
      case 'organization':
        return '/dashboard/organization';
      case 'influencer':
        return '/dashboard/influencer';
      case 'freelancer':
        return '/dashboard/freelancer';
      case 'admin':
        return '/admin';
      default:
        return '/feed';
    }
  }

  private persistSession(token: string, user: User): void {
    localStorage.setItem(this.tokenKey, token);
    localStorage.setItem(this.userKey, JSON.stringify(user));
    this.currentUser.set(user);
  }
}

