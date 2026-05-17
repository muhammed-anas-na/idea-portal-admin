import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CustomersApi } from './customers.api';
import {
  CustomerDetail,
  CustomerStatus,
  Interaction,
  InteractionKind,
} from './types';

interface InteractionFormState {
  sourceUrl: string;
  kind: InteractionKind;
  title: string;
  body: string;
  occurredOn: string;
  sortOrder: number;
}

const KINDS: InteractionKind[] = ['post', 'comment', 'reply', 'vote'];
const STATUSES: CustomerStatus[] = ['draft', 'ready', 'published'];

function emptyInteraction(): InteractionFormState {
  return { sourceUrl: '', kind: 'post', title: '', body: '', occurredOn: '', sortOrder: 0 };
}

function toFormState(it: Interaction): InteractionFormState {
  return {
    sourceUrl: it.sourceUrl,
    kind: it.kind,
    title: it.title,
    body: it.body ?? '',
    occurredOn: it.occurredOn ? it.occurredOn.slice(0, 10) : '',
    sortOrder: it.sortOrder ?? 0,
  };
}

@Component({
  selector: 'fb-customer-data-input',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  template: `
    <section class="card">
      <h3>Customer info</h3>
      <div class="grid-2">
        <label>
          Name
          <input [(ngModel)]="form.name" (blur)="autosave()" />
        </label>
        <label>
          Email
          <input type="email" [(ngModel)]="form.email" (blur)="autosave()" placeholder="optional" />
        </label>
        <label>
          Status
          <select [(ngModel)]="form.status" (change)="autosave()">
            <option *ngFor="let s of statuses" [value]="s">{{ s }}</option>
          </select>
        </label>
        <label class="full">
          Notes
          <textarea [(ngModel)]="form.notes" (blur)="autosave()" rows="2"></textarea>
        </label>
      </div>
      <div class="card-foot">
        <span class="muted-tiny">{{ saveStatus() }}</span>
      </div>
    </section>

    <section class="card">
      <header class="card-head">
        <h3>Interactions ({{ data.interactions.length }})</h3>
        <button class="btn ghost" type="button" (click)="startAdd()">+ Add interaction</button>
      </header>

      <div *ngIf="addingNew()" class="row-edit">
        <ng-container *ngTemplateOutlet="editForm; context: { $implicit: newForm }" />
        <div class="row-edit-foot">
          <button class="btn ghost" type="button" (click)="cancelAdd()">Cancel</button>
          <button class="btn primary" type="button" (click)="saveNew()" [disabled]="busy()">
            {{ busy() ? 'Adding…' : 'Add interaction' }}
          </button>
        </div>
      </div>

      <ul class="rows">
        <li *ngFor="let it of data.interactions; trackBy: trackById" class="row">
          <ng-container *ngIf="editingId() !== it.id">
            <div class="row-meta">
              <span class="kind" [attr.data-kind]="it.kind">{{ it.kind }}</span>
              <span class="date" *ngIf="it.occurredOn">{{ it.occurredOn | date: 'mediumDate' }}</span>
              <span class="muted-tiny" *ngIf="it.sourceId">{{ it.sourceId }}</span>
              <a [href]="it.sourceUrl" target="_blank" rel="noopener" class="src">↗</a>
            </div>
            <div class="row-title">{{ it.title }}</div>
            <p *ngIf="it.body" class="row-body">{{ it.body }}</p>
          </ng-container>

          <ng-container *ngIf="editingId() === it.id">
            <ng-container *ngTemplateOutlet="editForm; context: { $implicit: editForm$ }" />
            <div class="row-edit-foot">
              <button class="btn ghost" type="button" (click)="cancelEdit()">Cancel</button>
              <button class="btn primary" type="button" (click)="saveEdit(it.id)" [disabled]="busy()">
                {{ busy() ? 'Saving…' : 'Save' }}
              </button>
            </div>
          </ng-container>
        </li>
      </ul>
    </section>

    <ng-template #editForm let-state>
      <div class="grid-2">
        <label class="full">
          URL
          <input [(ngModel)]="state.sourceUrl" placeholder="https://genesyscloud.ideas.aha.io/ideas/..." />
        </label>
        <label>
          Type
          <select [(ngModel)]="state.kind">
            <option *ngFor="let k of kinds" [value]="k">{{ k }}</option>
          </select>
        </label>
        <label>
          Date
          <input type="date" [(ngModel)]="state.occurredOn" />
        </label>
        <label class="full">
          Title
          <input [(ngModel)]="state.title" />
        </label>
        <label class="full">
          Body
          <textarea [(ngModel)]="state.body" rows="3"></textarea>
        </label>
        <label>
          Sort order
          <input type="number" [(ngModel)]="state.sortOrder" />
        </label>
      </div>
    </ng-template>

    <div class="form-error" *ngIf="error()">{{ error() }}</div>
  `,
  styles: [
    `
      .card {
        background: #fff;
        border: 1px solid var(--fb-border);
        border-radius: 12px;
        padding: 22px 24px;
        margin-bottom: 18px;
      }
      .card h3 {
        margin: 0 0 14px;
        font-size: 16px;
        color: var(--fb-navy);
      }
      .card-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 14px;
      }
      .card-head h3 {
        margin: 0;
      }
      .card-foot {
        margin-top: 8px;
      }
      .grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
      }
      .grid-2 .full {
        grid-column: 1 / -1;
      }
      label {
        display: grid;
        gap: 6px;
        font-size: 13px;
        font-weight: 600;
        color: var(--fb-navy);
      }
      input,
      select,
      textarea {
        appearance: none;
        border: 1px solid var(--fb-border);
        border-radius: 7px;
        padding: 8px 10px;
        font-size: 13.5px;
        font-family: inherit;
        color: var(--fb-text);
        background: #fff;
        font-weight: 400;
      }
      input:focus,
      select:focus,
      textarea:focus {
        outline: none;
        border-color: var(--fb-blue);
        box-shadow: 0 0 0 3px rgba(40, 110, 250, 0.15);
      }
      .rows {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        gap: 10px;
      }
      .row {
        border: 1px solid var(--fb-border);
        border-radius: 8px;
        padding: 12px 16px;
        background: #fff;
      }
      .row-meta {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 12px;
        color: var(--fb-text-muted);
        margin-bottom: 4px;
        flex-wrap: wrap;
      }
      .src {
        margin-left: auto;
        color: var(--fb-text-muted);
        text-decoration: none;
      }
      .src:hover {
        color: var(--fb-blue);
      }
      .kind {
        text-transform: uppercase;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.06em;
        padding: 2px 6px;
        border-radius: 3px;
        background: var(--fb-tint);
        color: var(--fb-navy);
      }
      .kind[data-kind='post'] {
        background: #e6efff;
        color: #1a4ec0;
      }
      .kind[data-kind='comment'] {
        background: #f0e6ff;
        color: #5e3aaa;
      }
      .kind[data-kind='reply'] {
        background: #ffe9e9;
        color: #a83232;
      }
      .kind[data-kind='vote'] {
        background: #e7f3ee;
        color: #1f6b3e;
      }
      .row-title {
        font-weight: 700;
        color: var(--fb-navy);
        margin: 4px 0;
      }
      .row-body {
        margin: 0;
        font-size: 13.5px;
        color: var(--fb-text-muted);
        white-space: pre-line;
        max-height: 6em;
        overflow: hidden;
      }
      .row-actions {
        display: flex;
        gap: 6px;
        margin-top: 8px;
      }
      .row-edit {
        background: #fafbff;
        border: 1px dashed var(--fb-border);
        border-radius: 8px;
        padding: 12px 16px;
        margin-bottom: 10px;
      }
      .row-edit-foot {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 12px;
      }
      .link-btn {
        background: transparent;
        border: none;
        color: var(--fb-blue);
        cursor: pointer;
        padding: 2px 8px;
        font-size: 12.5px;
        font-weight: 600;
        font-family: inherit;
      }
      .link-btn:hover {
        text-decoration: underline;
      }
      .link-btn.danger {
        color: var(--fb-danger);
      }
      .btn {
        font-weight: 700;
        font-size: 13px;
        border-radius: 7px;
        padding: 8px 14px;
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
      .form-error {
        background: #fdecec;
        border: 1px solid #f5c8c8;
        color: var(--fb-danger);
        padding: 8px 12px;
        font-size: 13px;
        border-radius: 8px;
      }
      .muted-tiny {
        color: var(--fb-text-muted);
        font-size: 12px;
      }
    `,
  ],
})
export class CustomerDataInputComponent {
  @Input({ required: true }) data!: CustomerDetail;
  @Output() changed = new EventEmitter<void>();

