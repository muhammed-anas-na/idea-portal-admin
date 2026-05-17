import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AuthShellComponent } from '../auth-shell.component';
import { authFormStyles } from '../auth-form.styles';

@Component({
  selector: 'fb-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AuthShellComponent],
  template: `
    <fb-auth-shell title="Welcome back" subtitle="Sign in to manage your idea portal.">
      <div class="banner" *ngIf="!adminExists()">
        No admin account exists yet.
        <a routerLink="/signup">Create the bootstrap admin →</a>
      </div>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <label>
          Email
          <input
            type="email"
            formControlName="email"
            autocomplete="email"
            placeholder="you@feebak.com"
            [attr.aria-invalid]="showError('email') || null"
          />
          <span class="field-error" *ngIf="showError('email')">
            Enter a valid email address.
          </span>
        </label>

        <label>
          Password
          <input
            type="password"
            formControlName="password"
            autocomplete="current-password"
            placeholder="Your password"
            [attr.aria-invalid]="showError('password') || null"
          />
          <span class="field-error" *ngIf="showError('password')">
            Password is required.
          </span>
        </label>

        <div class="form-error" *ngIf="serverError()">{{ serverError() }}</div>

        <button type="submit" [disabled]="loading()">
          {{ loading() ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <p class="form-footer">
        First time here?
        <a routerLink="/signup">Create the admin account</a>
      </p>
    </fb-auth-shell>
  `,
  styles: [
    authFormStyles,
    `
      .banner {
        background: #fff5e0;
        border: 1px solid #f1d28b;
        color: #8a5a00;
        padding: 10px 12px;
        border-radius: 8px;
        font-size: 13.5px;
        margin-bottom: 16px;
      }
      .banner a {
        font-weight: 700;
      }
    `,
  ],
})
export class LoginComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly adminExists = signal(true);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.auth.adminExists().subscribe({
      next: ({ exists }) => this.adminExists.set(exists),
      error: () => this.adminExists.set(true),
    });
  }

  protected showError(name: 'email' | 'password'): boolean {
    const ctrl = this.form.controls[name];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  protected submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }
    this.serverError.set(null);
    this.loading.set(true);
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/customers']);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.serverError.set(this.extractError(err));
      },
    });
  }

  private extractError(err: HttpErrorResponse): string {
    const body = err.error as { message?: string | string[] } | undefined;
    if (body?.message) {
      return Array.isArray(body.message) ? body.message.join(' ') : body.message;
    }
    return 'Sign-in failed. Please try again.';
  }
}
