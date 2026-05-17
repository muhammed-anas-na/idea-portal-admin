import { CommonModule, DatePipe } from '@angular/common';
import { Component, Input, computed } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { CustomerDetail, Interaction, InteractionKind } from './types';

@Component({
  selector: 'fb-customer-view',
  standalone: true,
  imports: [CommonModule, DatePipe],
  template: `
    <article
      class="cv"
      [style.--cv-accent]="accent()"
    >
      <header class="cv-hero">
        <div class="cv-hero-inner">
          <img src="feebak-logo.png" alt="Feebak" class="cv-logo" />
          <p class="cv-eyebrow">Hi {{ firstName() }} —</p>
          <h1>Your Genesys ideas, with Feebak's take on each one.</h1>
          <p class="cv-tagline">
            The Complete Voice of the Customer (VoC) Solution for Genesys Cloud.
          </p>
        </div>
      </header>

      <section class="cv-body">
        <div *ngIf="introHtml()" class="cv-intro" [innerHTML]="introHtml()"></div>

        <ol class="cv-feed">
          <li *ngFor="let it of interactions(); trackBy: trackById" class="cv-card">
            <div class="cv-card-meta">
              <span class="cv-kind" [attr.data-kind]="it.kind">{{ kindLabel(it.kind) }}</span>
              <span class="cv-date" *ngIf="it.occurredOn">
                {{ it.occurredOn | date: 'mediumDate' }}
              </span>
              <a class="cv-source" [href]="it.sourceUrl" target="_blank" rel="noopener">
                {{ it.sourceId || 'View on Genesys' }} ↗
              </a>
            </div>
            <h2 class="cv-card-title">{{ it.title }}</h2>
            <p *ngIf="it.body" class="cv-card-body">{{ it.body }}</p>

            <div *ngIf="answerHtml(it)" class="cv-answer">
              <div class="cv-answer-flag">
                Feebak's take
                <span *ngIf="it.answer && !it.answer.isPublished" class="cv-draft">DRAFT</span>
              </div>
              <div class="cv-answer-body" [innerHTML]="answerHtml(it)"></div>
              <a
                *ngIf="it.answer?.product"
                class="cv-product"
                [href]="it.answer!.product!.url"
                target="_blank"
                rel="noopener"
              >
                Try {{ it.answer!.product!.name }} →
              </a>
            </div>

            <div *ngIf="!answerHtml(it)" class="cv-answer cv-answer-empty">
              <em>No Feebak answer yet.</em>
            </div>
          </li>
        </ol>

        <div *ngIf="outroHtml()" class="cv-outro" [innerHTML]="outroHtml()"></div>
      </section>

      <footer class="cv-foot">
        <p>Built for {{ data.name }} · powered by Feebak.</p>
      </footer>
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .cv {
        --cv-accent: var(--fb-blue);
        background: #fff;
        font-family: var(--fb-font);
        color: var(--fb-text);
      }
      .cv-hero {
        background: linear-gradient(135deg, var(--fb-navy-deep) 0%, var(--fb-navy) 60%, var(--cv-accent) 160%);
        color: #fff;
        padding: 60px 32px;
      }
      .cv-hero-inner {
        max-width: 760px;
        margin: 0 auto;
      }
      .cv-logo {
        height: 32px;
        filter: brightness(0) invert(1);
        margin-bottom: 28px;
      }
      .cv-eyebrow {
        margin: 0 0 8px;
        font-size: 14px;
        opacity: 0.85;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        font-weight: 600;
      }
      .cv-hero h1 {
        margin: 0 0 12px;
        font-size: 30px;
        line-height: 1.2;
        font-weight: 800;
        letter-spacing: -0.01em;
      }
      .cv-tagline {
        margin: 0;
        font-size: 15px;
        opacity: 0.85;
      }
      .cv-body {
        max-width: 760px;
        margin: 0 auto;
        padding: 40px 32px 32px;
      }
      .cv-intro,
      .cv-outro {
        background: var(--fb-tint);
        border-left: 3px solid var(--cv-accent);
        padding: 16px 20px;
        border-radius: 8px;
        margin-bottom: 32px;
        font-size: 14.5px;
        line-height: 1.6;
      }
      .cv-outro {
        margin: 32px 0 0;
      }
      .cv-feed {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        gap: 28px;
      }
      .cv-card {
        background: #fff;
        border: 1px solid var(--fb-border);
        border-radius: 12px;
        padding: 22px 24px;
        box-shadow: 0 2px 12px rgba(9, 31, 102, 0.04);
      }
      .cv-card-meta {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 12.5px;
        color: var(--fb-text-muted);
        margin-bottom: 8px;
        flex-wrap: wrap;
      }
      .cv-kind {
        text-transform: uppercase;
        letter-spacing: 0.06em;
        font-weight: 700;
        font-size: 11px;
        padding: 3px 8px;
        border-radius: 4px;
        background: var(--fb-tint);
        color: var(--fb-navy);
      }
      .cv-kind[data-kind='post'] {
        background: #e6efff;
        color: #1a4ec0;
      }
      .cv-kind[data-kind='comment'] {
        background: #f0e6ff;
        color: #5e3aaa;
      }
      .cv-kind[data-kind='reply'] {
        background: #ffe9e9;
        color: #a83232;
      }
      .cv-kind[data-kind='vote'] {
        background: #e7f3ee;
        color: #1f6b3e;
      }
      .cv-source {
        margin-left: auto;
        color: var(--fb-text-muted);
        font-size: 12.5px;
      }
      .cv-source:hover {
        color: var(--cv-accent);
      }
      .cv-card-title {
        margin: 0 0 8px;
        font-size: 18px;
        font-weight: 700;
        color: var(--fb-navy);
      }
      .cv-card-body {
        margin: 0;
        font-size: 14.5px;
        line-height: 1.6;
        color: var(--fb-text);
        white-space: pre-line;
      }
      .cv-answer {
        margin-top: 18px;
        padding: 18px 20px;
        background: linear-gradient(135deg, var(--fb-tint), #fff);
        border: 1px solid #d9e3ff;
        border-radius: 10px;
      }
      .cv-answer-flag {
        font-size: 11.5px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        font-weight: 800;
        color: var(--cv-accent);
        margin-bottom: 8px;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .cv-draft {
        background: #fff5e0;
        color: #8a5a00;
        padding: 1px 6px;
        font-size: 10px;
        border-radius: 3px;
      }
      .cv-answer-body {
        font-size: 14.5px;
        line-height: 1.65;
      }
      .cv-answer-body :first-child {
        margin-top: 0;
      }
      .cv-answer-body :last-child {
        margin-bottom: 0;
      }
      .cv-answer-body img,
      .cv-answer-body iframe {
        max-width: 100%;
        border-radius: 8px;
        margin: 8px 0;
      }
      .cv-answer-body iframe {
        aspect-ratio: 16 / 9;
        width: 100%;
        height: auto;
        border: 0;
      }
      .cv-answer-body a {
        color: var(--cv-accent);
      }
      .cv-product {
        display: inline-block;
        margin-top: 14px;
        background: var(--cv-accent);
        color: #fff;
        font-weight: 700;
        font-size: 13.5px;
        padding: 8px 14px;
        border-radius: 7px;
      }
      .cv-product:hover {
        text-decoration: none;
        opacity: 0.9;
      }
      .cv-answer-empty {
        font-size: 13px;
        color: var(--fb-text-muted);
        background: #fafbff;
        border-style: dashed;
      }
      .cv-foot {
        max-width: 760px;
        margin: 0 auto;
        padding: 24px 32px 48px;
        border-top: 1px solid var(--fb-border);
        text-align: center;
        font-size: 12.5px;
        color: var(--fb-text-muted);
      }
    `,
  ],
})
export class CustomerViewComponent {
  @Input({ required: true }) data!: CustomerDetail;
  @Input() showUnpublished = false;

  constructor(private readonly sanitizer: DomSanitizer) {}

  protected accent = computed(() => this.data?.page?.accentColor || '#286EFA');

  protected firstName = computed(() => (this.data?.name || '').split(/\s+/)[0] || 'there');

  protected interactions = computed(() => this.data?.interactions ?? []);

  protected introHtml = (): SafeHtml | null => {
    const html = this.data?.page?.introHtml?.trim();
    return html ? this.sanitizer.bypassSecurityTrustHtml(html) : null;
  };

  protected outroHtml = (): SafeHtml | null => {
    const html = this.data?.page?.outroHtml?.trim();
    return html ? this.sanitizer.bypassSecurityTrustHtml(html) : null;
  };

  protected answerHtml(it: Interaction): SafeHtml | null {
    const a = it.answer;
    if (!a) return null;
    if (!this.showUnpublished && !a.isPublished) return null;
    const html = a.contentHtml?.trim();
    return html ? this.sanitizer.bypassSecurityTrustHtml(html) : null;
  }

  protected kindLabel(kind: InteractionKind): string {
    return kind;
  }

  protected trackById(_: number, it: Interaction): string {
    return it.id;
  }
}