  private readonly api = inject(CustomersApi);

  protected readonly kinds = KINDS;
  protected readonly statuses = STATUSES;

  protected form = {
    name: '',
    email: '',
    status: 'draft' as CustomerStatus,
    notes: '',
  };

  protected readonly newForm = signal(emptyInteraction());
  protected readonly editForm$ = signal(emptyInteraction());
  protected readonly editingId = signal<string | null>(null);
  protected readonly addingNew = signal(false);
  protected readonly busy = signal(false);
  protected readonly saveStatus = signal('Saved');
  protected readonly error = signal<string | null>(null);

  ngOnChanges(): void {
    if (!this.data) return;
    this.form = {
      name: this.data.name,
      email: this.data.email ?? '',
      status: this.data.status,
      notes: this.data.notes ?? '',
    };
  }

  protected autosave(): void {
    if (!this.data) return;
    const payload = {
      name: this.form.name.trim(),
      email: this.form.email.trim() || undefined,
      notes: this.form.notes,
      status: this.form.status,
    };
    if (
      payload.name === this.data.name &&
      (payload.email ?? null) === (this.data.email ?? null) &&
      (payload.notes ?? '') === (this.data.notes ?? '') &&
      payload.status === this.data.status
    ) {
      return;
    }
    this.saveStatus.set('Saving…');
    this.api.update(this.data.id, payload).subscribe({
      next: () => {
        this.saveStatus.set('Saved ✓');
        this.changed.emit();
      },
      error: (err: HttpErrorResponse) => {
        this.saveStatus.set('');
        this.error.set(this.extractError(err));
      },
    });
  }

