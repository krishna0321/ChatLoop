import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Icon } from './chats/icon';

@Component({
  selector: 'cl-unavailable',
  imports: [RouterLink, Icon],
  template: `
    <main class="state-page">
      <a class="brand" routerLink="/"><img src="assets/loop.svg" width="38" alt="" />ChatLoop</a>
      <section class="glass-panel state-card">
        <span class="symbol"><cl-icon [name]="review ? 'ShieldCheck' : 'Inbox'" /></span>
        <small>{{ review ? 'Safe review workspace' : 'Page unavailable' }}</small>
        <h1>{{ review ? 'ChatLoop 4.0 review preview' : 'This page isn’t available' }}</h1>
        <p>{{ review ? 'This preview uses fictional conversations and illustrative account pages only. Real authentication, private workspace access and database writes are disabled to protect the live application.' : 'The address may have changed, or the page may no longer exist. Return home or explore the guest workspace.' }}</p>
        <div class="actions"><a class="primary" routerLink="/demo">Open the guest inbox <cl-icon name="ArrowRight" /></a><a routerLink="/">Return home</a></div>
      </section>
    </main>`,
  styles: [`
    :host { display:block; min-height:100dvh; color:var(--text); background:var(--glass-bg); }
    .state-page { width:min(100%, 980px); margin:auto; padding:clamp(16px,4vw,48px); display:grid; gap:clamp(35px,7vh,80px); }
    .brand { display:inline-flex; align-items:center; gap:10px; font-size:23px; font-weight:800; justify-self:start; color:var(--text); text-decoration:none; }
    .state-card { text-align:center; display:grid; place-items:center; gap:16px; padding:clamp(25px,6vw,72px); }
    .symbol { width:68px; height:68px; display:grid; place-items:center; background:var(--glass-active); color:var(--brand-text); border-radius:20px; font-size:33px; }
    small { color:var(--brand-text); font-weight:700; letter-spacing:.035em; }
    h1 { font-size:clamp(28px,5vw,48px); line-height:1.11; letter-spacing:-.05em; margin:0; overflow-wrap:anywhere; }
    p { max-width:540px; line-height:1.7; color:var(--muted); font-size:16px; margin:0; }
    .actions { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:10px; margin-top:6px; }
    .actions a { min-height:44px; padding:10px 14px; display:inline-flex; align-items:center; justify-content:center; gap:8px; border-radius:12px; color:var(--brand-text); font-weight:700; }
    .actions .primary { background:var(--brand); color:white; text-decoration:none; }
    a:focus-visible { outline:2px solid var(--brand-text); outline-offset:3px; }
  `],
})
export class Unavailable {
  review = inject(ActivatedRoute).snapshot.data['review'] === true;
}
