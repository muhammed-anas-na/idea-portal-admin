import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';

type FilterKind = 'all' | 'post' | 'comment' | 'reply' | 'vote';
type FilterAnswered = 'all' | 'answered' | 'unanswered';

interface IdeaRow {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  sourceUrl: string;
  occurredOn: string | null;
  sourceId: string | null;
  customer: { id: string; name: string; email: string | null; status: string };
  answer: { id: string; isPublished: boolean; updatedAt: string } | null;
}

interface GroupedIdea {
  key: string;
  kind: string;
  title: string;
  body: string | null;
  sourceUrl: string;
  occurredOn: string | null;
  leadCustomerId: string;
  customers: { id: string; name: string }[];
  answered: boolean;
  publishedCount: number;
}

const KIND_ORDER: Record<string, number> = { post: 0, comment: 1, reply: 2, vote: 3 };
const KIND_LABEL: Record<string, string> = { post: 'Idea', comment: 'Comment', reply: 'Reply', vote: 'Vote' };

@Component({
  selector: 'fb-ideas-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page">
      <header class="page-head">
        <div>
          <h1>Ideas</h1>
          <p class="muted">All ideas across every customer · {{ filtered().length }} shown ({{ all().length }} total interactions)</p>
        </div>
      </header>

      <!-- Filters -->
      <div class="filters">
        <div class="filter-group">
          <label class="filter-label">Type</label>
          <div class="pill-group">
            <button
              *ngFor="let k of kindOptions"
              class="pill-btn"
              [class.active]="kindFilter() === k.value"
              (click)="kindFilter.set(k.value)"
              type="button"
            >{{ k.label }}</button>
          </div>
        </div>

        <div class="filter-group">
          <label class="filter-label">Answer status</label>
          <div class="pill-group">
            <button
              *ngFor="let a of answeredOptions"
              class="pill-btn"
              [class.active]="answeredFilter() === a.value"
              (click)="answeredFilter.set(a.value)"
              type="button"
            >{{ a.label }}</button>
          </div>
        </div>

        <div class="filter-group search-group">
          <input
            class="search-input"
            type="search"
            [value]="searchText()"
            (input)="searchText.set($any($event.target).value)"
            placeholder="Search titles, customers…"
          />
        </div>
      </div>

      <div class="loading" *ngIf="loading()">Loading…</div>
      <div class="form-error" *ngIf="error()">{{ error() }}</div>

      <div class="empty" *ngIf="!loading() && filtered().length === 0">
        <h3>No ideas match your filters</h3>
        <p *ngIf="all().length === 0">Import customer data first to see ideas here.</p>
      </div>

      <!-- Ideas table -->
      <div class="idea-table" *ngIf="filtered().length > 0">
        <div class="idea-row" *ngFor="let row of filtered(); trackBy: trackByKey">
          <div class="row-left">
            <span class="kind-badge" [attr.data-kind]="row.kind">{{ kindLabel(row.kind) }}</span>
          </div>

          <div class="row-content">
            <div class="row-title">{{ row.title }}</div>
            <div class="row-meta">
              <ng-container *ngIf="row.customers.length === 1">
                <a class="customer-link" [routerLink]="['/customers', row.customers[0].id]">
                  {{ row.customers[0].name }}
                </a>
              </ng-container>
              <ng-container *ngIf="row.customers.length > 1">
                <span class="customer-count">{{ row.customers.length }} customers</span>
                <span class="customer-names">({{ customerPreview(row.customers) }})</span>
              </ng-container>
              <span class="meta-sep">·</span>
              <span class="meta-muted" *ngIf="row.occurredOn">{{ row.occurredOn | date:'MMM d, y' }}</span>
              <span class="meta-muted" *ngIf="!row.occurredOn">No date</span>
              <span class="meta-sep">·</span>
              <a class="source-link" [href]="row.sourceUrl" target="_blank" rel="noopener">View source →</a>
            </div>
          </div>

          <div class="row-status">
            <span *ngIf="!row.answered" class="answer-pill none">No answer</span>
            <span *ngIf="row.answered && row.publishedCount > 0" class="answer-pill published">
              ● Published{{ row.customers.length > 1 ? ' (' + row.publishedCount + ')' : '' }}
            </span>
            <span *ngIf="row.answered && row.publishedCount === 0" class="answer-pill draft">◯ Draft</span>
          </div>

          <div class="row-action">
            <a class="edit-btn" [routerLink]="['/customers', row.leadCustomerId]" [fragment]="'customize'">
              {{ row.answered ? 'Edit answer' : 'Write answer' }}
            </a>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .page {
        max-width: 1100px;
        margin: 0 auto;
        padding: 28px 28px 64px;
      }
      .page-head {
        margin-bottom: 20px;
      }
      .page-head h1 {
        margin: 0 0 2px;
        font-size: 26px;
        color: var(--fb-navy);
      }
      .muted {
        color: var(--fb-text-muted);
        font-size: 13.5px;
        margin: 0;
      }

      /* Filters */
      .filters {
        display: flex;
        gap: 20px;
        align-items: flex-end;
        flex-wrap: wrap;
        margin-bottom: 22px;
        background: #fff;
        border: 1px solid var(--fb-border);
        border-radius: 12px;
        padding: 16px 18px;
      }
      .filter-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .filter-label {
        font-size: 10.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.07em;
        color: var(--fb-text-muted);
      }
      .pill-group {
        display: flex;
        gap: 4px;
        flex-wrap: wrap;
      }
      .pill-btn {
        background: var(--fb-tint);
        border: 1px solid var(--fb-border);
        border-radius: 6px;
        padding: 5px 11px;
        font-size: 12.5px;
        font-weight: 600;
        color: var(--fb-text-muted);
        cursor: pointer;
        font-family: inherit;
        transition: all 0.1s;
      }
      .pill-btn:hover { background: #eef0f6; color: var(--fb-navy); }
      .pill-btn.active {
        background: var(--fb-blue);
        border-color: var(--fb-blue);
        color: #fff;
      }
      .search-group { flex: 1; min-width: 180px; }
      .search-input {
        width: 100%;
        border: 1px solid var(--fb-border);
        border-radius: 7px;
        padding: 7px 12px;
        font-size: 13.5px;
        font-family: inherit;
        color: var(--fb-navy);
        background: #fff;
      }
      .search-input:focus {
        outline: none;
        border-color: var(--fb-blue);
        box-shadow: 0 0 0 3px rgba(40,110,250,0.1);
      }

      /* Table */
      .idea-table {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .idea-row {
        display: flex;
        align-items: center;
        gap: 14px;
        background: #fff;
        border: 1px solid var(--fb-border);
        border-radius: 10px;
        padding: 14px 16px;
        transition: box-shadow 0.15s;
      }
      .idea-row:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.05); }

      .row-left { flex-shrink: 0; }
      .kind-badge {
        display: inline-block;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.07em;
        padding: 3px 7px;
        border-radius: 4px;
        text-transform: uppercase;
        white-space: nowrap;
      }
      .kind-badge[data-kind='post']    { background: #e6efff; color: #1a4ec0; }
      .kind-badge[data-kind='comment'] { background: #f0e6ff; color: #5e3aaa; }
      .kind-badge[data-kind='reply']   { background: #ffe9e9; color: #a83232; }
      .kind-badge[data-kind='vote']    { background: #e7f3ee; color: #1f6b3e; }

      .row-content { flex: 1; overflow: hidden; }
      .row-title {
        font-size: 14px;
        font-weight: 600;
        color: var(--fb-navy);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        margin-bottom: 3px;
      }
      .row-meta {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        flex-wrap: wrap;
      }
      .customer-link { color: var(--fb-blue); font-weight: 600; }
      .customer-count { color: var(--fb-navy); font-weight: 700; font-size: 12px; }
      .customer-names { color: var(--fb-text-muted); font-size: 12px; }
      .meta-sep { color: var(--fb-border); }
      .meta-muted { color: var(--fb-text-muted); }
      .source-link { color: var(--fb-text-muted); }
      .source-link:hover { color: var(--fb-blue); }

      .row-status { flex-shrink: 0; }
      .answer-pill {
        font-size: 11.5px;
        font-weight: 600;
        padding: 3px 9px;
        border-radius: 999px;
        white-space: nowrap;
      }
      .answer-pill.published { background: #e7f3ee; color: #1f6b3e; }
      .answer-pill.draft     { background: #fff5e0; color: #8a5a00; }
      .answer-pill.none      { background: var(--fb-tint); color: var(--fb-text-muted); }

      .row-action { flex-shrink: 0; }
      .edit-btn {
        font-size: 12.5px;
        font-weight: 700;
        color: var(--fb-blue);
        padding: 5px 11px;
        border: 1px solid var(--fb-blue);
        border-radius: 6px;
        white-space: nowrap;
      }
      .edit-btn:hover { background: #eef3ff; text-decoration: none; }

      .loading { color: var(--fb-text-muted); padding: 40px 0; text-align: center; }
      .form-error {
        background: #fdecec;
        border: 1px solid #f5c8c8;
        color: var(--fb-danger);
        padding: 10px 14px;
        border-radius: 8px;
        margin-bottom: 16px;
        font-size: 13px;
      }
      .empty { text-align: center; padding: 60px 0; }
      .empty h3 { color: var(--fb-navy); margin: 0 0 8px; }
      .empty p { color: var(--fb-text-muted); font-size: 14px; margin: 0; }
    `,
  ],
})
export class IdeasListComponent implements OnInit {
  private readonly http = inject(HttpClient);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly all = signal<IdeaRow[]>([]);

  protected readonly kindFilter = signal<FilterKind>('all');
  protected readonly answeredFilter = signal<FilterAnswered>('all');
  protected readonly searchText = signal('');

  protected readonly kindOptions: { value: FilterKind; label: string }[] = [
    { value: 'all', label: 'All types' },
    { value: 'post', label: 'Ideas' },
    { value: 'comment', label: 'Comments' },
    { value: 'reply', label: 'Replies' },
    { value: 'vote', label: 'Votes' },
  ];

  protected readonly answeredOptions: { value: FilterAnswered; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'answered', label: 'Has answer' },
    { value: 'unanswered', label: 'Needs answer' },
  ];

  protected readonly grouped = computed<GroupedIdea[]>(() => {
    const groups = new Map<string, IdeaRow[]>();
    for (const row of this.all()) {
      const key = row.sourceId ?? row.id;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(row);
    }
    return Array.from(groups.entries()).map(([key, rows]) => {
      const lead = rows.slice().sort(
        (a, b) => (KIND_ORDER[a.kind] ?? 9) - (KIND_ORDER[b.kind] ?? 9),
      )[0];
      const publishedCount = rows.filter((r) => r.answer?.isPublished).length;
      return {
        key,
        kind: lead.kind,
        title: lead.title,
        body: lead.body,
        sourceUrl: lead.sourceUrl,
        occurredOn: lead.occurredOn,
        leadCustomerId: lead.customer.id,
        customers: rows.map((r) => ({ id: r.customer.id, name: r.customer.name })),
        answered: rows.some((r) => r.answer !== null),
        publishedCount,
      };
    });
  });

  protected readonly filtered = computed(() => {
    const kf = this.kindFilter();
    const af = this.answeredFilter();
    const q = this.searchText().toLowerCase().trim();

    return this.grouped().filter((row) => {
      if (kf !== 'all' && row.kind !== kf) return false;
      if (af === 'answered' && !row.answered) return false;
      if (af === 'unanswered' && row.answered) return false;
      if (q && !row.title.toLowerCase().includes(q) &&
          !row.customers.some((c) => c.name.toLowerCase().includes(q))) return false;
      return true;
    });
  });

  ngOnInit(): void {
    this.http.get<IdeaRow[]>(`${environment.apiBaseUrl}/admin/ideas`).subscribe({
      next: (rows) => {
        this.all.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load ideas.');
        this.loading.set(false);
      },
    });
  }

  protected kindLabel(kind: string): string {
    return KIND_LABEL[kind] ?? kind;
  }

  protected customerPreview(customers: { id: string; name: string }[]): string {
    const names = customers.slice(0, 3).map((c) => c.name).join(', ');
    return customers.length > 3 ? names + '…' : names;
  }

  protected trackByKey(_: number, row: GroupedIdea): string {
    return row.key;
  }
}