  protected startAdd(): void {
    this.addingNew.set(true);
    this.newForm.set(emptyInteraction());
  }

  protected cancelAdd(): void {
    this.addingNew.set(false);
  }

  protected saveNew(): void {
    if (this.busy()) return;
    const f = this.newForm();
    this.busy.set(true);
    this.error.set(null);
    this.api
      .addInteraction(this.data.id, {
        sourceUrl: f.sourceUrl.trim(),
        kind: f.kind,
        title: f.title.trim(),
        body: f.body.trim() || undefined,
        occurredOn: f.occurredOn || undefined,
        sortOrder: f.sortOrder,
      })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.addingNew.set(false);
          this.changed.emit();
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.error.set(this.extractError(err));
        },
      });
  }

  protected startEdit(it: Interaction): void {
    this.editingId.set(it.id);
    this.editForm$.set(toFormState(it));
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected saveEdit(id: string): void {
    if (this.busy()) return;
    const f = this.editForm$();
    this.busy.set(true);
    this.error.set(null);
    this.api
      .updateInteraction(id, {
        sourceUrl: f.sourceUrl.trim(),
        kind: f.kind,
        title: f.title.trim(),
        body: f.body.trim() || undefined,
        occurredOn: f.occurredOn || undefined,
        sortOrder: f.sortOrder,
      })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.editingId.set(null);
          this.changed.emit();
        },
        error: (err: HttpErrorResponse) => {
          this.busy.set(false);
          this.error.set(this.extractError(err));
        },
      });
  }

  protected remove(it: Interaction): void {
    if (!confirm(`Delete this interaction?`)) return;
    this.api.removeInteraction(it.id).subscribe({
      next: () => this.changed.emit(),
      error: () => alert('Failed to delete.'),
    });
  }

  protected trackById(_: number, it: Interaction): string {
    return it.id;
  }

  private extractError(err: HttpErrorResponse): string {
    const body = err.error as { message?: string | string[] } | undefined;
    if (body?.message) {
      return Array.isArray(body.message) ? body.message.join(' ') : body.message;
    }
    return 'Save failed.';
  }
}
