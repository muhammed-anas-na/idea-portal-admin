import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  EventEmitter,
  HostListener,
  Output,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CustomersApi } from './customers.api';
import { CustomerDetail } from './types';

@Component({
  selector: 'fb-add-customer-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="overlay" (click)="onBackdrop($event)">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="add-title">
        <header class="modal-header">
          <h3 id="add-title">Add a customer</h3>
          <button type="button" class="icon-btn" (click)="close.emit()" aria-label="Close">×</button>
        </header>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="modal-body">
            <label>
              Name<span class="req">*</span>
              <input formControlName="name" placeholder="Jane Doe" autocomplete="off" />
            </label>

            <label>
              Email <span class="muted-tiny">(optional, can be added later)</span>
              <input formControlName="email" type="email" autocomplete="off" />
            </label>

            <label>
              Notes
              <textarea formControlName="notes" rows="3"></textarea>
            </label>

            <div class="form-error" *ngIf="error()">{{ error() }}</div>
          </div>

          <footer class="modal-footer">
            <button type="button" class="btn ghost" (click)="close.emit()">Cancel</button>
            <button type="submit" class="btn primary" [disabled]="loading() || form.invalid">
              {{ loading() ? 'Creating…' : 'Create customer' }}
            </button>
          </footer>
        </form>
      </div>
    </div>
  `,
  styles: [
    `
      .overlay {
        position: fixed;
        inset: 0;
        background: rgba(9, 31, 102, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
      }
      .modal {
        width: min(520px, 92vw);
        background: #fff;
        border-radius: 12px;
        box-shadow: 0 20px 60px rgba(9, 31, 102, 0.3);
        display: flex;
        flex-direction: column;
      }
      .modal-header,
      .modal-footer {
        padding: 16px 22px;
        display: flex;
        align-items: center;
      }
      .modal-header {
        border-bottom: 1px solid var(--fb-border);
      }
      .modal-footer {
        border-top: 1px solid var(--fb-border);
        justify-content: flex-end;
        gap: 10px;
      }
      .modal-header h3 {
        margin: 0;
        font-size: 17px;
        color: var(--fb-navy);
        flex: 1;
      }
      .icon-btn {
        background: transparent;
        border: none;
        font-size: 22px;
        line-height: 1;
        cursor: pointer;
        color: var(--fb-text-muted);
      }
      .modal-body {
        padding: 20px 22px;
        display: grid;
        gap: 16px;
      }
      label {
        display: grid;
        gap: 6px;
        font-size: 13.5px;
        font-weight: 600;
        color: var(--fb-navy);
      }
      input,
      textarea {
        appearance: none;
        border: 1px solid var(--fb-border);
        border-radius: 8px;
        padding: 10px 12px;
        font-size: 14px;
        font-family: inherit;
        color: var(--fb-text);
        background: #fff;
        font-weight: 400;
      }
      input:focus,
      textarea:focus {
        outline: none;
        border-color: var(--fb-blue);
        box-shadow: 0 0 0 3px rgba(40, 110, 250, 0.15);
      }
      .req {
        color: var(--fb-danger);
        margin-left: 2px;
      }
      .muted-tiny {
        color: var(--fb-text-muted);
        font-weight: 400;
        font-size: 12px;
      }
      .form-error {
        background: #fdecec;
        border: 1px solid #f5c8c8;
        color: var(--fb-danger);
        padding: 8px 12px;
        font-size: 13px;
        border-radius: 8px;
      }
      .btn {
        font-weight: 700;
        font-size: 13.5px;
        border-radius: 8px;
        padding: 9px 16px;
        cursor: pointer;
        border: none;
      }
      .btn.primary {
        background: var(--fb-blue);
        color: #fff;
      }
      .btn.primary:hover:not(:disabled) {
        background: var(--fb-blue-hover);
      }
      .btn.primary:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .btn.ghost {
        background: transparent;
        color: var(--fb-text-muted);
        border: 1px solid var(--fb-border);
      }
      .btn.ghost:hover {
        background: var(--fb-tint);
        color: var(--fb-navy);
      }
    `,
  ],
})
export class AddCustomerDialogComponent {
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<CustomerDetail>();

  private readonly api = inject(CustomersApi);
  private readonly fb = inject(FormBuilder);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    email: ['', [Validators.email]],
    notes: ['', [Validators.maxLength(2000)]],
  });

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.close.emit();
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close.emit();
  }

  protected submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, email, notes } = this.form.getRawValue();
    this.error.set(null);
    this.loading.set(true);
    this.api
      .create({
        name: name.trim(),
        email: email.trim() || undefined,
        notes: notes.trim() || undefined,
      })
      .subscribe({
        next: (c) => {
          this.loading.set(false);
          this.created.emit(c);
        },
        error: (err: HttpErrorResponse) => {
          this.loading.set(false);
          const body = err.error as { message?: string | string[] } | undefined;
          const msg = Array.isArray(body?.message) ? body!.message.join(' ') : body?.message;
          this.error.set(msg || 'Could not create customer.');
        },
      });
  }
}
