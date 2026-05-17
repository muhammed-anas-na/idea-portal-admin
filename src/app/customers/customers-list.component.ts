import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CustomersApi } from './customers.api';
import { AddCustomerDialogComponent } from './add-customer-dialog.component';
import { ImportDialogComponent } from './import-dialog.component';
import { CustomerListItem, CustomerStatus } from './types';

type EmailFilter = 'all' | 'with' | 'without';
type StatusFilter = CustomerStatus | 'all';
type SortKey = 'interaction' | 'answer';

@Component({
  selector: 'fb-customers-list',
  standalone: true,
  imports: [CommonModule, RouterLink, AddCustomerDialogComponent, ImportDialogComponent],
  template: `
    <section class="page">
      <header class="page-head">
        <div>
          <h1>Customers</h1>
          <p class="muted">
            {{ items().length }} total · {{ readyCount() }} with email · {{ publishedCount() }} published · {{ filteredCount() }} shown
          </p>
        </div>
        <div class="page-head-actions">
          <button class="btn ghost" type="button" (click)="showImport.set(true)">
            Import JSON
          </button>
          <button class="btn primary" type="button" (click)="showAdd.set(true)">
            + Add customer
          </button>
        </div>
      </header>

      <div class="empty" *ngIf="!loading() && items().length === 0">
        <h3>No customers yet</h3>
        <p>Click <strong>Import JSON</strong> to bulk-load from a Genesys export, or add one manually.</p>
      </div>

      <div class="loading" *ngIf="loading()">Loading…</div>
      <div class="form-error" *ngIf="error()">{{ error() }}</div>

      <div class="filters" *ngIf="items().length > 0">
        <label>
          Name
<input
  #searchInput
  type="search"
  placeholder="Search by name"
  [value]="nameFilter()"
(input)="setNameFilter($any(searchInput).value)"
/>
        </label>

        <label>
          Email
          <select [value]="emailFilter()" (change)="setEmailFilter($any($event.target).value)">
            <option value="all">All</option>
            <option value="with">With email</option>
            <option value="without">Without email</option>
          </select>
        </label>

        <label>
          Status
          <select [value]="statusFilter()" (change)="setStatusFilter($any($event.target).value)">
            <option value="all">All</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="ready">Ready</option>
          </select>
        </label>

        <button class="btn ghost" type="button" (click)="resetFilters()">
          Clear
        </button>
      </div>

      <table class="grid" *ngIf="items().length > 0">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th class="num">
              Interactions
              <button class="sort-btn" type="button" (click)="toggleSort('interaction')">
                {{ sortKey() === 'interaction' ? (sortDirection() === 'asc' ? '▲' : '▼') : '⇅' }}
              </button>
            </th>
            <th class="num">
              Answers
              <button class="sort-btn" type="button" (click)="toggleSort('answer')">
                {{ sortKey() === 'answer' ? (sortDirection() === 'asc' ? '▲' : '▼') : '⇅' }}
              </button>
            </th>
             <th class="num">LinkedIn</th>
             <th class="num">Community Profile</th>
            <th>Status</th>
            <th>Tracking link</th>
            <th class="actions-col"></th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let c of filteredItems(); trackBy: trackById">
            <td><a [routerLink]="['/customers', c.id]">{{ c.name }}</a></td>
            <td>
              <span *ngIf="c.email">{{ c.email }}</span>
              <span class="muted-tiny" *ngIf="!c.email">— not set</span>
            </td>
            <td class="num">{{ c.interactionCount }}</td>
            <td class="num">{{ c.answerCount }}</td>
            <td class="link-col">
              <a class="link-btn" [routerLink]="['/customers', c.id]" [queryParams]="{ tab: 'links' }">
                coming soon
              </a>
            </td>
            <td class="link-col">
              <a class="link-btn" [routerLink]="['/customers', c.id]" [queryParams]="{ tab: 'links' }">
                URL
              </a>
            </td>
            <td>
              <span class="pill" [class.pill-published]="c.status === 'published'" [class.pill-ready]="c.status === 'ready'">
                {{ c.status }}
              </span>
            </td>
            <td class="link-col">
              <a class="link-btn" [routerLink]="['/customers', c.id]" [queryParams]="{ tab: 'links' }">
                Tracking links
              </a>
            </td>
            <td class="actions-col">
              <a class="link-btn" [routerLink]="['/customers', c.id]">Open</a>
              <button class="link-btn danger" type="button" (click)="remove(c)">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="empty" *ngIf="!loading() && items().length > 0 && filteredItems().length === 0">
        <h3>No customers match the current filters</h3>
        <p>Try clearing or loosening your filters to see more customers.</p>
      </div>
    </section>

    @if (showImport()) {
      <fb-import-dialog
        (close)="showImport.set(false)"
        (imported)="onImported()"
      />
    }
    @if (showAdd()) {
      <fb-add-customer-dialog
        (close)="showAdd.set(false)"
        (created)="onCreated($event.id)"
      />
    }
  `,
  styles: [
    `
      .page {
        max-width: 1600px;
        margin: 0 auto;
        padding: 32px 28px 64px;
      }
      .page-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        margin-bottom: 24px;
        gap: 16px;
        flex-wrap: wrap;
      }
      .page-head h1 {
        margin: 0 0 4px;
        font-size: 28px;
        color: var(--fb-navy);
      }
      .muted {
        color: var(--fb-text-muted);
        margin: 0;
        font-size: 14px;
      }
      .page-head-actions {
        display: flex;
        gap: 10px;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        margin-bottom: 18px;
        align-items: flex-end;
      }
      .filters label {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 13px;
        color: var(--fb-text-muted);
        min-width: 180px;
      }
      .filters input,
      .filters select {
        border: 1px solid var(--fb-border);
        border-radius: 10px;
        padding: 10px 12px;
        font-size: 14px;
        background: #fff;
        color: var(--fb-navy);
      }
      .filters button,
      .sort-btn {
        margin-top: 4px;
      }
      .sort-btn {
        background: transparent;
        border: none;
        color: var(--fb-blue);
        cursor: pointer;
        font-size: 0.95rem;
        margin-left: 8px;
        padding: 2px 4px;
      }
      .sort-btn:hover {
        text-decoration: underline;
      }
      .btn {
        font-weight: 700;
        font-size: 13.5px;
        border-radius: 8px;
        padding: 10px 16px;
        cursor: pointer;
        border: none;
      }
      .btn.primary {
        background: var(--fb-blue);
        color: #fff;
      }
      .btn.primary:hover {
        background: var(--fb-blue-hover);
      }
      .btn.ghost {
        background: #fff;
        color: var(--fb-navy);
        border: 1px solid var(--fb-border);
      }
      .btn.ghost:hover {
        background: var(--fb-tint);
      }
      .empty {
        background: #fff;
        border: 1px dashed var(--fb-border);
        border-radius: 12px;
        padding: 60px 24px;
        text-align: center;
      }
      .empty h3 {
        margin: 0 0 8px;
        color: var(--fb-navy);
      }
      .empty p {
        margin: 0;
        color: var(--fb-text-muted);
      }
      .loading {
        color: var(--fb-text-muted);
        padding: 16px 0;
      }
      .form-error {
        background: #fdecec;
        border: 1px solid #f5c8c8;
        color: var(--fb-danger);
        padding: 10px 14px;
        border-radius: 8px;
        margin-bottom: 16px;
      }
      table.grid {
        width: 100%;
        background: #fff;
        border: 1px solid var(--fb-border);
        border-radius: 12px;
        border-collapse: separate;
        border-spacing: 0;
        overflow: hidden;
      }
      table.grid th,
      table.grid td {
        padding: 12px 14px;
        text-align: left;
        font-size: 14px;
        border-bottom: 1px solid var(--fb-border);
      }
      table.grid tbody tr:last-child td {
        border-bottom: none;
      }
      table.grid th {
        background: var(--fb-tint);
        color: var(--fb-navy);
        font-weight: 700;
        font-size: 12.5px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }
      .num {
        text-align: right;
        font-variant-numeric: tabular-nums;
      }
      .pill {
        display: inline-block;
        padding: 3px 10px;
        font-size: 12px;
        border-radius: 999px;
        background: #f0f1f5;
        color: var(--fb-text-muted);
        font-weight: 600;
        text-transform: capitalize;
      }
      .pill-ready {
        background: #fff5e0;
        color: #8a5a00;
      }
      .pill-published {
        background: #e7f3ee;
        color: #1f6b3e;
      }
      .link-col code {
        background: var(--fb-tint);
        padding: 2px 6px;
        border-radius: 5px;
        font-size: 12px;
        margin-right: 8px;
        max-width: 220px;
        display: inline-block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        vertical-align: middle;
      }
      .link-btn {
        background: transparent;
        border: none;
        color: var(--fb-blue);
        cursor: pointer;
        padding: 4px 8px;
        font-size: 13px;
        font-weight: 600;
        font-family: inherit;
      }
      .link-btn:hover {
        text-decoration: underline;
      }
      .link-btn.danger {
        color: var(--fb-danger);
      }
      .actions-col {
        white-space: nowrap;
      }
      .muted-tiny {
        color: var(--fb-text-muted);
        font-size: 12.5px;
      }
    `,
  ],
})
export class CustomersListComponent implements OnInit {
  private readonly api = inject(CustomersApi);
  private readonly router = inject(Router);

