import { Icon } from '../../features/chats/icon';
import { ThemeService } from '../../core/services/theme.service';
import { Component, inject, ChangeDetectionStrategy, ViewEncapsulation, ElementRef } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './auth-layout.component.css',
  template: `
    <main class="auth-shell">
      <header class="auth-header">
        <a routerLink="/" class="auth-brand"><img src="assets/loop.svg" width="37" alt="" />ChatLoop</a>
        <div class="auth-header-actions">
          <a routerLink="/" class="auth-home"><cl-icon name="ChevronLeft" /> Home</a>
          <button type="button" class="auth-theme" aria-label="Switch theme"
            (click)="theme.setMode(theme.getMode() === 'light' ? 'dark' : 'light')">
            <cl-icon [name]="theme.getMode() === 'light' ? 'Moon' : 'Sun'" />
          </button>
        </div>
      </header>
      <div class="auth-stage" [class.auth-register]="registerMode" [class.auth-recovery]="recoveryMode" [class.auth-switching]="switching" (animationend)="finishSwitch($event)">
        <section class="auth-form-zone" aria-label="Account access">
          <div class="auth-card"><router-outlet /></div>
        </section>
        <section class="auth-art" aria-label="ChatLoop product introduction">
          <div class="auth-backdrops" aria-hidden="true"><i class="auth-backdrop login"></i><i class="auth-backdrop register"></i><i class="auth-backdrop recovery"></i></div>
          @for (item of [mode]; track item) {
            <div class="auth-art-copy">
              <span class="auth-kicker"><span></span> {{ copy[item].label }}</span>
              <h1>{{ copy[item].title }}<br /><em>{{ copy[item].accent }}</em></h1>
              <p>{{ copy[item].description }}</p>
            </div>
          }
          <div class="auth-device-stage">
            <div class="auth-orbit auth-orbit-one" aria-hidden="true"></div><div class="auth-orbit auth-orbit-two" aria-hidden="true"></div>
            <div class="auth-art-device">
            <div class="auth-preview-title">
              <span><img src="assets/loop.svg" width="24" alt="" /> {{ slides[slide].title }}</span>
              <small>Fictional sample</small>
            </div>
            @switch (slide) {
              @case (0) {
                <div class="auth-art-chat">
                  <div class="auth-chat-person"><img src="assets/images/avatars/avatar-2.png" alt="" /><span><b>Weekend plans</b><small>Group conversation</small></span><cl-icon name="Ellipsis" /></div>
                  <p class="auth-timestamp">Today · 10:24</p>
                  <div class="auth-message"><b>Maya</b> Anyone free for coffee this weekend?</div>
                  <div class="auth-message mine">Count me in! Saturday at 10? <cl-icon name="CheckCheck" /></div>
                  <button type="button" class="auth-reaction" aria-label="React to illustrative message" [attr.aria-pressed]="reacted" (click)="reacted = !reacted">☕ {{ reacted ? 3 : 2 }}</button>
                  <div class="auth-message"><b>Dev</b> Sounds like a plan.</div>
                  <div class="auth-faux-composer"><cl-icon name="Paperclip" /><span>Sample conversation</span><cl-icon name="Send" /></div>
                </div>
              }
              @case (1) {
                <div class="auth-art-space">
                  <small>YOUR PRIVATE WORKSPACE</small>
                  <article><cl-icon name="FileText" /><div><b>Weekend ideas</b><p>Keep the good ideas where you can find them.</p></div></article>
                  <article><cl-icon name="Bookmark" /><div><b>Saved messages</b><p>One place for references worth keeping.</p></div></article>
                  <label><input type="checkbox" [checked]="packed" (change)="packed = !packed" /> Pack the camera</label>
                  <p class="auth-sample-tip">Illustrative checklist · no data is saved.</p>
                </div>
              }
              @case (2) {
                <div class="auth-art-studio" [style.--sample-accent]="sampleAccent">
                  <small>YOUR APPEARANCE, YOUR WAY</small>
                  <div class="auth-mini-chat"><span>Make it yours.</span><span>Message received <cl-icon name="CheckCheck" /></span></div>
                  <div class="auth-swatches" role="group" aria-label="Illustrative accent choices">
                    @for (color of colors; track color.hex) {
                      <button type="button" [style.background]="color.hex" [attr.aria-label]="'Preview ' + color.name" [attr.aria-pressed]="sampleAccent === color.hex" (click)="sampleAccent = color.hex"></button>
                    }
                  </div>
                  <p class="auth-sample-tip">Sample only · real appearance settings are in LoopStudio.</p>
                </div>
              }
              @case (3) {
                <div class="auth-art-recovery">
                  <span class="auth-recovery-icon"><cl-icon name="ShieldCheck" /></span>
                  <b>Secure account access</b>
                  <p>Account emails help you verify your address, recover access and manage your sign-in securely.</p>
                  <ol><li><cl-icon name="Inbox" /><span>Check your email and spam folder.</span></li><li><cl-icon name="Lock" /><span>Open the expected link and review the action.</span></li><li><cl-icon name="CheckCheck" /><span>Return to sign in.</span></li></ol>
                  <small>Guide only · no email is sent from this illustration.</small>
                </div>
              }
            }
          </div>

          </div>
          <div class="auth-tour-nav">
            <div role="group" aria-label="Authentication visual showcase">
              @for (item of slides; track item.title; let i = $index) {
                <button type="button" [attr.aria-pressed]="slide === i" (click)="slide = i" [attr.aria-label]="'Show ' + item.title"><cl-icon [name]="item.icon" /> <span>{{ item.title }}</span></button>
              }
            </div>
            <div class="auth-tour-progress" [attr.aria-label]="'Slide ' + (slide + 1) + ' of ' + slides.length"><i [style.--progress]="(slide + 1) / slides.length"></i><small>{{ slide + 1 }} / {{ slides.length }}</small></div>
          </div>
          <p class="auth-art-footer"><cl-icon name="Info" /> Interactive illustration · not a real account.</p>
        </section>

      </div>
    </main>
  `,
})
export class AuthLayoutComponent {
  theme = inject(ThemeService);
  private router = inject(Router);
  private host: ElementRef<HTMLElement> = inject(ElementRef);
  mode: 'login' | 'register' | 'recovery' = 'login';
  get registerMode() { return this.mode === 'register'; }
  get recoveryMode() { return this.mode === 'recovery'; }
  copy = {
    login: {label:'MAKE ROOM FOR YOUR PEOPLE', title:'Good company.', accent:'In your loop.', description:'Conversations, little plans and the things worth keeping.'},
    register: {label:'YOUR LOOP STARTS HERE', title:'Stay close.', accent:'Go further.', description:'Make a space for shared moments and personal ideas.'},
    recovery: {label:'ACCOUNT ACCESS', title:'Find your way', accent:'back in.', description:'Manage your account email and recover access to your conversations securely.'},
  } as const;
  switching = false;
  private lastRoute = '';
  private focusEpoch = 0;
  constructor() {
    // The active route is authoritative, including direct links and browser history.
    this.router.events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (!(event instanceof NavigationEnd)) return;
      const route = event.urlAfterRedirects.split(/[?#]/)[0];
      const next = route === '/register' ? 'register' : route === '/forgot-password' || route === '/action' || route === '/auth/action' ? 'recovery' : 'login';
      const previous = this.lastRoute;
      this.switching = !!previous && (next === 'register') !== this.registerMode
        && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        && document.documentElement.dataset['motion'] !== 'false';
      if (next !== this.mode || !previous) this.slide = next === 'register' ? 1 : next === 'recovery' ? 3 : 0;
      this.mode = next;
      this.lastRoute = route;
      const epoch=++this.focusEpoch;
      if (previous && previous !== route) requestAnimationFrame(() => {
        if(epoch!==this.focusEpoch || !this.host.nativeElement.isConnected)return;
        const title = this.host.nativeElement.querySelector<HTMLElement>('.auth-card h2');
        if (title) {
          title.tabIndex = -1;
          // Route announcements should focus the new title only if the user
          // has not already moved focus onto the newly rendered controls.
          // Otherwise a delayed frame can steal keyboard focus just before
          // Enter activates Back to sign in (or any other account control).
          const active=document.activeElement;
          if(active instanceof HTMLElement && active!==title &&
             active!==document.body && active!==document.documentElement &&
             active.isConnected && this.host.nativeElement.contains(active))return;
          title.focus({ preventScroll: true });
          if (window.matchMedia('(max-width: 900px)').matches) window.scrollTo(0, 0);
        }
      });
    });
  }
  finishSwitch(event: AnimationEvent) {
    if ((event.target as HTMLElement).classList.contains('auth-card') && event.animationName.startsWith('auth-card-enter-')) this.switching = false;
  }
  slide = 0;
  reacted = false;
  packed = false;
  sampleAccent = '#2563eb';
  slides = [
    { title: 'Messages', icon: 'MessagesSquare' },
    { title: 'LoopSpace', icon: 'Bookmark' },
    { title: 'LoopStudio', icon: 'Settings' },
    { title: 'Recovery', icon: 'ShieldCheck' }
  ] as const;
  colors = [{name:'blue',hex:'#2563eb'}, {name:'teal',hex:'#047857'}, {name:'violet',hex:'#6d28d9'}, {name:'rose',hex:'#be123c'}];
}
