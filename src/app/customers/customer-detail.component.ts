import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CustomersApi } from './customers.api';
import { CustomerDataInputComponent } from './customer-data-input.component';
import { CustomerCustomizationComponent } from './customer-customization.component';
import { CustomerViewComponent } from './customer-view.component';
import { CustomerDetail, TrackingLink } from './types';
import { environment } from '../../environments/environment';

type Tab = 'data' | 'customize' | 'preview' | 'links';

@Component({
  selector: 'fb-customer-detail',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    CustomerDataInputComponent,
    CustomerCustomizationComponent,
    CustomerViewComponent,
  ],
  template: `
    <section class="page">
      <a class="back" routerLink="/customers">← All customers</a>

      <div class="loading" *ngIf="loading() && !data()">Loading…</div>
      <div class="form-error" *ngIf="error()">{{ error() }}</div>

      <ng-container *ngIf="data() as d">
        <header class="detail-head">
          <div>
            <h1>{{ d.name }}</h1>
            <div class="meta">
              <span class="pill" [class.pill-published]="d.status === 'published'" [class.pill-ready]="d.status === 'ready'">
                {{ d.status }}
              </span>
              <span class="muted-tiny" *ngIf="d.email">· {{ d.email }}</span>
              <span class="muted-tiny" *ngIf="!d.email">· no email yet</span>
              <span class="muted-tiny">· {{ d.interactions.length }} interactions</span>
            </div>
          </div>
        </header>

        <nav class="tabs" role="tablist">
          <button type="button" role="tab"
            [attr.aria-selected]="tab() === 'data'" [class.active]="tab() === 'data'"
            (click)="tab.set('data')">Data Input</button>
          <button type="button" role="tab"
            [attr.aria-selected]="tab() === 'customize'" [class.active]="tab() === 'customize'"
            (click)="tab.set('customize')">Customization</button>
          <button type="button" role="tab"
            [attr.aria-selected]="tab() === 'preview'" [class.active]="tab() === 'preview'"
            (click)="tab.set('preview')">Preview</button>
          <button type="button" role="tab"
            [attr.aria-selected]="tab() === 'links'" [class.active]="tab() === 'links'"
            (click)="switchToLinks(d.id)">
            Tracking Links
            <span class="tab-badge" *ngIf="links().length > 0">{{ links().length }}</span>
          </button>
        </nav>

        <div [hidden]="tab() !== 'data'">
          <fb-customer-data-input [data]="d" (changed)="reload()" />
        </div>
        <div [hidden]="tab() !== 'customize'">
          <fb-customer-customization [data]="d" (changed)="reload()" />
        </div>
        <div [hidden]="tab() !== 'preview'">
          <div class="preview-frame">
            <div class="preview-bar">
              <span>Admin preview · shows unpublished answers (draft)</span>
              <button class="link-btn" type="button" (click)="reload()">Refresh</button>
            </div>
            <fb-customer-view [data]="d" [showUnpublished]="true" />
          </div>
        </div>

        <!-- Tracking Links tab -->
        <div [hidden]="tab() !== 'links'">
          <div class="links-panel">
            <div class="links-head">
              <div>
                <h2>Tracking Links</h2>
                <p class="muted">Each link is unique — generate a new one per campaign so metrics stay separate.</p>
              </div>
              <div class="gen-form">
                <input
                  class="gen-input"
                  type="text"
                  [(ngModel)]="newLabel"
                  placeholder="Label (e.g. Q2 Campaign)"
                  maxlength="200"
                />
                <select class="gen-select" [(ngModel)]="newInteractionId">
                  <option value="">All ideas</option>
                  <option *ngFor="let it of d.interactions" [value]="it.id">{{ it.title }}</option>
                </select>
                <button class="gen-btn" type="button" (click)="generateLink(d.id)" [disabled]="generatingLink()">
                  {{ generatingLink() ? 'Generating…' : '+ Generate link' }}
                </button>
              </div>
            </div>

            <div class="links-loading" *ngIf="linksLoading()">Loading links…</div>
            <div class="links-error" *ngIf="linksError()">{{ linksError() }}</div>

            <div class="links-empty" *ngIf="!linksLoading() && links().length === 0">
              No links yet. Generate one to start tracking this customer's engagement.
            </div>

            <div class="links-table" *ngIf="links().length > 0">
              <div class="links-table-head">
                <span>Label / Created</span>
                <span>Target</span>
                <span class="col-events">Events</span>
                <span class="col-actions">Actions</span>
              </div>
              <div class="link-row" *ngFor="let l of links()">
                <div class="link-meta">
                  <span class="link-label">{{ l.label || 'Untitled link' }}</span>
                  <span class="link-date">{{ l.createdAt | date:'MMM d, y · h:mm a' }}</span>
                </div>
                <div class="link-target">
                  <span *ngIf="l.interaction" class="link-target-text">{{ l.interaction.title }}</span>
                  <span *ngIf="!l.interaction" class="link-target-all">All ideas</span>
                </div>
                <div class="col-events">
                  <span class="event-count">{{ l.eventCount }}</span>
                </div>
                <div class="col-actions link-actions">
                  <code class="link-token">{{ portalUrl(l.token) }}</code>
                  <button class="action-btn" type="button" (click)="copy(portalUrl(l.token), l.id)">
                    {{ copiedId() === l.id ? 'Copied!' : 'Copy' }}
                  </button>
                  <a class="action-btn" [href]="portalUrl(l.token)" target="_blank" rel="noopener">Open</a>
                  <a class="action-btn activity-btn" [routerLink]="['/customers', d.id, 'links', l.id]">Activity</a>
                  <button class="action-btn danger" type="button" (click)="deleteLink(l.id)">Delete</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ng-container>
    </section>
  `,
  styles: [
    `
      .page {
        max-width: 1100px;
        margin: 0 auto;
        padding: 28px 28px 64px;
      }
      .back {
        display: inline-block;
        margin-bottom: 14px;
        color: var(--fb-text-muted);
        font-size: 13.5px;
      }
      .back:hover { color: var(--fb-blue); }
      .detail-head {
        display: flex;
        justify-content: space-between;
        gap: 24px;
        margin-bottom: 18px;
        flex-wrap: wrap;
      }
      .detail-head h1 {
        margin: 0 0 4px;
        font-size: 26px;
        color: var(--fb-navy);
      }
      .meta {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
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
      .pill-ready { background: #fff5e0; color: #8a5a00; }
      .pill-published { background: #e7f3ee; color: #1f6b3e; }
      .muted-tiny { color: var(--fb-text-muted); font-size: 13px; }
      .link-btn {
        background: transparent;
        border: none;
        color: var(--fb-blue);
        cursor: pointer;
        padding: 2px 6px;
        font-size: 13px;
        font-weight: 600;
        font-family: inherit;
      }
      .link-btn:hover { text-decoration: underline; }
      .tabs {
        display: flex;
        border-bottom: 1px solid var(--fb-border);
        margin-bottom: 22px;
        gap: 4px;
      }
      .tabs button {
        background: transparent;
        border: none;
        padding: 10px 18px;
        font-size: 14px;
        font-weight: 700;
        color: var(--fb-text-muted);
        cursor: pointer;
        font-family: inherit;
        position: relative;
        bottom: -1px;
        border-bottom: 2px solid transparent;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .tabs button:hover { color: var(--fb-navy); }
      .tabs button.active { color: var(--fb-blue); border-bottom-color: var(--fb-blue); }
      .tab-badge {
        background: var(--fb-blue);
        color: #fff;
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 999px;
      }
      .preview-frame {
        background: #fff;
        border: 1px solid var(--fb-border);
        border-radius: 12px;
        overflow: hidden;
      }
      .preview-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 14px;
        background: #fff5e0;
        font-size: 12.5px;
        color: #8a5a00;
        border-bottom: 1px solid #f1d28b;
      }
      .loading { color: var(--fb-text-muted); padding: 40px 0; text-align: center; }
      .form-error {
        background: #fdecec;
        border: 1px solid #f5c8c8;
        color: var(--fb-danger);
        padding: 10px 14px;
        border-radius: 8px;
        margin: 16px 0;
      }

      /* Tracking links panel */
      .links-panel {
        background: #fff;
        border: 1px solid var(--fb-border);
        border-radius: 12px;
        overflow: hidden;
      }
      .links-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 20px;
        padding: 20px 22px 16px;
        border-bottom: 1px solid var(--fb-border);
        flex-wrap: wrap;
      }
      .links-head h2 {
        margin: 0 0 4px;
        font-size: 17px;
        color: var(--fb-navy);
      }
      .links-head .muted {
        margin: 0;
        font-size: 13px;
        color: var(--fb-text-muted);
      }
      .gen-form {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-shrink: 0;
      }
      .gen-input {
        border: 1px solid var(--fb-border);
        border-radius: 7px;
        padding: 7px 12px;
        font-size: 13.5px;
        font-family: inherit;
        color: var(--fb-navy);
        background: #fff;
        width: 200px;
      }
      .gen-input:focus { outline: none; border-color: var(--fb-blue); box-shadow: 0 0 0 3px rgba(40,110,250,0.1); }
      .gen-select {
        border: 1px solid var(--fb-border); border-radius: 7px; padding: 7px 10px;
        font-size: 13px; font-family: inherit; color: var(--fb-navy); background: #fff;
        max-width: 180px;
      }
      .gen-select:focus { outline: none; border-color: var(--fb-blue); }
      .gen-btn {
        background: var(--fb-blue);
        color: #fff;
        border: none;
        border-radius: 7px;
        padding: 8px 16px;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
        white-space: nowrap;
      }
      .gen-btn:hover { background: #1a5de0; }
      .gen-btn:disabled { opacity: 0.6; cursor: not-allowed; }
      .links-loading { padding: 32px; text-align: center; color: var(--fb-text-muted); font-size: 13.5px; }
      .links-error { padding: 16px 22px; color: var(--fb-danger); font-size: 13.5px; }
      .links-empty { padding: 40px 22px; text-align: center; color: var(--fb-text-muted); font-size: 14px; }
      .links-table { width: 100%; }
      .links-table-head {
        display: grid;
        grid-template-columns: 1fr 1fr 80px 1fr;
        padding: 8px 22px;
        background: var(--fb-tint);
        border-bottom: 1px solid var(--fb-border);
        font-size: 10.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--fb-text-muted);
      }
      .link-row {
        display: grid;
        grid-template-columns: 1fr 1fr 80px 1fr;
        align-items: center;
        padding: 12px 22px;
        border-bottom: 1px solid var(--fb-border);
        gap: 12px;
      }
      .link-row:last-child { border-bottom: none; }
      .link-row:hover { background: var(--fb-tint); }
      .link-meta { display: flex; flex-direction: column; gap: 2px; }
      .link-label { font-size: 13.5px; font-weight: 600; color: var(--fb-navy); }
      .link-date { font-size: 11.5px; color: var(--fb-text-muted); }
      .link-target-text { font-size: 12.5px; color: var(--fb-navy); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; max-width: 200px; }
      .link-target-all { font-size: 12.5px; color: var(--fb-text-muted); font-style: italic; }
      .col-events { text-align: center; }
      .event-count {
        display: inline-block;
        background: var(--fb-tint);
        border: 1px solid var(--fb-border);
        border-radius: 999px;
        padding: 2px 10px;
        font-size: 12px;
        font-weight: 700;
        color: var(--fb-navy);
      }
      .col-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
      .link-token {
        background: var(--fb-tint);
        padding: 2px 6px;
        border-radius: 4px;
        font-size: 11px;
        max-width: 160px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        display: block;
        flex-shrink: 1;
        min-width: 0;
      }
      .action-btn {
        background: transparent;
        border: 1px solid var(--fb-border);
        border-radius: 5px;
        padding: 3px 9px;
        font-size: 12px;
        font-weight: 600;
        color: var(--fb-blue);
        cursor: pointer;
        font-family: inherit;
        white-space: nowrap;
        text-decoration: none;
      }
      .action-btn:hover { background: #eef3ff; text-decoration: none; }
      .action-btn.danger { color: var(--fb-danger); border-color: #f5c8c8; }
      .action-btn.danger:hover { background: #fdecec; }
      .action-btn.activity-btn { color: var(--fb-navy); border-color: var(--fb-border); font-weight: 700; }
      .action-btn.activity-btn:hover { background: var(--fb-tint); text-decoration: none; }
    `,
  ],
})
export class CustomerDetailComponent implements OnInit {
  private readonly api = inject(CustomersApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly data = signal<CustomerDetail | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly tab = signal<Tab>('data');

  protected readonly links = signal<TrackingLink[]>([]);
  protected readonly linksLoading = signal(false);
  protected readonly linksError = signal<string | null>(null);
  protected readonly generatingLink = signal(false);
  protected readonly copiedId = signal<string | null>(null);
  protected newLabel = '';
  protected newInteractionId = '';

  ngOnInit(): void {
    const tabParam = this.route.snapshot.queryParamMap.get('tab') as Tab | null;
    if (tabParam && ['data', 'customize', 'preview', 'links'].includes(tabParam)) {
      this.tab.set(tabParam);
    }
    this.reload();
    const id = this.route.snapshot.paramMap.get('id');
    if (tabParam === 'links' && id) {
      this.loadLinks(id);
    }
  }

  protected reload(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.router.navigate(['/customers']);
      return;
    }
    this.loading.set(true);
    this.api.detail(id).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load this customer.');
        this.loading.set(false);
      },
    });
  }

  protected switchToLinks(customerId: string): void {
    this.tab.set('links');
    if (this.links().length === 0 && !this.linksLoading()) {
      this.loadLinks(customerId);
    }
  }

  protected loadLinks(customerId: string): void {
    this.linksLoading.set(true);
    this.linksError.set(null);
    this.api.listLinks(customerId).subscribe({
      next: (rows) => {
        this.links.set(rows);
        this.linksLoading.set(false);
      },
      error: () => {
        this.linksError.set('Could not load tracking links.');
        this.linksLoading.set(false);
      },
    });
  }

  protected generateLink(customerId: string): void {
    this.generatingLink.set(true);
    this.api
      .createLink(
        customerId,
        this.newLabel.trim() || undefined,
        this.newInteractionId || undefined,
      )
      .subscribe({
        next: (link) => {
          console.log("LINK =>" , link);
          this.links.update((prev) => [link, ...prev]);
          this.newLabel = '';
          this.newInteractionId = '';
          this.generatingLink.set(false);
        },
        error: () => {
          this.generatingLink.set(false);
        },
      });
  }

  protected deleteLink(linkId: string): void {
    if (!confirm('Delete this tracking link? All associated events will be unlinked.')) return;
    this.api.deleteLink(linkId).subscribe({
      next: () => this.links.update((prev) => prev.filter((l) => l.id !== linkId)),
    });
  }

  protected portalUrl(token: string): string {
    return `${environment.portalBaseUrl}/c/${token}`;
  }

  protected copy(text: string, id: string): void {
    void navigator.clipboard.writeText(text);
    this.copiedId.set(id);
    setTimeout(() => this.copiedId.set(null), 1500);
  }
}
