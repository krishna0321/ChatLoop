import { Icon } from '../../features/chats/icon';
import { ThemeService } from '../../core/services/theme.service';
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <main class="entry liquid-entry">
    <section class="poster">
      <a routerLink="/" class="brandlink"
        ><img alt="" src="assets/loop.svg" width="40" />ChatLoop</a
      >
      <div class="poster-copy">
        <h1>Stay in the loop.</h1>
        <p>Messages, groups and the details worth keeping. All in one space.</p>
      </div>
      <div class="auth-preview glass-panel">
        <div class="auth-preview-head">
          <span class="preview-avatar"
            ><img src="assets/images/avatars/avatar-2.png" alt=""
          /></span>
          <div><b>Weekend plans</b><small>Group conversation</small></div>
          <cl-icon name="Ellipsis" />
        </div>
        <div class="auth-preview-body">
          <small>Today</small>
          <div class="preview-message">
            <b>Maya</b><span>Anyone free for coffee this weekend?</span>
          </div>
          <div class="preview-message outgoing">
            Count me in! Saturday at 10? <cl-icon name="CheckCheck" />
          </div>
          <button
            type="button"
            class="preview-reaction"
            [attr.aria-pressed]="reacted"
            (click)="reacted = !reacted"
          >
            ☕ {{ reacted ? 3 : 2 }}
          </button>
          <div class="preview-message">
            <b>Dev</b><span>Sounds like a plan.</span>
          </div>
        </div>
        <div class="auth-preview-foot">
          <cl-icon name="Paperclip" /><span>Write a message…</span
          ><cl-icon name="Send" />
        </div>
      </div>
      <a class="preview-link" routerLink="/demo"
        >Explore the guest inbox <cl-icon name="ArrowUpRight"
      /></a>
    </section>
    <section class="formwrap">
      <button
        class="appearance"
        aria-label="Switch theme"
        (click)="theme.setMode(theme.getMode() === 'light' ? 'dark' : 'light')"
      >
        <cl-icon [name]="theme.getMode() === 'light' ? 'Moon' : 'Sun'" />
      </button>
      <div class="auth-card">
        <a routerLink="/" class="brandlink small"
          ><img alt="" src="assets/loop.svg" width="36" />ChatLoop</a
        ><router-outlet />
      </div>
    </section>
  </main>`,
})
export class AuthLayoutComponent {
  theme = inject(ThemeService);
  reacted = false;
}