  protected readonly items = signal<CustomerListItem[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly showAdd = signal(false);
  protected readonly showImport = signal(false);
  protected readonly nameFilter = signal('');
  protected readonly emailFilter = signal<EmailFilter>('all');
  protected readonly statusFilter = signal<StatusFilter>('all');
  protected readonly sortKey = signal<SortKey | null>(null);
  protected readonly sortDirection = signal<'asc' | 'desc'>('asc');
  protected readonly filteredItems = computed(() => {
    const name = this.nameFilter().trim().toLowerCase();
    return this.items().filter((c) => {
      if (name && !c.name.toLowerCase().includes(name)) {
        return false;
      }

      if (this.emailFilter() === 'with' && !c.email) {
        return false;
      }
      if (this.emailFilter() === 'without' && c.email) {
        return false;
      }

      if (this.statusFilter() !== 'all' && c.status !== this.statusFilter()) {
        return false;
      }

      return true;
    }).sort((left, right) => {
      const key = this.sortKey();
      if (!key) {
        return 0;
      }

      const direction = this.sortDirection() === 'asc' ? 1 : -1;
      const leftValue = key === 'interaction' ? left.interactionCount : left.answerCount;
      const rightValue = key === 'interaction' ? right.interactionCount : right.answerCount;

      return (leftValue - rightValue) * direction;
    });
  });
  protected readonly readyCount = computed(
    () => this.items().filter((c) => c.email).length,
  );
  protected readonly filteredCount = computed(() => this.filteredItems().length);
  protected readonly publishedCount = computed(
    () => this.items().filter((c) => c.status === 'published').length,
  );

  ngOnInit(): void {
    this.refresh();
  }

  protected refresh(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (data) => {
        this.items.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load customers.');
        this.loading.set(false);
      },
    });
  }

  protected setNameFilter(value: string): void {
    this.nameFilter.set(value);
  }

  protected setEmailFilter(value: string): void {
    this.emailFilter.set(value as EmailFilter);
  }

  protected setStatusFilter(value: string): void {
    this.statusFilter.set(value as StatusFilter);
  }

  protected resetFilters(): void {
    this.nameFilter.set('');
    this.emailFilter.set('all');
    this.statusFilter.set('all');
    this.sortKey.set(null);
    this.sortDirection.set('asc');
  }

  protected onImported(): void {
    this.refresh();
  }

  protected toggleSort(key: SortKey): void {
    if (this.sortKey() === key) {
      this.sortDirection.set(this.sortDirection() === 'asc' ? 'desc' : 'asc');
      return;
    }

    this.sortKey.set(key);
    this.sortDirection.set('asc');
  }

  protected onCreated(id: string): void {
    this.showAdd.set(false);
    this.router.navigate(['/customers', id]);
  }

  protected remove(c: CustomerListItem): void {
    if (!confirm(`Delete ${c.name}? This removes their interactions and answers.`)) return;
    this.api.remove(c.id).subscribe({
      next: () => this.refresh(),
      error: () => alert('Could not delete customer.'),
    });
  }

  protected trackById(_: number, item: CustomerListItem): string {
    return item.id;
  }
}
