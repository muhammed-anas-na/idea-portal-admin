import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'fb-admin-shell',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <header class="shell-header">
      <a class="brand" routerLink="/customers">
        <img src="feebak-logo.png" alt="Feebak" />
        <span>Idea Portal Admin</span>
      </a>
      <nav class="shell-nav">
        <a routerLink="/customers" routerLinkActive="active">Customers</a>
        <a routerLink="/ideas" routerLinkActive="active">Ideas</a>
        <a routerLink="/use-cases" routerLinkActive="active">Use Cases</a>
      </nav>
      <div class="spacer"></div>
      <span class="who" *ngIf="auth.admin() as admin">{{ admin.email }}</span>
      <button type="button" class="signout" (click)="signOut()">Sign out</button>
    </header>
    <main class="shell-body">
      <router-outlet />
    </main>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        min-height: 100vh;
      }
      .shell-header {
        display: flex;
        align-items: center;
        gap: 28px;
        padding: 14px 28px;
        background: var(--fb-navy-deep);
        color: #fff;
        position: sticky;
        top: 0;
        z-index: 10;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 12px;
        color: #fff;
        font-weight: 700;
      }
      .brand:hover {
        text-decoration: none;
      }
      .brand img {
        height: 28px;
        filter: brightness(0) invert(1);
      }
      .shell-nav {
        display: flex;
        gap: 4px;
      }
      .shell-nav a {
        color: rgba(255, 255, 255, 0.78);
        font-weight: 600;
        font-size: 14px;
        padding: 8px 14px;
        border-radius: 6px;
      }
      .shell-nav a:hover {
        color: #fff;
        text-decoration: none;
        background: rgba(255, 255, 255, 0.08);
      }
      .shell-nav a.active {
        color: #fff;
        background: rgba(255, 255, 255, 0.16);
      }
      .spacer {
        flex: 1;
      }
      .who {
        color: rgba(255, 255, 255, 0.7);
        font-size: 13.5px;
      }
      .signout {
        background: transparent;
        color: #fff;
        border: 1px solid rgba(255, 255, 255, 0.4);
        border-radius: 6px;
        padding: 6px 14px;
        cursor: pointer;
        font-weight: 600;
        font-size: 13.5px;
      }
      .signout:hover {
        background: rgba(255, 255, 255, 0.1);
      }
      .shell-body {
        flex: 1;
        background: var(--fb-surface);
      }
    `,
  ],
})
export class AdminShellComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected signOut(): void {
    this.auth.logout().subscribe({
      complete: () => this.router.navigate(['/login']),
      error: () => this.router.navigate(['/login']),
    });
  }
}
