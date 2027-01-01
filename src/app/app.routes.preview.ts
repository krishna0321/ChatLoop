import { Routes } from '@angular/router';
import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';

const visualAuth = () =>
  import('./features/review/preview').then((m) => m.PreviewAuthComponent);
const visualInbox = () =>
  import('./features/review/preview').then((m) => m.PreviewInboxComponent);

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
  {
    path: 'demo/find',
    loadComponent: visualInbox,
    data: { demo: true, reviewFeature: 'find' },
  },
  {
    path: 'demo/focus',
    loadComponent: visualInbox,
    data: { demo: true, reviewFeature: 'focus' },
  },
  {
    path: 'demo/space',
    loadComponent: () =>
      import('./features/review/preview').then((m) => m.PreviewSpaceComponent),
  },
  {
    path: 'demo/shield',
    loadComponent: () =>
      import('./features/review/preview').then((m) => m.PreviewShieldComponent),
  },
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      { path: 'action', loadComponent: visualAuth },
      { path: 'auth/action', loadComponent: visualAuth },
      { path: 'login', loadComponent: visualAuth },
      { path: 'register', loadComponent: visualAuth },
      { path: 'forgot-password', loadComponent: visualAuth },
    ],
  },
  { path: 'preview-unavailable', loadComponent: () => import('./features/unavailable').then((m) => m.Unavailable), data: { review: true } },
  { path: '**', redirectTo: 'preview-unavailable' },
];
