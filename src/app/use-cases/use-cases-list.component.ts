import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UseCasesApi } from './use-cases.api';
import { AdminProduct, AdminUseCase } from '../customers/types';

interface UseCaseForm {
  title: string;
  summary: string;
  contentHtml: string;
  productId: string;
  sortOrder: number;
  isPublished: boolean;
}

const emptyForm = (): UseCaseForm => ({
  title: '',
  summary: '',
  contentHtml: '',
  productId: '',
  sortOrder: 0,
  isPublished: false,
});

@Component({
  selector: 'fb-use-cases-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page">
      <div class="page-head">
        <div>
          <h1>Use Cases</h1>
          <p class="page-sub">Global use-case documents shown on every customer portal.</p>
        </div>
        <button class="btn-primary" type="button" (click)="startNew()" *ngIf="!editingId() && !creatingNew()">
          + New use case
        </button>
      </div>

      <!-- Inline create form -->
      <div class="form-card" *ngIf="creatingNew()">
        <h2 class="form-title">New use case</h2>
        <ng-container *ngTemplateOutlet="formTpl; context: { $implicit: newForm }"></ng-container>
        <div class="form-actions">
          <button class="btn-primary" type="button" (click)="saveNew()" [disabled]="saving()">
            {{ saving() ? 'Creating…' : 'Create' }}
          </button>
          <button class="btn-ghost" type="button" (click)="cancelNew()">Cancel</button>
        </div>
        <div class="form-error" *ngIf="formError()">{{ formError() }}</div>
      </div>

      <div class="loading" *ngIf="loading()">Loading…</div>
      <div class="page-error" *ngIf="loadError()">{{ loadError() }}</div>

      <!-- List -->
      <div class="use-case-list" *ngIf="!loading()">
        <div class="empty" *ngIf="items().length === 0 && !creatingNew()">
          No use cases yet. Create one above to get started.
        </div>

        <div class="uc-row" *ngFor="let uc of items()">
          <!-- View mode -->
          <ng-container *ngIf="editingId() !== uc.id">
            <div class="uc-info">
              <div class="uc-title-row">
                <span class="uc-title">{{ uc.title }}</span>
                <span class="pill" [class.pill-published]="uc.isPublished" [class.pill-draft]="!uc.isPublished">
                  {{ uc.isPublished ? 'Published' : 'Draft' }}
                </span>
                <span *ngIf="uc.product" class="product-tag">{{ uc.product.name }}</span>
              </div>
              <p class="uc-summary" *ngIf="uc.summary">{{ uc.summary }}</p>
            </div>
            <div class="uc-actions">
              <button class="action-btn" type="button" (click)="togglePublish(uc)">
                {{ uc.isPublished ? 'Unpublish' : 'Publish' }}
              </button>
              <button class="action-btn" type="button" (click)="startEdit(uc)">Edit</button>
              <button class="action-btn danger" type="button" (click)="remove(uc.id)">Delete</button>
            </div>
          </ng-container>

          <!-- Edit mode -->
          <div class="edit-block" *ngIf="editingId() === uc.id">
            <h3 class="edit-title">Editing: {{ uc.title }}</h3>
            <ng-container *ngTemplateOutlet="formTpl; context: { $implicit: editForm }"></ng-container>
            <div class="form-actions">
              <button class="btn-primary" type="button" (click)="saveEdit(uc.id)" [disabled]="saving()">
                {{ saving() ? 'Saving…' : 'Save changes' }}
              </button>
              <button class="btn-ghost" type="button" (click)="cancelEdit()">Cancel</button>
            </div>
            <div class="form-error" *ngIf="formError()">{{ formError() }}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Shared form template -->
    <ng-template #formTpl let-f>
      <div class="field-row">
        <div class="field">
          <label>Title *</label>
          <input type="text" [(ngModel)]="f.title" placeholder="Use case title" maxlength="300" />
        </div>
        <div class="field field-sm">
          <label>Sort order</label>
          <input type="number" [(ngModel)]="f.sortOrder" min="0" />
        </div>
      </div>
      <div class="field">
        <label>Summary (shown on card)</label>
        <textarea [(ngModel)]="f.summary" rows="2" placeholder="One-sentence description…" maxlength="500"></textarea>
      </div>
      <div class="field">
        <label>Content HTML *</label>
        <textarea [(ngModel)]="f.contentHtml" rows="8" placeholder="<p>Paste or write rich HTML content here…</p>"></textarea>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Product</label>
          <select [(ngModel)]="f.productId">
            <option value="">— None —</option>
            <option *ngFor="let p of products()" [value]="p.id">{{ p.name }}</option>
          </select>
        </div>
        <div class="field field-check">
          <label class="check-label">
            <input type="checkbox" [(ngModel)]="f.isPublished" />
            Publish immediately
          </label>
        </div>
      </div>
    </ng-template>
  `,
  styles: [`
    .page { max-width: 900px; margin: 0 auto; padding: 28px 28px 80px; }
    .page-head {
      display: flex; justify-content: space-between; align-items: flex-start;
      gap: 20px; margin-bottom: 24px; flex-wrap: wrap;
    }
    .page-head h1 { font-size: 24px; font-weight: 800; color: var(--fb-navy); margin: 0 0 4px; }
    .page-sub { font-size: 13.5px; color: var(--fb-text-muted); margin: 0; }
    .loading { color: var(--fb-text-muted); padding: 40px 0; text-align: center; }
    .page-error { background: #fdecec; border: 1px solid #f5c8c8; color: var(--fb-danger); padding: 12px 16px; border-radius: 8px; margin-bottom: 16px; }

    .btn-primary {
      background: var(--fb-blue); color: #fff; border: none; border-radius: 7px;
      padding: 9px 18px; font-size: 13.5px; font-weight: 700; cursor: pointer; font-family: inherit;
    }
    .btn-primary:hover { background: #1a5de0; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-ghost {
      background: transparent; border: 1px solid var(--fb-border); border-radius: 7px;
      padding: 8px 16px; font-size: 13.5px; font-weight: 600; color: var(--fb-navy);
      cursor: pointer; font-family: inherit;
    }
    .btn-ghost:hover { background: var(--fb-tint); }

    /* Form card */
    .form-card {
      background: #fff; border: 1px solid var(--fb-border); border-radius: 12px;
      padding: 22px 24px; margin-bottom: 20px;
    }
    .form-title { font-size: 16px; font-weight: 800; color: var(--fb-navy); margin: 0 0 18px; }
    .field { display: flex; flex-direction: column; gap: 5px; flex: 1; }
    .field-sm { max-width: 120px; }
    .field label {
      font-size: 11.5px; font-weight: 700; text-transform: uppercase;
      letter-spacing: 0.05em; color: var(--fb-text-muted);
    }
    .field input[type=text], .field input[type=number], .field textarea, .field select {
      border: 1px solid var(--fb-border); border-radius: 7px; padding: 8px 12px;
      font-size: 13.5px; font-family: inherit; color: var(--fb-navy); background: #fff;
    }
    .field input:focus, .field textarea:focus, .field select:focus {
      outline: none; border-color: var(--fb-blue); box-shadow: 0 0 0 3px rgba(40,110,250,0.1);
    }
    .field textarea { resize: vertical; }
    .field-row { display: flex; gap: 14px; margin-bottom: 14px; flex-wrap: wrap; }
    .field { margin-bottom: 14px; }
    .field-row .field { margin-bottom: 0; }
    .field-check { justify-content: flex-end; padding-bottom: 2px; }
    .check-label { display: flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600; color: var(--fb-navy); cursor: pointer; text-transform: none; letter-spacing: 0; }
    .form-actions { display: flex; gap: 10px; margin-top: 6px; }
    .form-error { margin-top: 10px; color: var(--fb-danger); font-size: 13px; }

    /* List */
    .use-case-list { display: flex; flex-direction: column; gap: 0; }
    .empty { padding: 40px 0; text-align: center; color: var(--fb-text-muted); font-size: 14px; }
    .uc-row {
      background: #fff; border: 1px solid var(--fb-border); border-radius: 12px;
      padding: 16px 20px; margin-bottom: 10px;
      display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;
    }
    .uc-info { flex: 1; min-width: 0; }
    .uc-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 4px; }
    .uc-title { font-size: 15px; font-weight: 700; color: var(--fb-navy); }
    .pill {
      font-size: 11px; font-weight: 700; padding: 2px 9px; border-radius: 999px;
      text-transform: capitalize;
    }
    .pill-published { background: #e7f3ee; color: #1f6b3e; }
    .pill-draft { background: #f0f1f5; color: var(--fb-text-muted); }
    .product-tag { font-size: 11.5px; color: var(--fb-blue); background: #eef3ff; padding: 2px 8px; border-radius: 999px; }
    .uc-summary { font-size: 13px; color: var(--fb-text-muted); margin: 0; }
    .uc-actions { display: flex; gap: 6px; align-items: center; flex-shrink: 0; }
    .action-btn {
      background: transparent; border: 1px solid var(--fb-border); border-radius: 5px;
      padding: 4px 10px; font-size: 12px; font-weight: 600; color: var(--fb-blue);
      cursor: pointer; font-family: inherit; white-space: nowrap;
    }
    .action-btn:hover { background: #eef3ff; }
    .action-btn.danger { color: var(--fb-danger); border-color: #f5c8c8; }
    .action-btn.danger:hover { background: #fdecec; }

    /* Edit block inside row */
    .edit-block { width: 100%; }
    .edit-title { font-size: 14px; font-weight: 700; color: var(--fb-navy); margin: 0 0 14px; }
  `],
})
export class UseCasesListComponent implements OnInit {
  private readonly api = inject(UseCasesApi);

  protected readonly items = signal<AdminUseCase[]>([]);
  protected readonly products = signal<AdminProduct[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly creatingNew = signal(false);
  protected readonly editingId = signal<string | null>(null);

  protected newForm: UseCaseForm = emptyForm();
  protected editForm: UseCaseForm = emptyForm();

  ngOnInit(): void {
    this.api.listProducts().subscribe({ next: (p) => this.products.set(p) });
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set('Could not load use cases.');
        this.loading.set(false);
      },
    });
  }

  protected startNew(): void {
    this.newForm = emptyForm();
    this.formError.set(null);
    this.creatingNew.set(true);
  }

  protected cancelNew(): void { this.creatingNew.set(false); }

  protected saveNew(): void {
    if (!this.newForm.title.trim() || !this.newForm.contentHtml.trim()) {
      this.formError.set('Title and content are required.');
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.api.create({
      title: this.newForm.title.trim(),
      summary: this.newForm.summary.trim() || undefined,
      contentHtml: this.newForm.contentHtml.trim(),
      productId: this.newForm.productId || undefined,
      sortOrder: this.newForm.sortOrder,
      isPublished: this.newForm.isPublished,
    }).subscribe({
      next: (uc) => {
        this.items.update((prev) => [uc, ...prev]);
        this.creatingNew.set(false);
        this.saving.set(false);
      },
      error: () => {
        this.formError.set('Could not create use case.');
        this.saving.set(false);
      },
    });
  }

  protected startEdit(uc: AdminUseCase): void {
    this.editForm = {
      title: uc.title,
      summary: uc.summary ?? '',
      contentHtml: uc.contentHtml,
      productId: uc.productId ?? '',
      sortOrder: uc.sortOrder,
      isPublished: uc.isPublished,
    };
    this.formError.set(null);
    this.editingId.set(uc.id);
  }

  protected cancelEdit(): void { this.editingId.set(null); }

  protected saveEdit(id: string): void {
    if (!this.editForm.title.trim() || !this.editForm.contentHtml.trim()) {
      this.formError.set('Title and content are required.');
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.api.update(id, {
      title: this.editForm.title.trim(),
      summary: this.editForm.summary.trim() || undefined,
      contentHtml: this.editForm.contentHtml.trim(),
      productId: this.editForm.productId || undefined,
      sortOrder: this.editForm.sortOrder,
      isPublished: this.editForm.isPublished,
    }).subscribe({
      next: (uc) => {
        this.items.update((prev) => prev.map((r) => (r.id === id ? uc : r)));
        this.editingId.set(null);
        this.saving.set(false);
      },
      error: () => {
        this.formError.set('Could not save changes.');
        this.saving.set(false);
      },
    });
  }

  protected togglePublish(uc: AdminUseCase): void {
    this.api.update(uc.id, {
      title: uc.title,
      summary: uc.summary ?? undefined,
      contentHtml: uc.contentHtml,
      productId: uc.productId ?? undefined,
      sortOrder: uc.sortOrder,
      isPublished: !uc.isPublished,
    }).subscribe({
      next: (updated) => this.items.update((prev) => prev.map((r) => (r.id === uc.id ? updated : r))),
    });
  }

  protected remove(id: string): void {
    if (!confirm('Delete this use case? This cannot be undone.')) return;
    this.api.remove(id).subscribe({
      next: () => this.items.update((prev) => prev.filter((r) => r.id !== id)),
    });
  }
}
