import { Routes } from '@angular/router';

import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { AppLayoutComponent } from './layouts/app-layout/app-layout.component';

import { LoginComponent } from './features/auth/login/login.component';

import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'demo',
    loadComponent: () => import('./features/chats/chats.component').then((m) => m.ChatsComponent),
    data: { demo: true },
  },
  {
    path: 'app/chats',
    canActivate: [authGuard],
    loadComponent: () => import('./features/chats/chats.component').then((m) => m.ChatsComponent),
  },
  {
    path: 'app/group/:id',
    pathMatch: 'full',
    redirectTo: ({ params }) =>
      params['id'] === 'create' ? '/app/new-group' : '/app/chats?room=' + encodeURIComponent(params['id']),
  },
  {
    path: 'app/chat/:id',
    pathMatch: 'full',
    redirectTo: ({ params }) => '/app/chats?room=' + encodeURIComponent(params['id']),
  },
  /* ========================
     AUTH ROUTES (PUBLIC)
  ======================== */
  {
    path: '',
    component: AuthLayoutComponent,
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },

      { path: 'login', component: LoginComponent },
      { path: 'register', component: LoginComponent },

      { path: 'forgot-password', component: LoginComponent },
    ],
  },

  /* ========================
     PUBLIC PROFILE (NO LOGIN)
  ======================== */
  {
    path: 'u/:uid',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/users/user-profile/user-profile.component').then((m) => m.UserProfileComponent),
  },

  /* ========================
     MAIN APP (PROTECTED)
  ======================== */
  {
    path: 'app',
    component: AppLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'chats', pathMatch: 'full' },

      // 🔥 CREATE ROOM
      {
        path: 'create-room',
        loadComponent: () =>
          import('./features/chats/create-room/create-room.component').then((m) => m.CreateRoomComponent),
      },

      // 🔥 GROUP SYSTEM
      {
        path: 'new-group',
        loadComponent: () =>
          import('./features/group/create-group/create-group.component').then(
            (m) => m.CreateGroupComponent,
          ),
      },
      {
        path: 'group/:id/info',
        loadComponent: () =>
          import('./features/group/group-info/group-info.component').then((m) => m.GroupInfoComponent),
      },
      {
        path: 'group/:id/add-members',
        loadComponent: () =>
          import('./features/group/add-members/add-members.component').then((m) => m.AddMembersComponent),
      },

      // 🔥 USERS
      {
        path: 'users',
        loadComponent: () => import('./features/users/users.component').then((m) => m.UsersComponent),
      },

      // 🔥 USER PROFILE (INSIDE APP)
      {
        path: 'user/:uid',
        loadComponent: () =>
          import('./features/users/user-profile/user-profile.component').then(
            (m) => m.UserProfileComponent,
          ),
      },

      // 🔥 PROFILE
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component').then((m) => m.ProfileComponent),
      },

      // 🔥 SETTINGS
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings.component').then((m) => m.SettingsComponent),
      },

      // 🔥 CONTACT
      {
        path: 'contact',
        loadComponent: () => import('./features/contact/contact.component').then((m) => m.ContactComponent),
      },

      // 🔥 ABOUT
      {
        path: 'about',
        loadComponent: () => import('./features/about/about.component').then((m) => m.AboutComponent),
      },

      // 🔥 FAQ
      {
        path: 'faq',
        loadComponent: () => import('./features/faq/faq.component').then((m) => m.FaqComponent),
      },
    ],
  },

  /* ========================
     FALLBACK
  ======================== */
  { path: '**', redirectTo: '/login' },
];
