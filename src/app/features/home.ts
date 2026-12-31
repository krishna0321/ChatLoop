import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './chats/icon';
import { ThemeService } from '../core/services/theme.service';
import { Auth, authState } from '@angular/fire/auth';
import { AsyncPipe } from '@angular/common';
@Component({
  selector: 'cl-home',
  imports: [RouterLink, Icon, AsyncPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <main>
    <header>
      <a routerLink="/" class="brandlink"><img src="assets/loop.svg" alt="" width="40" />ChatLoop</a>
      <nav>
        <button
          aria-label="Switch theme"
          (click)="theme.setMode(theme.getMode() === 'light' ? 'dark' : 'light')"
        >
          <cl-icon [name]="theme.getMode() === 'light' ? 'Moon' : 'Sun'" />
        </button>
        @if (user | async) {
          <a class="cta" routerLink="/app/chats">Open inbox <cl-icon name="ArrowRight" /></a>
        } @else {
          <a routerLink="/login">Sign in</a>
        }
      </nav>
    </header>
    <section>
      <div class="intro">
        <div class="kicker"><span></span> CHATLOOP &nbsp; / &nbsp; 03</div>
        <h1>Plans start<br />with a <em>hello.</em></h1>
        <p>Catch up with friends, plan your next trip and keep the details in one place.</p>
        <div class="buttons">
          <a class="cta" routerLink="/register">Get started <cl-icon name="ArrowRight" /></a
          ><a routerLink="/demo">Try the demo <cl-icon name="Play" /></a>
        </div>
      </div>
      <figure aria-label="Illustrated conversation about a lake trip">
        <div class="mini">
          <img src="assets/images/avatars/avatar-2.png" alt="" />
          <div><b>Maya</b><br />Sunrise at the lake tomorrow? <small>18:24</small></div>
        </div>
        <div class="mine">I’ll bring the camera! <cl-icon name="CheckCheck" /></div>
        <div class="heart">❤️</div>
      </figure>
    </section>
    <footer>
      <div>
        <cl-icon name="MessagesSquare" /><b>Direct messages</b>
        <p>Reply to a thought or send a voice note.</p>
      </div>
      <div>
        <cl-icon name="Users" /><b>Group chats</b>
        <p>Pin the plan so everyone can find it.</p>
      </div>
      <div>
        <cl-icon name="Megaphone" /><b>Channels</b>
        <p>Keep announcements separate from replies.</p>
      </div>
    </footer>
  </main>`,
  styleUrl: './home.css',
})
export class Home {
  theme = inject(ThemeService);
  user = authState(inject(Auth));
}
