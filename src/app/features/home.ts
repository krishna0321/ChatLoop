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
  template: `<main class="landing">
    <header>
      <a routerLink="/" class="brandlink"
        ><img src="assets/loop.svg" alt="" width="38" />ChatLoop</a
      >
      <nav>
        <a class="navdemo" routerLink="/demo">Product tour</a
        ><button
          aria-label="Switch theme"
          (click)="
            theme.setMode(theme.getMode() === 'light' ? 'dark' : 'light')
          "
        >
          <cl-icon [name]="theme.getMode() === 'light' ? 'Moon' : 'Sun'" />
        </button>
        @if (user | async) {
          <a class="cta" routerLink="/app/chats"
            >Open inbox <cl-icon name="ArrowRight"
          /></a>
        } @else {
          <a routerLink="/login">Sign in</a>
        }
      </nav>
    </header>
    <section class="hero">
      <div class="intro">
        <span class="live-mark"><i></i> Your conversations, connected</span>
        <h1>Plans start with <em>a hello.</em></h1>
        <p>
          Make room for meaningful conversations. Chat with friends, organize
          the group, and capture the things you want to keep.
        </p>
        <div class="buttons">
          <a class="cta" routerLink="/register"
            >Get started <cl-icon name="ArrowRight" /></a
          ><a routerLink="/demo">Try the demo <cl-icon name="Play" /></a>
        </div>
      </div>
      <div class="showcase" aria-label="Interactive fictional ChatLoop preview">
        <div class="showcase-header">
          <span><img src="assets/loop.svg" alt="" width="22" /> ChatLoop</span
          ><small>Interactive preview</small>
        </div>
        <div class="showcase-body">
          <div class="preview-list">
            <b>Messages</b>
            @for (t of threads; track t.name; let i = $index) {
              <button
                type="button"
                [class.chosen]="current === i"
                (click)="current = i"
              >
                <img [src]="t.avatar" alt="" /><span
                  ><strong>{{ t.name }}</strong
                  ><small>{{ t.summary }}</small></span
                >
              </button>
            }
          </div>
          <div class="preview-chat">
            <div class="preview-top">
              <img [src]="threads[current].avatar" alt="" />
              <div>
                <b>{{ threads[current].name }}</b
                ><small>{{ threads[current].type }}</small>
              </div>
              <cl-icon name="Info" />
            </div>
            <div class="preview-log">
              <small>Today</small>
              <div class="preview-bubble">{{ threads[current].message }}</div>
              <div class="preview-bubble mine">
                {{ threads[current].reply }}
              </div>
              <button
                class="reaction-chip"
                (click)="reacted[current] = !reacted[current]"
                [attr.aria-pressed]="!!reacted[current]"
              >
                ❤️ {{ reacted[current] ? 2 : 1 }}
              </button>
            </div>
            <a class="demo-composer" routerLink="/demo"
              ><cl-icon name="Paperclip" /> Open full demo <cl-icon name="Send"
            /></a>
          </div>
        </div>
      </div>
    </section>
    <section class="product-features">
      <h2>More than an inbox</h2>
      <div class="feature-grid">
        @for (f of features; track f.title) {
          <article>
            <span class="feature-icon"><cl-icon [name]="f.icon" /></span>
            <h3>{{ f.title }}</h3>
            <p>{{ f.text }}</p>
          </article>
        }
      </div>
    </section>
    <section class="closing">
      <div>
        <h2>Meet your new workspace.</h2>
        <p>
          Explore fictional messages, reactions and conversations without
          signing in.
        </p>
      </div>
      <a routerLink="/demo" class="cta"
        >Open demo <cl-icon name="ArrowRight"
      /></a>
    </section>
    <footer>
      <span
        ><img src="assets/loop.svg" width="24" alt="" /> ChatLoop · Built by
        Krishna Pathak</span
      ><a
        href="https://github.com/krishna0321/ChatLoop"
        target="_blank"
        rel="noopener noreferrer"
        >GitHub <cl-icon name="ArrowUpRight" /></a
      ><a routerLink="/login">Sign in</a>
    </footer>
  </main>`,
  styleUrl: './home.css',
})
export class Home {
  theme = inject(ThemeService);
  user = authState(inject(Auth));
  current = 0;
  reacted: Record<number, boolean> = {};
  threads = [
    {
      name: 'Weekend plans',
      avatar: 'assets/images/avatars/avatar-2.png',
      summary: 'Coffee on Saturday?',
      type: 'Group conversation',
      message: 'Coffee and a walk this weekend?',
      reply: 'Saturday morning sounds perfect!',
    },
    {
      name: 'Isha Rao',
      avatar: 'assets/images/avatars/avatar-4.png',
      summary: 'Thanks for the update!',
      type: 'Direct message',
      message: 'I just sent the design notes.',
      reply: 'Got them, thanks! I will review.',
    },
    {
      name: 'Studio updates',
      avatar: 'assets/images/avatars/avatar-1.png',
      summary: 'Weekly check-in',
      type: 'Channel preview',
      message: 'This week’s project check-in is Friday.',
      reply: 'Noted — see you there!',
    },
  ];
  features: { title: string; icon: Icon['name']; text: string }[] = [
    {
      title: 'LoopSpace',
      icon: 'Bookmark',
      text: 'Keep personal notes, links and checklists in a private workspace.',
    },
    {
      title: 'LoopStudio',
      icon: 'Settings',
      text: 'Make your inbox yours with theme, glass, density and wallpaper controls.',
    },
    {
      title: 'LoopFind',
      icon: 'Search',
      text: 'Find conversations and search the messages you have loaded.',
    },
    {
      title: 'LoopShield',
      icon: 'ShieldCheck',
      text: 'Manage sign-in methods, privacy preferences and personal-data export.',
    },
    {
      title: 'LoopFocus',
      icon: 'BellOff',
      text: 'Concentrate on priority conversations and quiet the visual noise.',
    },
    {
      title: 'Conversations',
      icon: 'MessagesSquare',
      text: 'Direct messages, groups and announcement channels, together.',
    },
  ];
}
