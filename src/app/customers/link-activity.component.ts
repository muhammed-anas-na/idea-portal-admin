import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CustomersApi } from './customers.api';
import { LinkActivity, LinkActivityEvent, LinkActivitySession } from './types';

const EVENT_ICON: Record<string, string> = {
  page_view: '👁',
  navigation: '→',
  section_dwell: '⏱',
  demo_request: '📅',
  outbound_click: '↗',
  image_click: '🖼',
  link_click: '🔗',
};

@Component({
  selector: 'fb-link-activity',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page">
      <a class="back" [routerLink]="backLink()" [queryParams]="{ tab: 'links' }">
        ← Back to tracking links
      </a>

      <div class="loading" *ngIf="loading()">Loading activity…</div>
      <div class="page-error" *ngIf="error()">{{ error() }}</div>

      <ng-container *ngIf="data() as d">
        <!-- Page header -->
        <header class="page-head">
          <div class="page-head-left">
            <h1>{{ d.link.label || 'Untitled link' }}</h1>
            <div class="page-head-meta">
              <span class="meta-chip">{{ d.link.customer?.name || 'Unknown customer' }}</span>
              <span class="meta-sep">·</span>
              <span class="meta-muted">Created {{ d.link.createdAt | date:'MMM d, y' }}</span>
              <span *ngIf="d.link.interaction" class="meta-sep">·</span>
              <span *ngIf="d.link.interaction" class="meta-muted">
                Targets: {{ d.link.interaction.title }}
              </span>
            </div>
          </div>
        </header>

        <!-- Summary cards -->
        <div class="summary-grid">
          <div class="stat-card">
            <div class="stat-value">{{ d.summary.uniqueSessions }}</div>
            <div class="stat-label">Sessions</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ d.summary.pageViews }}</div>
            <div class="stat-label">Page views</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ d.summary.ideasViewed }}</div>
            <div class="stat-label">Ideas viewed</div>
          </div>
          <div class="stat-card highlight" [class.highlight-active]="d.summary.demoRequests > 0">
            <div class="stat-value">{{ d.summary.demoRequests }}</div>
            <div class="stat-label">Demo requests</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ d.summary.outboundClicks }}</div>
            <div class="stat-label">Outbound clicks</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ formatDwell(d.summary.totalDwellMs) }}</div>
            <div class="stat-label">Total time spent</div>
          </div>
          <div class="stat-card wide">
            <div class="stat-value stat-value-sm">
              {{ d.summary.firstSeenAt ? (d.summary.firstSeenAt | date:'MMM d, y · h:mm a') : '—' }}
            </div>
            <div class="stat-label">First seen</div>
          </div>
          <div class="stat-card wide">
            <div class="stat-value stat-value-sm">
              {{ d.summary.lastSeenAt ? (d.summary.lastSeenAt | date:'MMM d, y · h:mm a') : '—' }}
            </div>
            <div class="stat-label">Last seen</div>
          </div>
        </div>

        <!-- No activity -->
        <div class="no-activity" *ngIf="d.sessions.length === 0">
          <div class="no-activity-icon">📭</div>
          <p>No activity yet. Share this link to start tracking engagement.</p>
        </div>

        <!-- Sessions -->
        <div class="sessions-section" *ngIf="d.sessions.length > 0">
          <h2 class="section-title">Session timeline</h2>
          <p class="section-sub">Each row is a separate browser session from this link.</p>

          <div class="session-card" *ngFor="let s of d.sessions; let i = index">
            <div class="session-head" (click)="toggleSession(s.id)" [class.open]="isOpen(s.id)">
              <div class="session-head-left">
                <span class="session-num">Session {{ d.sessions.length - i }}</span>
                <span class="session-time">{{ s.startedAt | date:'MMM d · h:mm a' }}</span>
                <span class="session-badge">{{ s.events.length }} events</span>
                <span class="session-dwell" *ngIf="sessionDwell(s) as ms">
                  · {{ formatDwell(ms) }}
                </span>
              </div>
              <div class="session-head-right">
                <span class="ua-hint">{{ shortUA(s.userAgent) }}</span>
                <span class="chevron">{{ isOpen(s.id) ? '▲' : '▼' }}</span>
              </div>
            </div>

            <div class="session-body" *ngIf="isOpen(s.id)">
              <div class="event-list">
                <div class="event-row" *ngFor="let e of s.events; let last = last">
                  <div class="event-track">
                    <span class="event-dot"></span>
                    <span class="event-line" *ngIf="!last"></span>
                  </div>
                  <div class="event-content">
                    <div class="event-header">
                      <span class="event-icon">{{ eventIcon(e.eventType) }}</span>
                      <span class="event-label">{{ eventLabel(e) }}</span>
                      <span class="event-time">{{ e.occurredAt | date:'h:mm:ss a' }}</span>
                    </div>
                    <div class="event-detail" *ngIf="eventDetail(e) as detail">{{ detail }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ng-container>
    </section>
  `,
  styles: [`
    .page {
      max-width: 1000px;
      margin: 0 auto;
      padding: 28px 28px 80px;
    }
    .back {
      display: inline-block;
      margin-bottom: 16px;
      color: var(--fb-text-muted);
      font-size: 13.5px;
    }
    .back:hover { color: var(--fb-blue); }
    .loading { color: var(--fb-text-muted); padding: 40px 0; text-align: center; }
    .page-error {
      background: #fdecec; border: 1px solid #f5c8c8;
      color: var(--fb-danger); padding: 12px 16px; border-radius: 8px; margin-bottom: 20px;
    }

    /* Page header */
    .page-head {
      margin-bottom: 24px;
    }
    .page-head h1 {
      font-size: 24px; font-weight: 800; color: var(--fb-navy); margin: 0 0 6px;
    }
    .page-head-meta {
      display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 13px;
    }
    .meta-chip {
      background: var(--fb-tint); border: 1px solid var(--fb-border);
      padding: 2px 10px; border-radius: 999px;
      font-size: 12px; font-weight: 600; color: var(--fb-navy);
    }
    .meta-sep { color: var(--fb-border); }
    .meta-muted { color: var(--fb-text-muted); }

    /* Summary grid */
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 12px;
      margin-bottom: 36px;
    }
    .stat-card {
      background: #fff;
      border: 1px solid var(--fb-border);
      border-radius: 12px;
      padding: 16px 18px;
    }
    .stat-card.wide { grid-column: span 2; }
    .stat-card.highlight { border-color: #d0e6ff; }
    .stat-card.highlight-active {
      background: #eef5ff; border-color: var(--fb-blue);
    }
    .stat-value {
      font-size: 28px; font-weight: 800; color: var(--fb-navy); line-height: 1;
      margin-bottom: 4px;
    }
    .stat-value-sm { font-size: 16px; font-weight: 700; }
    .stat-label {
      font-size: 11.5px; font-weight: 600; text-transform: uppercase;
      letter-spacing: 0.05em; color: var(--fb-text-muted);
    }

    /* No activity */
    .no-activity {
      text-align: center; padding: 64px 24px;
      color: var(--fb-text-muted);
    }
    .no-activity-icon { font-size: 36px; margin-bottom: 12px; }
    .no-activity p { font-size: 14px; margin: 0; }

    /* Sessions */
    .sessions-section { }
    .section-title {
      font-size: 17px; font-weight: 800; color: var(--fb-navy); margin: 0 0 4px;
    }
    .section-sub {
      font-size: 13px; color: var(--fb-text-muted); margin: 0 0 16px;
    }

    .session-card {
      background: #fff;
      border: 1px solid var(--fb-border);
      border-radius: 12px;
      overflow: hidden;
      margin-bottom: 12px;
    }
    .session-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      cursor: pointer;
      user-select: none;
      gap: 12px;
    }
    .session-head:hover { background: var(--fb-tint); }
    .session-head.open { border-bottom: 1px solid var(--fb-border); }
    .session-head-left {
      display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    }
    .session-head-right {
      display: flex; align-items: center; gap: 10px; flex-shrink: 0;
    }
    .session-num {
      font-size: 13.5px; font-weight: 700; color: var(--fb-navy);
    }
    .session-time { font-size: 12.5px; color: var(--fb-text-muted); }
    .session-badge {
      background: var(--fb-tint); border: 1px solid var(--fb-border);
      padding: 2px 8px; border-radius: 999px;
      font-size: 11px; font-weight: 700; color: var(--fb-navy);
    }
    .session-dwell { font-size: 12.5px; color: var(--fb-text-muted); }
    .ua-hint { font-size: 11.5px; color: var(--fb-text-muted); max-width: 200px;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .chevron { font-size: 10px; color: var(--fb-text-muted); }

    /* Event list */
    .session-body { padding: 16px 18px 8px; }
    .event-list { }
    .event-row {
      display: flex; gap: 14px; min-height: 36px;
    }
    .event-track {
      display: flex; flex-direction: column; align-items: center;
      width: 14px; flex-shrink: 0; padding-top: 4px;
    }
    .event-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: var(--fb-blue); flex-shrink: 0;
    }
    .event-line {
      flex: 1; width: 2px; background: var(--fb-border);
      margin-top: 3px; min-height: 16px;
    }
    .event-content {
      flex: 1; padding-bottom: 18px;
    }
    .event-header {
      display: flex; align-items: baseline; gap: 7px; flex-wrap: wrap;
    }
    .event-icon { font-size: 13px; }
    .event-label {
      font-size: 13.5px; font-weight: 600; color: var(--fb-navy);
    }
    .event-time {
      font-size: 11.5px; color: var(--fb-text-muted); margin-left: auto;
    }
    .event-detail {
      font-size: 12px; color: var(--fb-text-muted);
      margin-top: 3px; word-break: break-all;
    }

    @media (max-width: 600px) {
      .page { padding: 18px 16px 60px; }
      .summary-grid { grid-template-columns: repeat(2, 1fr); }
      .stat-card.wide { grid-column: span 2; }
    }
  `],
})
export class LinkActivityComponent implements OnInit {
  private readonly api = inject(CustomersApi);
  private readonly route = inject(ActivatedRoute);

  protected readonly data = signal<LinkActivity | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  private readonly openSessions = signal<Set<string>>(new Set());

  ngOnInit(): void {
    const linkId = this.route.snapshot.paramMap.get('linkId')!;
    this.api.getLinkActivity(linkId).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
        // Auto-expand first session
        if (d.sessions.length > 0) {
          this.openSessions.set(new Set([d.sessions[d.sessions.length - 1].id]));
        }
      },
      error: () => {
        this.error.set('Could not load activity for this link.');
        this.loading.set(false);
      },
    });
  }

  protected backLink(): string[] {
    const customerId = this.route.snapshot.paramMap.get('id');
    return customerId ? ['/customers', customerId] : ['/customers'];
  }

  protected toggleSession(id: string): void {
    this.openSessions.update((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  protected isOpen(id: string): boolean {
    return this.openSessions().has(id);
  }

  protected eventIcon(type: string): string {
    return EVENT_ICON[type] ?? '•';
  }

  protected eventLabel(e: LinkActivityEvent): string {
    const p = e.payload;
    switch (e.eventType) {
      case 'page_view':
        return p['page'] === 'idea_detail' ? 'Viewed idea page' : 'Opened the portal';
      case 'navigation':
        return e.interaction
          ? `Clicked on: ${e.interaction.title}`
          : 'Navigated to idea';
      case 'section_dwell': {
        const section = String(p['section'] ?? '');
        const map: Record<string, string> = {
          listing: 'ideas listing',
          idea: 'idea details',
          answer: "Feebak's answer",
          related: 'related activity',
        };
        return `Read ${map[section] ?? section} section`;
      }
      case 'demo_request':
        return 'Requested a demo';
      case 'outbound_click':
        return 'Clicked an external link';
      case 'image_click':
        return 'Clicked an image';
      case 'link_click':
        return 'Link opened';
      default:
        return e.eventType.replace(/_/g, ' ');
    }
  }

  protected eventDetail(e: LinkActivityEvent): string | null {
    const p = e.payload;
    switch (e.eventType) {
      case 'section_dwell': {
        const ms = Number(p['dwellMs'] ?? 0);
        return ms > 0 ? `${this.formatDwell(ms)} on page` : null;
      }
      case 'outbound_click':
      case 'image_click':
        return p['href'] ? String(p['href']) : null;
      case 'demo_request':
        return p['calendlyUrl'] ? String(p['calendlyUrl']) : null;
      default:
        return null;
    }
  }

  protected sessionDwell(s: LinkActivitySession): number {
    return s.events
      .filter((e) => e.eventType === 'section_dwell')
      .reduce((sum, e) => sum + (Number(e.payload['dwellMs']) || 0), 0);
  }

  protected formatDwell(ms: number): string {
    if (ms < 1000) return '<1s';
    const secs = Math.round(ms / 1000);
    if (secs < 60) return `${secs}s`;
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  }

  protected shortUA(ua: string | null): string {
    if (!ua) return 'Unknown device';
    if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS device';
    if (ua.includes('Android')) return 'Android device';
    if (ua.includes('Mac OS X')) return 'macOS';
    if (ua.includes('Windows')) return 'Windows';
    if (ua.includes('Linux')) return 'Linux';
    return 'Unknown device';
  }
}
