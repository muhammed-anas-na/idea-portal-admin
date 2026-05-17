import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { QuillModule } from 'ngx-quill';
import { CustomersApi } from './customers.api';
import { CustomerDetail, Interaction } from './types';

const KIND_LABEL: Record<string, string> = {
  post: 'Idea',
  comment: 'Comment',
  reply: 'Reply',
  vote: 'Vote',
};

@Component({
  selector: 'fb-customer-customization',
  standalone: true,
  imports: [CommonModule, FormsModule, QuillModule],
  template: `
    <!-- ── Page settings ─────────────────────────────── -->
    <section class="card">
      <div class="card-head">
        <div>
          <h3>Page settings</h3>
          <p class="hint">Appearance and visibility of the customer's portal page</p>
        </div>
        <span class="status-msg" [class.saved]="pageStatus() === 'Saved ✓'">{{ pageStatus() }}</span>
      </div>

      <div class="settings-grid">
        <div class="field-group">
          <span class="field-label">Accent color</span>
          <div class="color-row">
            <label class="color-swatch-wrap" title="Pick a color">
              <span class="color-swatch" [style.background]="page.accentColor"></span>
              <input type="color" [(ngModel)]="page.accentColor" (change)="savePage()" />
            </label>
            <span class="color-hex">{{ page.accentColor }}</span>
          </div>
        </div>

        <div class="field-group" style="grid-column: 1 / -1">
          <span class="field-label">Calendly link</span>
          <input
            class="text-input"
            type="url"
            [(ngModel)]="page.calendlyUrl"
            (blur)="savePage()"
            placeholder="https://calendly.com/your-name/demo"
          />
          <p class="field-hint">Used for the "Request a Demo" button on the portal page</p>
        </div>

        <div class="field-group">
          <span class="field-label">Visibility</span>
          <label class="toggle-wrap">
            <span class="toggle" [class.on]="page.isPublished">
              <input type="checkbox" [(ngModel)]="page.isPublished" (change)="savePage()" />
              <span class="thumb"></span>
            </span>
            <span class="toggle-text" [class.on]="page.isPublished">
              {{ page.isPublished ? 'Published' : 'Draft' }}
            </span>
          </label>
          <p class="field-hint">
            {{ page.isPublished
              ? 'Visible to anyone with the tracking link'
              : 'Only visible to you in preview mode' }}
          </p>
        </div>
      </div>
    </section>

    <!-- ── Intro message ──────────────────────────────── -->
    <section class="card">
      <div class="card-head">
        <div>
          <h3>Intro message</h3>
          <p class="hint">Personal greeting shown above the idea feed</p>
        </div>
        <div class="head-right">
          <span class="status-msg" [class.saved]="pageStatus() === 'Saved ✓'">{{ pageStatus() }}</span>
          <button class="btn ghost sm" type="button" (click)="savePage()">Save</button>
        </div>
      </div>
      <quill-editor
        [(ngModel)]="page.introHtml"
        placeholder="Write a personalized greeting for this customer…"
      ></quill-editor>
    </section>

    <!-- ── Interactions ───────────────────────────────── -->
    <div class="section-header">
      <div class="section-title">
        Interactions
        <span class="count-chip">{{ data.interactions.length }}</span>
      </div>
      <span class="hint">Write a Feebak answer for each relevant entry</span>
    </div>

    <div
      *ngFor="let it of data.interactions; trackBy: trackById"
      class="interaction-card"
      [class.is-open]="isExpanded(it.id)"
    >
      <!-- Collapsed header / click target -->
      <div
        class="int-header"
        (click)="toggleExpand(it.id)"
        role="button"
        [attr.aria-expanded]="isExpanded(it.id)"
      >
        <div class="int-left">
          <span class="kind-badge" [attr.data-kind]="it.kind">{{ kindLabel(it.kind) }}</span>
          <span class="int-title">{{ it.title }}</span>
        </div>
        <div class="int-right">
          <span *ngIf="answerDirty(it.id)" class="answer-state dirty">● Unsaved</span>
          <span *ngIf="!answerDirty(it.id) && it.answer?.isPublished" class="answer-state published">● Published</span>
          <span *ngIf="!answerDirty(it.id) && it.answer && !it.answer.isPublished" class="answer-state draft">◯ Draft</span>
          <span *ngIf="!answerDirty(it.id) && !it.answer" class="answer-state none">No answer</span>
          <svg class="chevron" [class.open]="isExpanded(it.id)" width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>

      <!-- Expanded body -->
      <div class="int-body" *ngIf="isExpanded(it.id)">

        <!-- Original interaction context -->
        <div class="source-block" *ngIf="it.body || it.sourceUrl">
          <div class="source-label">Original interaction</div>
          <p class="source-text" *ngIf="it.body">{{ it.body }}</p>
          <a *ngIf="it.sourceUrl" class="source-link" [href]="it.sourceUrl" target="_blank" rel="noopener">
            View on Genesys Ideas Lab →
          </a>
        </div>

        <!-- Answer editor -->
        <div class="answer-zone">
          <div class="answer-label-row">
            <span class="answer-zone-label">Feebak's answer</span>
            <span
              class="status-msg sm"
              [class.saved]="answerStatus(it.id) === 'Saved ✓'"
            >{{ answerStatus(it.id) }}</span>
          </div>

          <quill-editor
            [ngModel]="answerHtmlFor(it)"
            (ngModelChange)="onAnswerChange(it.id, $event)"
            placeholder="Explain how Feebak addresses this idea or comment…"
          />

          <div class="answer-controls">
            <label class="toggle-wrap">
              <span class="toggle sm" [class.on]="answerPublishedFor(it)">
                <input
                  type="checkbox"
                  [ngModel]="answerPublishedFor(it)"
                  (ngModelChange)="onPublishedChange(it.id, $event)"
                />
                <span class="thumb"></span>
              </span>
              <span class="toggle-text sm" [class.on]="answerPublishedFor(it)">
                {{ answerPublishedFor(it) ? 'Publish answer' : 'Keep as draft' }}
              </span>
            </label>

            <div class="controls-right">
              <button
                *ngIf="it.answer"
                class="btn ghost sm"
                style="color: var(--fb-danger)"
                type="button"
                (click)="deleteAnswer(it.id)"
              >Delete</button>
              <button
                class="btn primary sm"
                type="button"
                (click)="saveAnswer(it.id)"
                [disabled]="!answerDirty(it.id)"
              >Save answer</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Outro message ──────────────────────────────── -->
    <section class="card" style="margin-top: 18px">
      <div class="card-head">
        <div>
          <h3>Outro message</h3>
          <p class="hint">Closing section — great place for a demo request CTA</p>
        </div>
        <div class="head-right">
          <span class="status-msg" [class.saved]="pageStatus() === 'Saved ✓'">{{ pageStatus() }}</span>
          <button class="btn ghost sm" type="button" (click)="savePage()">Save</button>
        </div>
      </div>
      <quill-editor
        [(ngModel)]="page.outroHtml"
        placeholder="Add a call-to-action or closing message…"
      ></quill-editor>
    </section>

    <div class="form-error" *ngIf="error()">{{ error() }}</div>
  `,
  styles: [
    `
      /* ── Base card ─────────────────────────────── */
      .card {
        background: #fff;
        border: 1px solid var(--fb-border);
        border-radius: 12px;
        padding: 20px 22px;
        margin-bottom: 16px;
      }
      .card h3 {
        margin: 0 0 2px;
        font-size: 15px;
        font-weight: 700;
        color: var(--fb-navy);
      }
      .card-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        margin-bottom: 16px;
      }
      .head-right {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }
      .hint {
        color: var(--fb-text-muted);
        font-size: 12.5px;
        margin: 2px 0 0;
      }

      /* ── Section header ────────────────────────── */
      .section-header {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        margin: 24px 0 12px;
      }
      .section-title {
        font-size: 15px;
        font-weight: 700;
        color: var(--fb-navy);
      }
      .count-chip {
        display: inline-block;
        background: var(--fb-tint);
        color: var(--fb-text-muted);
        font-size: 11px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        margin-left: 6px;
        vertical-align: middle;
      }

      /* ── Page settings grid ────────────────────── */
      .settings-grid {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: 18px 48px;
        align-items: start;
      }
      .field-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .field-label {
        font-size: 11px;
        font-weight: 700;
        color: var(--fb-text-muted);
        letter-spacing: 0.07em;
        text-transform: uppercase;
      }
      .color-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .color-swatch-wrap {
        display: flex;
        align-items: center;
        cursor: pointer;
        position: relative;
      }
      .color-swatch-wrap input[type='color'] {
        opacity: 0;
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        cursor: pointer;
        border: none;
        padding: 0;
      }
      .color-swatch {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        border: 2px solid rgba(0, 0, 0, 0.1);
        display: block;
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.1);
      }
      .color-hex {
        font-size: 12px;
        font-family: 'SF Mono', 'Fira Code', monospace;
        color: var(--fb-text-muted);
        background: var(--fb-tint);
        padding: 4px 8px;
        border-radius: 5px;
        letter-spacing: 0.05em;
      }
      .field-hint {
        font-size: 12px;
        color: var(--fb-text-muted);
        margin: 0;
      }
      .text-input {
        width: 100%;
        max-width: 400px;
        border: 1px solid var(--fb-border);
        border-radius: 7px;
        padding: 7px 11px;
        font-size: 13px;
        font-family: inherit;
        color: var(--fb-navy);
        background: #fff;
        box-sizing: border-box;
      }
      .text-input:focus {
        outline: none;
        border-color: var(--fb-blue);
        box-shadow: 0 0 0 3px rgba(40, 110, 250, 0.1);
      }

      /* ── Toggle switch ─────────────────────────── */
      .toggle-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
      }
      .toggle {
        position: relative;
        width: 38px;
        height: 22px;
        border-radius: 11px;
        background: #d0d5e0;
        transition: background 0.2s;
        flex-shrink: 0;
      }
      .toggle input {
        position: absolute;
        opacity: 0;
        width: 0;
        height: 0;
      }
      .toggle.on {
        background: var(--fb-blue);
      }
      .thumb {
        position: absolute;
        top: 2px;
        left: 2px;
        width: 18px;
        height: 18px;
        background: #fff;
        border-radius: 50%;
        transition: transform 0.2s;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
      }
      .toggle.on .thumb {
        transform: translateX(16px);
      }
      .toggle.sm {
        width: 30px;
        height: 17px;
        border-radius: 8.5px;
      }
      .toggle.sm .thumb {
        width: 13px;
        height: 13px;
      }
      .toggle.sm.on .thumb {
        transform: translateX(13px);
      }
      .toggle-text {
        font-size: 13px;
        color: var(--fb-text-muted);
        font-weight: 500;
      }
      .toggle-text.on {
        color: var(--fb-blue);
        font-weight: 600;
      }
      .toggle-text.sm {
        font-size: 12.5px;
      }

      /* ── Status messages ───────────────────────── */
      .status-msg {
        font-size: 12px;
        color: var(--fb-text-muted);
        transition: color 0.2s;
      }
      .status-msg.saved {
        color: #1f6b3e;
        font-weight: 600;
      }
      .status-msg.sm {
        font-size: 11.5px;
      }

      /* ── Interaction cards ─────────────────────── */
      .interaction-card {
        background: #fff;
        border: 1px solid var(--fb-border);
        border-radius: 10px;
        margin-bottom: 8px;
        overflow: hidden;
        transition: box-shadow 0.15s;
      }
      .interaction-card.is-open {
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
      }
      .int-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        padding: 13px 16px;
        cursor: pointer;
        user-select: none;
        transition: background 0.1s;
      }
      .int-header:hover {
        background: var(--fb-tint);
      }
      .int-left {
        display: flex;
        align-items: center;
        gap: 8px;
        overflow: hidden;
      }
      .int-title {
        font-size: 13.5px;
        font-weight: 600;
        color: var(--fb-navy);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .int-right {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }
      .answer-state {
        font-size: 11.5px;
        font-weight: 600;
      }
      .answer-state.published { color: #1f6b3e; }
      .answer-state.draft     { color: #8a5a00; }
      .answer-state.dirty     { color: var(--fb-blue); }
      .answer-state.none      { color: #b0b8c9; }
      .chevron {
        color: var(--fb-text-muted);
        transition: transform 0.2s;
        flex-shrink: 0;
      }
      .chevron.open {
        transform: rotate(180deg);
      }

      /* ── Interaction body ──────────────────────── */
      .int-body {
        border-top: 1px solid var(--fb-border);
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        background: #fdfdfe;
      }
      .source-block {
        background: #f5f6f9;
        border-left: 3px solid #d6dae5;
        border-radius: 0 6px 6px 0;
        padding: 10px 14px;
      }
      .source-label {
        font-size: 10px;
        text-transform: uppercase;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: var(--fb-text-muted);
        margin-bottom: 6px;
      }
      .source-text {
        font-size: 13.5px;
        color: var(--fb-navy);
        margin: 0 0 6px;
        white-space: pre-line;
        line-height: 1.55;
      }
      .source-link {
        font-size: 12px;
        color: var(--fb-blue);
        font-weight: 600;
        text-decoration: none;
      }
      .source-link:hover { text-decoration: underline; }

      /* ── Answer zone ───────────────────────────── */
      .answer-zone {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .answer-label-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .answer-zone-label {
        font-size: 11px;
        font-weight: 700;
        color: var(--fb-navy);
        text-transform: uppercase;
        letter-spacing: 0.07em;
      }
      .answer-controls {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-top: 6px;
        flex-wrap: wrap;
      }
      .controls-right {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      /* ── Kind badges ───────────────────────────── */
      .kind-badge {
        display: inline-block;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.07em;
        padding: 3px 7px;
        border-radius: 4px;
        text-transform: uppercase;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .kind-badge[data-kind='post']    { background: #e6efff; color: #1a4ec0; }
      .kind-badge[data-kind='comment'] { background: #f0e6ff; color: #5e3aaa; }
      .kind-badge[data-kind='reply']   { background: #ffe9e9; color: #a83232; }
      .kind-badge[data-kind='vote']    { background: #e7f3ee; color: #1f6b3e; }

      /* ── Buttons ───────────────────────────────── */
      .btn {
        font-weight: 700;
        font-size: 13px;
        border-radius: 7px;
        padding: 7px 14px;
        cursor: pointer;
        border: none;
        font-family: inherit;
        transition: background 0.15s, opacity 0.15s;
      }
      .btn.sm {
        font-size: 12px;
        padding: 5px 11px;
        border-radius: 6px;
      }
      .btn.primary {
        background: var(--fb-blue);
        color: #fff;
      }
      .btn.primary:hover:not(:disabled) { background: var(--fb-blue-hover); }
      .btn.primary:disabled { opacity: 0.45; cursor: not-allowed; }
      .btn.ghost {
        background: transparent;
        color: var(--fb-text-muted);
        border: 1px solid var(--fb-border);
      }
      .btn.ghost:hover { background: var(--fb-tint); color: var(--fb-navy); }

      /* ── Quill overrides ───────────────────────── */
      :host ::ng-deep .ql-toolbar.ql-snow {
        border-color: var(--fb-border);
        border-radius: 8px 8px 0 0;
        background: #fafbfc;
      }
      :host ::ng-deep .ql-container.ql-snow {
        border-color: var(--fb-border);
        border-radius: 0 0 8px 8px;
        min-height: 120px;
        font-family: inherit;
        font-size: 14px;
      }
      :host ::ng-deep .ql-editor {
        min-height: 120px;
        line-height: 1.6;
      }
      :host ::ng-deep .ql-editor.ql-blank::before {
        color: #b0b8c9;
        font-style: normal;
      }

      /* ── Error ─────────────────────────────────── */
      .form-error {
        background: #fdecec;
        border: 1px solid #f5c8c8;
        color: var(--fb-danger);
        padding: 10px 14px;
        font-size: 13px;
        border-radius: 8px;
        margin-top: 8px;
      }
    `,
  ],
})
export class CustomerCustomizationComponent implements OnChanges {
  @Input({ required: true }) data!: CustomerDetail;
  @Output() changed = new EventEmitter<void>();

