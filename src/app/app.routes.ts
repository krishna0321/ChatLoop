import { Routes } from '@angular/router';

import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';

import { LoginComponent } from './features/auth/login/login.component';
import { EmailActionComponent } from './features/auth/login/email-action.component';

import { authGuard, signedOutGuard } from './core/guards/auth.guard';
import { features } from './features-config';

const hub = () => import('./features/hub/hub').then((m) => m.Hub);
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/home').then((m) => m.Home),
  },
  {
    path: 'demo',
    loadComponent: () =>
      import('./features/chats/chats.component').then((m) => m.ChatsComponent),
    data: { demo: true },
  },
  {
    path: 'demo/studio',
    loadComponent: () =>
      import('./features/studio/studio').then((m) => m.Studio),
    data: { demo: true },
  },
  // Local-only guest tools. The shared guest session never touches Firebase.
  { path: 'demo/space', loadComponent: () => import('./features/review/preview').then(m => m.PreviewSpaceComponent), data: { demo: true } },
  { path: 'demo/shield', loadComponent: () => import('./features/review/preview').then(m => m.PreviewShieldComponent), data: { demo: true } },
  { path: 'demo/find', loadComponent: () => import('./features/review/preview').then(m => m.PreviewInboxComponent), data: { demo: true, reviewFeature: 'find' } },
  { path: 'demo/focus', loadComponent: () => import('./features/review/preview').then(m => m.PreviewInboxComponent), data: { demo: true, reviewFeature: 'focus' } },
  {
    path: 'app/studio',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/studio/studio').then((m) => m.Studio),
  },
  {
    path: 'app/space',
    canActivate: [authGuard],
    loadComponent: () => import('./features/space/space').then((m) => m.Space),
  },
  {
    path: 'app/chats',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/chats/chats.component').then((m) => m.ChatsComponent),
  },
  {
    path: 'app/group/:id',
    pathMatch: 'full',
    redirectTo: ({ params }) =>
      params['id'] === 'create'
        ? '/app/new-group'
        : '/app/chats?room=' + encodeURIComponent(params['id']) + '&kind=rooms',
  },
  {
    path: 'app/chat/:id',
    pathMatch: 'full',
    redirectTo: ({ params }) =>
      '/app/chats?room=' + encodeURIComponent(params['id']) + '&kind=chats',
  },
  /* ========================
     AUTH ROUTES (PUBLIC)
  ======================== */
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      ...(features.authenticatedReview
        ? ['action','auth/action','register','forgot-password'].map(path=>({path,loadComponent:()=>import('./features/review/preview').then(m=>m.PreviewAuthComponent)}))
        : [
          {path:'action',component:EmailActionComponent},
          {path:'auth/action',component:EmailActionComponent},
          {path:'register',canActivate:[signedOutGuard],component:LoginComponent},
          {path:'forgot-password',component:LoginComponent},
        ]),

      { path: 'login', canActivate: [signedOutGuard], component: LoginComponent },
    ],
  },

  { path: 'app', pathMatch: 'full', redirectTo: 'app/chats' },
  ...[
    'u/:uid',
    'app/user/:uid',
    'app/create-room',
    'app/new-group',
    'app/group/:id/info',
    'app/group/:id/add-members',
    'app/users',
    'app/profile',
    'app/settings',
    'app/contact',
    'app/about',
    'app/faq',
  ].map((path) => ({ path, canActivate: [authGuard], loadComponent: hub })),
  { path: '**', loadComponent: () => import('./features/unavailable').then((m) => m.Unavailable) },
];
