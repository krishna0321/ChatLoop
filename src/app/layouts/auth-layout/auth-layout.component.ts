import { Icon } from '../../features/chats/icon';
import { ThemeService } from '../../core/services/theme.service';
import { inject, ChangeDetectionStrategy } from '@angular/core';
import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <main class="entry">
    <section class="poster">
      <a routerLink="/" class="brandlink"><img alt="" src="assets/loop.svg" width="42" />ChatLoop</a>
      <h1>Good company.<br />Anywhere.</h1>
      <div class="example"><span>M</span>Meet at the lake at five?</div>
      <div class="answer">I’ll bring the camera!</div>
    </section>
    <section class="formwrap">
      <button
        class="appearance"
        aria-label="Switch theme"
        (click)="theme.setMode(theme.getMode() === 'light' ? 'dark' : 'light')"
      >
        <cl-icon [name]="theme.getMode() === 'light' ? 'Moon' : 'Sun'" />
      </button>
      <div>
        <a routerLink="/" class="brandlink small"
          ><img alt="" src="assets/loop.svg" width="36" />ChatLoop</a
        ><router-outlet />
      </div>
    </section>
  </main>`,
})
export class AuthLayoutComponent {
  theme = inject(ThemeService);
}
