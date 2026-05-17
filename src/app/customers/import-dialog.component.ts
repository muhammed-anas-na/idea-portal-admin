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
import { FormsModule } from '@angular/forms';
import { CustomersApi } from './customers.api';
import { ImportPersonInput, ImportResult } from './types';

@Component({
  selector: 'fb-import-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="overlay" (click)="onBackdrop($event)">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="import-title">
        <header class="modal-header">
          <h3 id="import-title">Import customers from JSON</h3>
          <button type="button" class="icon-btn" (click)="close.emit()" aria-label="Close">×</button>
        </header>

        <div class="modal-body">
          <p class="hint">
            Paste a <code>aggregate_by_person_enriched.json</code>-style array, or upload a file.
            Each person becomes a customer; interactions are de-duped by URL.
          </p>

          <div class="actions-row">
            <label class="upload">
              Upload file
              <input
                type="file"
                accept="application/json,.json"
                (change)="onFile($event)"
                hidden
              />
            </label>
            <span class="muted-tiny">or paste below</span>
          </div>

          <textarea
            [(ngModel)]="text"
            rows="14"
            placeholder='[{"name": "...", "interactions": [...]}, ...]'
          ></textarea>

          <div class="form-error" *ngIf="error()">{{ error() }}</div>
          <div class="form-success" *ngIf="result() as r">
            Imported.
            Created: <strong>{{ r.createdCustomers }}</strong>,
            matched: <strong>{{ r.matchedCustomers }}</strong>,
            new interactions: <strong>{{ r.insertedInteractions }}</strong>,
            updated: <strong>{{ r.updatedInteractions }}</strong>.
          </div>
        </div>

        <footer class="modal-footer">
          <button type="button" class="btn ghost" (click)="close.emit()">Close</button>
          <button
            type="button"
            class="btn primary"
            [disabled]="loading() || !text().trim()"
            (click)="submit()"
          >
            {{ loading() ? 'Importing…' : 'Import' }}
          </button>
        </footer>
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
        width: min(720px, 92vw);
        max-height: 88vh;
        background: #fff;
        border-radius: 12px;
        box-shadow: 0 20px 60px rgba(9, 31, 102, 0.3);
        display: flex;
        flex-direction: column;
      }
      .modal-header,
      .modal-footer {
        padding: 16px 22px;
        border-bottom: 1px solid var(--fb-border);
        display: flex;
        align-items: center;
      }
      .modal-footer {
        border-bottom: none;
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
        padding: 4px 8px;
      }
      .icon-btn:hover {
        color: var(--fb-navy);
      }
      .modal-body {
        padding: 20px 22px;
        overflow: auto;
      }
      .hint {
        margin: 0 0 14px;
        font-size: 13px;
        color: var(--fb-text-muted);
      }
      .hint code {
        background: var(--fb-tint);
        padding: 1px 6px;
        border-radius: 4px;
        font-size: 12px;
      }
      .actions-row {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 10px;
      }
      .upload {
        display: inline-block;
        background: var(--fb-tint);
        color: var(--fb-navy);
        font-weight: 600;
        font-size: 13px;
        padding: 6px 12px;
        border-radius: 6px;
        cursor: pointer;
      }
      .upload:hover {
        background: #dde4f8;
      }
      .muted-tiny {
        font-size: 12.5px;
        color: var(--fb-text-muted);
      }
      textarea {
        width: 100%;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 12px;
        border: 1px solid var(--fb-border);
        border-radius: 8px;
        padding: 10px 12px;
        resize: vertical;
        min-height: 200px;
        color: var(--fb-text);
        background: #fafbff;
      }
      textarea:focus {
        outline: none;
        border-color: var(--fb-blue);
        box-shadow: 0 0 0 3px rgba(40, 110, 250, 0.15);
      }
      .form-error {
        margin-top: 10px;
        background: #fdecec;
        border: 1px solid #f5c8c8;
        color: var(--fb-danger);
        padding: 8px 12px;
        font-size: 13px;
        border-radius: 8px;
      }
      .form-success {
        margin-top: 10px;
        background: #e7f3ee;
        border: 1px solid #bbdcc7;
        color: #1f6b3e;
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
export class ImportDialogComponent {
  @Output() close = new EventEmitter<void>();
  @Output() imported = new EventEmitter<ImportResult>();

  private readonly api = inject(CustomersApi);

  protected readonly text = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<ImportResult | null>(null);

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.close.emit();
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close.emit();
  }

  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    file.text().then((content) => this.text.set(content));
  }

  protected submit(): void {
    if (this.loading()) return;
    this.error.set(null);
    this.result.set(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(this.text());
    } catch {
      this.error.set('That is not valid JSON.');
      return;
    }
    const persons = this.normalisePersons(parsed);
    if (!persons) {
      this.error.set(
        'Expected an array of {name, interactions[]}, or an object with a "persons" array.',
      );
      return;
    }

    this.loading.set(true);
    this.api.import(persons).subscribe({
      next: (r) => {
        this.loading.set(false);
        this.result.set(r);
        this.imported.emit(r);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        const body = err.error as { message?: string | string[] } | undefined;
        const msg = Array.isArray(body?.message) ? body!.message.join(' ') : body?.message;
        this.error.set(msg || 'Import failed.');
      },
    });
  }

  private normalisePersons(value: unknown): ImportPersonInput[] | null {
    if (Array.isArray(value)) return value as ImportPersonInput[];
    if (value && typeof value === 'object' && Array.isArray((value as { persons?: unknown[] }).persons)) {
      return (value as { persons: ImportPersonInput[] }).persons;
    }
    return null;
  }
}