  private readonly api = inject(CustomersApi);

  protected page = {
    introHtml: '',
    outroHtml: '',
    accentColor: '#286EFA',
    calendlyUrl: '',
    isPublished: false,
  };

  protected readonly answerHtml = signal<Record<string, string>>({});
  protected readonly answerPublished = signal<Record<string, boolean>>({});
  protected readonly answerDirtyMap = signal<Record<string, boolean>>({});
  protected readonly answerStatusMap = signal<Record<string, string>>({});
  protected readonly expandedSet = signal<Set<string>>(new Set());
  protected readonly pageStatus = signal('');
  protected readonly error = signal<string | null>(null);

  ngOnChanges(): void {
    if (!this.data) return;

    this.page = {
      introHtml: this.data.page?.introHtml ?? '',
      outroHtml: this.data.page?.outroHtml ?? '',
      accentColor: this.data.page?.accentColor ?? '#286EFA',
      calendlyUrl: this.data.page?.calendlyUrl ?? '',
      isPublished: this.data.page?.isPublished ?? false,
    };

    const html: Record<string, string> = {};
    const pub: Record<string, boolean> = {};
    for (const it of this.data.interactions) {
      html[it.id] = it.answer?.contentHtml ?? '';
      pub[it.id] = it.answer?.isPublished ?? false;
    }
    this.answerHtml.set(html);
    this.answerPublished.set(pub);
    this.answerDirtyMap.set({});

    // Auto-expand interactions that have no answer yet; if all answered, expand first
    const toExpand = new Set<string>(
      this.data.interactions.filter((i) => !i.answer).map((i) => i.id),
    );
    if (toExpand.size === 0 && this.data.interactions.length > 0) {
      toExpand.add(this.data.interactions[0].id);
    }
    this.expandedSet.set(toExpand);
  }

