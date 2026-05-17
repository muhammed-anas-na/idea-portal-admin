import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.accessToken();

  const isAuthEndpoint = /\/auth\/(login|signup|refresh|admin-exists)/.test(req.url);

  const outbound = token && !isAuthEndpoint
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(outbound).pipe(
    catchError((err) => {
      if (err?.status === 401 && !isAuthEndpoint) {
        auth.clearLocal();
        if (!router.url.startsWith('/login') && !router.url.startsWith('/signup')) {
          void router.navigate(['/login']);
        }
      }
      return throwError(() => err);
    }),
  );
};
