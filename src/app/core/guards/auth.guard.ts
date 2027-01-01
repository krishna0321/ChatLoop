import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { authState } from '@angular/fire/auth';
import { map, take } from 'rxjs/operators';
import { defaultReturnUrl, safeReturnUrl } from './return-path';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  // ✅ Wait for authState only ONCE, then allow/deny
  return authState(auth).pipe(
    take(1),
    map((user) => {
      if (user) return true;

      return router.createUrlTree(['/login'], { queryParams: { returnTo: safeReturnUrl(state.url) || defaultReturnUrl } });
    }),
  );
};

// An existing signed-in session should not be sent through sign-in again.
// Recovery and action-code routes deliberately remain public.
export const signedOutGuard: CanActivateFn = (route) => {
  const auth = inject(Auth);
  const router = inject(Router);
  return authState(auth).pipe(
    take(1),
    map(user => user
      ? router.parseUrl(safeReturnUrl(route.queryParamMap.get('returnTo')) || defaultReturnUrl)
      : true),
  );
};
