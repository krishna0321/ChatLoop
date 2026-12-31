import { Icon } from '../../features/chats/icon';
import { ThemeService } from '../../core/services/theme.service';
import { Component, inject, ChangeDetectionStrategy, ViewEncapsulation } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './auth-layout.component.css',
  template: `
    <main class="auth-shell">
      <header class="auth-header">
        <a routerLink="/" class="auth-brand"><img src="assets/loop.svg" width="37" alt="" />ChatLoop <small>4.0</small></a>
        <div class="auth-header-actions">
          <a routerLink="/" class="auth-home"><cl-icon name="ChevronLeft" /> Home</a>
          <button type="button" class="auth-theme" aria-label="Switch theme"
            (click)="theme.setMode(theme.getMode() === 'light' ? 'dark' : 'light')">
            <cl-icon [name]="theme.getMode() === 'light' ? 'Moon' : 'Sun'" />
          </button>
        </div>
      </header>
      <div class="auth-stage">
        <section class="auth-art" aria-label="ChatLoop product introduction">
          <div class="auth-art-copy">
            <span class="auth-kicker"><span></span> MAKE ROOM FOR YOUR PEOPLE</span>
            <h1>Good company.<br /><em>In your loop.</em></h1>
            <p>Conversations, little plans and the things worth keeping. One thoughtful workspace.</p>
          </div>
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
            }
          </div>
          <div class="auth-tour-nav">
            <div role="group" aria-label="Authentication visual showcase">
              @for (item of slides; track item.title; let i = $index) {
                <button type="button" [attr.aria-pressed]="slide === i" (click)="slide = i" [attr.aria-label]="'Show ' + item.title"><cl-icon [name]="item.icon" /> <span>{{ item.title }}</span></button>
              }
            </div>
            <small>{{ slide + 1 }} / {{ slides.length }}</small>
          </div>
          <p class="auth-art-footer"><cl-icon name="Info" /> Interactive illustration · not a real account.</p>
        </section>
        <section class="auth-form-zone" aria-label="Account access">
          <div class="auth-card">
            <div class="auth-panel-kicker"><span class="auth-kicker-icon"><cl-icon name="UserRound" /></span><span>YOUR WORKSPACE<br /><b>Account access</b></span></div>
            <router-outlet />
          </div>
          <div class="auth-form-footer"><cl-icon name="ShieldCheck" /> Use your own account details. Guest mode is available without signing in.</div>
        </section>
      </div>
    </main>
  `,
})
export class AuthLayoutComponent {
  theme = inject(ThemeService);
  slide = 0;
  reacted = false;
  packed = false;
  sampleAccent = '#2563eb';
  slides = [
    { title: 'Messages', icon: 'MessagesSquare' },
    { title: 'LoopSpace', icon: 'Bookmark' },
    { title: 'LoopStudio', icon: 'Settings' }
  ] as const;
  colors = [{name:'blue',hex:'#2563eb'}, {name:'teal',hex:'#047857'}, {name:'violet',hex:'#6d28d9'}, {name:'rose',hex:'#be123c'}];
}
