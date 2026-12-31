import { Component } from '@angular/core';
import { RouterLink, Routes } from '@angular/router';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `<main style="max-width:40rem;margin:12vh auto;padding:2rem">
    <h1>ChatLoop 4.0 review preview</h1>
    <p>This hosted preview uses fictional conversations only. Real authentication,
      private workspace access and database writes are disabled to protect the live application.</p>
    <a routerLink="/demo">Open the guest inbox</a> · <a routerLink="/">Return home</a>
  </main>`,
})
export class PreviewNotice {}

export const routes: Routes = [
  {path: '', pathMatch: 'full', loadComponent: () => import('./features/home').then(m => m.Home)},
  {path: 'demo', loadComponent: () => import('./features/chats/chats.component').then(m => m.ChatsComponent), data: {demo: true}},
  {path: 'demo/studio', loadComponent: () => import('./features/studio/studio').then(m => m.Studio), data: {demo: true}},
  {path: 'preview-unavailable', component: PreviewNotice},
  {path: '**', redirectTo: 'preview-unavailable'},
];
