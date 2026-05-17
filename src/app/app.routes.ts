import { Routes } from '@angular/router';
import { authedOnlyGuard, guestOnlyGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'customers' },
  {
    path: 'login',
    canActivate: [guestOnlyGuard],
    loadComponent: () =>
      import('./auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'signup',
    canActivate: [guestOnlyGuard],
    loadComponent: () =>
      import('./auth/signup/signup.component').then((m) => m.SignupComponent),
  },
  {
    path: '',
    canActivate: [authedOnlyGuard],
    loadComponent: () =>
      import('./shell/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      {
        path: 'customers',
        loadComponent: () =>
          import('./customers/customers-list.component').then((m) => m.CustomersListComponent),
      },
      {
        path: 'customers/:id',
        loadComponent: () =>
          import('./customers/customer-detail.component').then((m) => m.CustomerDetailComponent),
      },
      {
        path: 'customers/:id/links/:linkId',
        loadComponent: () =>
          import('./customers/link-activity.component').then((m) => m.LinkActivityComponent),
      },
      {
        path: 'ideas',
        loadComponent: () =>
          import('./ideas/ideas-list.component').then((m) => m.IdeasListComponent),
      },
      {
        path: 'use-cases',
        loadComponent: () =>
          import('./use-cases/use-cases-list.component').then((m) => m.UseCasesListComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'customers' },
];
