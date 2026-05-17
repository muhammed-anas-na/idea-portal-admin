import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AuthShellComponent } from '../auth-shell.component';
import { authFormStyles } from '../auth-form.styles';

const matchPasswords: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const password = group.get('password')?.value as string | undefined;
  const confirm = group.get('confirm')?.value as string | undefined;
  if (!confirm) return null;
  return password === confirm ? null : { mismatch: true };
};

@Component({
  selector: 'fb-signup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AuthShellComponent],
  template: `
    <fb-auth-shell
      title="Create your admin account"
      subtitle="This is a one-time bootstrap. Only one admin can be created here."
    >
      <div class="form-error" *ngIf="bootstrapClosed()">
        An admin already exists. Please <a routerLink="/login">sign in</a> instead.
      </div>

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate *ngIf="!bootstrapClosed()">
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
            autocomplete="new-password"
            placeholder="At least 8 characters"
            [attr.aria-invalid]="showError('password') || null"
          />
          <span class="field-error" *ngIf="showError('password')">
            Password must be at least 8 characters.
          </span>
        </label>

        <label>
          Confirm password
          <input
            type="password"
            formControlName="confirm"
            autocomplete="new-password"
            placeholder="Repeat your password"
            [attr.aria-invalid]="showMismatch() || null"
          />
          <span class="field-error" *ngIf="showMismatch()">Passwords don't match.</span>
        </label>

        <div class="form-error" *ngIf="serverError()">{{ serverError() }}</div>

        <button type="submit" [disabled]="loading()">
          {{ loading() ? 'Creating…' : 'Create admin' }}
        </button>
      </form>

      <p class="form-footer">
        Already have an admin? <a routerLink="/login">Sign in</a>
      </p>
    </fb-auth-shell>
  `,
  styles: [authFormStyles],
})
export class SignupComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly bootstrapClosed = signal(false);

  protected readonly form = this.fb.nonNullable.group(
    {
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirm: ['', [Validators.required]],
    },
    { validators: matchPasswords },
  );

  ngOnInit(): void {
    this.auth.adminExists().subscribe({
      next: ({ exists }) => this.bootstrapClosed.set(exists),
      error: () => this.bootstrapClosed.set(false),
    });
  }

  protected showError(name: 'email' | 'password'): boolean {
    const ctrl = this.form.controls[name];
    return ctrl.invalid && (ctrl.dirty || ctrl.touched);
  }

  protected showMismatch(): boolean {
    const confirm = this.form.controls.confirm;
    return (
      this.form.hasError('mismatch') &&
      (confirm.dirty || confirm.touched) &&
      !!confirm.value
    );
  }

  protected submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }
    this.serverError.set(null);
    this.loading.set(true);
    const { email, password } = this.form.getRawValue();
    this.auth.signup(email, password).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/customers']);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        if (err.status === 403) {
          this.bootstrapClosed.set(true);
          return;
        }
        this.serverError.set(this.extractError(err));
      },
    });
  }

  private extractError(err: HttpErrorResponse): string {
    const body = err.error as { message?: string | string[] } | undefined;
    if (body?.message) {
      return Array.isArray(body.message) ? body.message.join(' ') : body.message;
    }
    return 'Could not create the admin. Please try again.';
  }
}