  protected isExpanded(id: string): boolean {
    return this.expandedSet().has(id);
  }

  protected toggleExpand(id: string): void {
    this.expandedSet.update((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  protected kindLabel(kind: string): string {
    return KIND_LABEL[kind] ?? kind;
  }

  protected answerHtmlFor(it: Interaction): string {
    return this.answerHtml()[it.id] ?? '';
  }

  protected answerPublishedFor(it: Interaction): boolean {
    return this.answerPublished()[it.id] ?? false;
  }

  protected onAnswerChange(id: string, html: string): void {
    this.answerHtml.update((s) => ({ ...s, [id]: html ?? '' }));
    this.answerDirtyMap.update((s) => ({ ...s, [id]: true }));
  }

  protected onPublishedChange(id: string, value: boolean): void {
    this.answerPublished.update((s) => ({ ...s, [id]: value }));
    this.answerDirtyMap.update((s) => ({ ...s, [id]: true }));
  }

  protected answerDirty(id: string): boolean {
    return !!this.answerDirtyMap()[id];
  }

  protected answerStatus(id: string): string {
    return this.answerStatusMap()[id] ?? '';
  }

  protected savePage(): void {
    this.pageStatus.set('Saving…');
    this.error.set(null);
    this.api
      .upsertPage(this.data.id, {
        introHtml: this.page.introHtml,
        outroHtml: this.page.outroHtml,
        accentColor: this.page.accentColor,
        calendlyUrl: this.page.calendlyUrl || null,
        isPublished: this.page.isPublished,
      })
      .subscribe({
        next: () => {
          this.pageStatus.set('Saved ✓');
          setTimeout(() => this.pageStatus.set(''), 2500);
          this.changed.emit();
        },
        error: (err: HttpErrorResponse) => {
          this.pageStatus.set('');
          this.error.set(this.extractError(err));
        },
      });
  }

  protected saveAnswer(id: string): void {
    this.error.set(null);
    this.answerStatusMap.update((s) => ({ ...s, [id]: 'Saving…' }));
    this.api
      .upsertAnswer(id, {
        contentHtml: this.answerHtml()[id] ?? '',
        isPublished: this.answerPublished()[id] ?? false,
      })
      .subscribe({
        next: () => {
          this.answerStatusMap.update((s) => ({ ...s, [id]: 'Saved ✓' }));
          this.answerDirtyMap.update((s) => ({ ...s, [id]: false }));
          setTimeout(
            () => this.answerStatusMap.update((s) => ({ ...s, [id]: '' })),
            2500,
          );
          this.changed.emit();
        },
        error: (err: HttpErrorResponse) => {
          this.answerStatusMap.update((s) => ({ ...s, [id]: '' }));
          this.error.set(this.extractError(err));
        },
      });
  }

  protected deleteAnswer(id: string): void {
    if (!confirm('Delete this Feebak answer? The interaction stays.')) return;
    this.api.removeAnswer(id).subscribe({
      next: () => this.changed.emit(),
      error: () => this.error.set('Failed to delete answer.'),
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
    return 'Save failed. Please try again.';
  }
}
