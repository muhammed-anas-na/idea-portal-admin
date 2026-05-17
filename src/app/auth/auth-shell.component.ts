import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'fb-auth-shell',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="auth-shell">
      <aside class="auth-shell__brand">
        <div class="auth-shell__brand-inner">
          <img src="feebak-logo.png" alt="Feebak" class="auth-shell__logo" />
          <h1 class="auth-shell__headline">Idea Portal Admin</h1>
          <p class="auth-shell__tagline">
            The Complete Voice of the Customer (VoC) Solution for Genesys Cloud.
          </p>
          <ul class="auth-shell__features">
            <li>Curate ideas, comments and votes from the Genesys portal</li>
            <li>Author Feebak solutions with rich text and video</li>
            <li>Track every recipient's journey end-to-end</li>
          </ul>
        </div>
      </aside>
      <main class="auth-shell__panel">
        <div class="auth-shell__card">
          <header class="auth-shell__card-header">
            <h2>{{ title }}</h2>
            <p *ngIf="subtitle" class="auth-shell__subtitle">{{ subtitle }}</p>
          </header>
          <ng-content />
        </div>
      </main>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
      }
      .auth-shell {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        min-height: 100vh;
      }
      @media (max-width: 880px) {
        .auth-shell {
          grid-template-columns: 1fr;
        }
        .auth-shell__brand {
          display: none;
        }
      }
      .auth-shell__brand {
        background: linear-gradient(135deg, var(--fb-navy-deep) 0%, var(--fb-navy) 60%, var(--fb-blue) 140%);
        color: #fff;
        padding: 56px 48px;
        display: flex;
        align-items: center;
      }
      .auth-shell__brand-inner {
        max-width: 420px;
      }
      .auth-shell__logo {
        width: 168px;
        height: auto;
        margin-bottom: 40px;
        filter: brightness(0) invert(1);
      }
      .auth-shell__headline {
        font-size: 34px;
        font-weight: 800;
        letter-spacing: -0.01em;
        margin: 0 0 14px;
      }
      .auth-shell__tagline {
        font-size: 16px;
        line-height: 1.55;
        opacity: 0.85;
        margin: 0 0 32px;
      }
      .auth-shell__features {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        gap: 12px;
      }
      .auth-shell__features li {
        position: relative;
        padding-left: 24px;
        font-size: 14.5px;
        opacity: 0.92;
      }
      .auth-shell__features li::before {
        content: '';
        position: absolute;
        left: 0;
        top: 8px;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #fff;
      }
      .auth-shell__panel {
        padding: 56px 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--fb-surface);
      }
      .auth-shell__card {
        width: 100%;
        max-width: 420px;
        background: #fff;
        border: 1px solid var(--fb-border);
        border-radius: var(--fb-radius);
        box-shadow: var(--fb-shadow);
        padding: 40px 36px;
      }
      .auth-shell__card-header {
        margin-bottom: 24px;
      }
      .auth-shell__card-header h2 {
        margin: 0;
        font-size: 24px;
        font-weight: 700;
        color: var(--fb-navy);
      }
      .auth-shell__subtitle {
        margin: 6px 0 0;
        color: var(--fb-text-muted);
        font-size: 14px;
      }
    `,
  ],
})
export class AuthShellComponent {
  @Input() title = '';
  @Input() subtitle: string | null = null;
}
