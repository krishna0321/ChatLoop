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
    <header class="site-header">
      <a routerLink="/" class="brandlink"
        ><img src="assets/loop.svg" alt="" />ChatLoop<span class="edition"
          >4.0</span
        ></a
      >
      <nav aria-label="Site navigation">
        <a class="navdemo" href="#features">Experience</a>
        <a class="navdemo" routerLink="/demo">Product tour</a>
        <button
          class="theme-button"
          aria-label="Switch theme"
          (click)="
            theme.setMode(theme.getMode() === 'light' ? 'dark' : 'light')
          "
        >
          <cl-icon [name]="theme.getMode() === 'light' ? 'Moon' : 'Sun'" />
        </button>
        @if (user | async) {
          <a class="nav-sign" routerLink="/app/chats"
            >Open inbox <cl-icon name="ArrowRight"
          /></a>
        } @else {
          <a class="nav-sign" routerLink="/login"
            >Sign in <cl-icon name="ArrowRight"
          /></a>
        }
      </nav>
    </header>

    <section class="hero">
      <div class="hero-content">
        <span class="eyebrow"
          ><span class="status-dot"></span> ChatLoop 4.0 · Liquid Glass</span
        >
        <h1>Plans start with<br /><em>a hello.</em></h1>
        <p>
          Give your conversations a little more room. Connect with the people
          who matter, keep groups organized and hold on to the things worth
          keeping.
        </p>
        <div class="buttons">
          <a class="cta" routerLink="/register"
            >Get started <cl-icon name="ArrowRight"
          /></a>
          <a class="quiet-button" routerLink="/demo"
            ><cl-icon name="Play" /> Try the demo</a
          >
        </div>
        <div class="hero-benefits">
          <span><cl-icon name="MessagesSquare" /> Real-time chat</span>
          <span><cl-icon name="Lock" /> Personal space</span>
          <span><cl-icon name="Monitor" /> Made for your screens</span>
        </div>
      </div>
      <div class="showcase-stage">
        <div class="orbit one"></div>
        <div class="orbit two"></div>
        <div
          class="showcase"
          aria-label="Interactive fictional ChatLoop preview"
        >
          <div class="showcase-header">
            <span
              ><img src="assets/loop.svg" alt="" width="24" /> ChatLoop</span
            >
            <small>Interactive preview <i></i></small>
          </div>
          <div class="showcase-body">
            <div class="preview-rail" aria-hidden="true">
              <cl-icon name="MessagesSquare" /><cl-icon
                name="Bookmark"
              /><cl-icon name="Search" /><cl-icon name="Settings" />
            </div>
            <div class="preview-list">
              <div class="preview-inbox-title">
                <b>Messages</b><cl-icon name="SquarePen" />
              </div>
              <div class="sample-search">
                <cl-icon name="Search" /> Find a conversation
              </div>
              @for (t of threads; track t.name; let i = $index) {
                <button
                  type="button"
                  [class.chosen]="current === i"
                  [attr.aria-pressed]="current === i"
                  (click)="current = i"
                >
                  <img [src]="t.avatar" alt="" /><span
                    ><strong>{{ t.name }}</strong
                    ><small>{{ t.summary }}</small></span
                  >
                </button>
              }
              <small class="sample-label">Sample conversations</small>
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
                <small>Today · 10:24</small>
                <div class="preview-bubble">{{ threads[current].message }}</div>
                <div class="preview-bubble mine">
                  {{ threads[current].reply
                  }}<small>10:25 <cl-icon name="CheckCheck" /></small>
                </div>
                <button
                  class="reaction-chip"
                  (click)="reacted[current] = !reacted[current]"
                  [attr.aria-pressed]="!!reacted[current]"
                  aria-label="React to the sample message"
                >
                  ❤️ {{ reacted[current] ? 2 : 1 }}
                </button>
              </div>
              <a class="demo-composer" routerLink="/demo"
                ><cl-icon name="MessagesSquare" /><span>Open guest workspace</span
                ><cl-icon name="Send"
              /></a>
            </div>
          </div>
        </div>
        <div class="float-card" aria-hidden="true">
          <span class="float-icon"><cl-icon name="Bookmark" /></span>
          <div>
            <b>Keep what matters.</b
            ><small>Notes, links and saved messages</small>
          </div>
        </div>
      </div>
    </section>
    <section class="merit-strip" aria-label="Messaging essentials">
      <div>
        <cl-icon name="MessageCircle" /><span
          ><b>Direct messages</b><small>Everyday conversations</small></span
        >
      </div>
      <div>
        <cl-icon name="Users" /><span
          ><b>Groups & channels</b
          ><small>Have a place for each topic</small></span
        >
      </div>
      <div>
        <cl-icon name="CheckCheck" /><span
          ><b>Conversation tools</b
          ><small>Replies, reactions & saved items</small></span
        >
      </div>
    </section>

    <section id="features" class="product-features">
      <div class="section-head">
        <span class="eyebrow">Five signature experiences</span>
        <h2>More than an inbox.<br /><em>Make the loop yours.</em></h2>
        <p>
          Small, thoughtful tools for keeping in touch, staying organized and
          focusing on what matters.
        </p>
      </div>
      <div class="feature-grid">
        <article class="feature-card space-card">
          <div class="feature-copy">
            <span class="feature-icon"><cl-icon name="Bookmark" /></span>
            <h3>LoopSpace</h3>
            <h4>Make room for your ideas.</h4>
            <p>
              Keep personal notes, links, checklists and saved messages in your
              private workspace.
            </p>
          </div>
          <div
            class="mini-surface space-visual"
            aria-label="Illustrative LoopSpace preview"
          >
            <div class="mini-heading">
              <cl-icon name="FileText" /> Weekend plans
              <small>Sample note</small>
            </div>
            <div class="note-body">Good things to bring along</div>
            <label class="check-preview"
              ><input
                type="checkbox"
                [checked]="packed"
                (change)="packed = !packed"
              />
              <span [class.checked]="packed">Pack the camera</span></label
            >
            <div class="note-row">
              <cl-icon name="Bookmark" /> Trail map <small>Saved link</small>
            </div>
          </div>
        </article>
        <article class="feature-card studio-card">
          <div class="feature-copy">
            <span class="feature-icon"><cl-icon name="Settings" /></span>
            <h3>LoopStudio</h3>
            <h4>Built around your taste.</h4>
            <p>
              Choose the theme, accent, glass intensity, message density and
              wallpaper.
            </p>
          </div>
          <div
            class="mini-surface studio-visual"
            aria-label="Interactive appearance illustration"
            [style.--sample-accent]="studioAccent"
          >
            <div class="mini-heading">
              <cl-icon name="Monitor" /> Appearance <small>Sample</small>
            </div>
            <div class="appearance-sample">
              <span>Make it yours.</span
              ><span>Message received <cl-icon name="CheckCheck" /></span>
            </div>
            <div class="swatches" aria-label="Sample accent colors">
              @for (color of sampleColors; track color.hex) {
                <button
                  [style.background]="color.hex"
                  [attr.aria-label]="color.name"
                  [attr.aria-pressed]="studioAccent === color.hex"
                  (click)="studioAccent = color.hex"
                ></button>
              }
              <a routerLink="/demo/studio"
                >Open Studio <cl-icon name="ArrowRight"
              /></a>
            </div>
          </div>
        </article>
        <article class="feature-card find-card">
          <div class="feature-copy">
            <span class="feature-icon"><cl-icon name="Search" /></span>
            <h3>LoopFind</h3>
            <h4>Find the thread again.</h4>
            <p>
              Jump to conversations, people and messages you’ve loaded, all from
              a search palette.
            </p>
          </div>
          <div class="mini-surface find-visual">
            <label class="feature-search"
              ><cl-icon name="Search" /><input
                aria-label="Search sample messages"
                placeholder="Try “coffee”"
                [value]="sampleQuery"
                (input)="sampleQuery = $any($event.target).value" /></label
            ><small class="mini-caption">Sample search results</small>
            @for (t of filteredThreads; track t.name) {
              <button
                [attr.aria-pressed]="current === threads.indexOf(t)"
                (click)="current = threads.indexOf(t)"
              >
                <img [src]="t.avatar" alt="" /><span
                  ><b>{{ t.name }}</b
                  ><small>{{ t.message }}</small></span
                ><cl-icon name="ArrowUpRight" />
              </button>
            } @empty {
              <p>No matching sample messages.</p>
            }
          </div>
        </article>
        <article class="feature-card shield-card">
          <div class="feature-copy">
            <span class="feature-icon"><cl-icon name="ShieldCheck" /></span>
            <h3>LoopShield</h3>
            <h4>Own your settings.</h4>
            <p>
              Manage connected sign-in methods, privacy preferences and personal
              data exports from one place.
            </p>
          </div>
          <div
            class="mini-surface shield-visual"
            aria-label="Illustrative privacy options"
          >
            <div class="mini-heading">
              <cl-icon name="ShieldCheck" /> Account & privacy
              <small>Illustration</small>
            </div>
            <div>
              <span><cl-icon name="CheckCheck" /> Connected sign-ins</span
              ><span class="shield-chip">Manage</span>
            </div>
            <div>
              <span><cl-icon name="Lock" /> Read receipts</span
              ><span class="sample-switch" aria-hidden="true"></span>
            </div>
            <div>
              <span><cl-icon name="Download" /> Personal data</span
              ><cl-icon name="ArrowUpRight" />
            </div>
          </div>
        </article>
        <article class="feature-card focus-card">
          <div class="feature-copy">
            <span class="feature-icon"><cl-icon name="BellOff" /></span>
            <h3>LoopFocus</h3>
            <h4>Less noise. More connection.</h4>
            <p>
              Keep pinned conversations in view and tuck away the rest when you
              need to concentrate.
            </p>
          </div>
          <div class="mini-surface focus-visual">
            <div class="mini-heading">
              <cl-icon name="BellOff" /> Focus mode
              <button
                [attr.aria-pressed]="sampleFocus"
                (click)="sampleFocus = !sampleFocus"
              >
                {{ sampleFocus ? 'On' : 'Off' }}
              </button>
            </div>
            <div class="focus-row">
              <img [src]="threads[0].avatar" alt="" />
              <div><b>Weekend plans</b><small>Pinned conversation</small></div>
              <cl-icon name="Pin" />
            </div>
            <div class="focus-row">
              <img [src]="threads[1].avatar" alt="" />
              <div><b>Isha Rao</b><small>Pinned conversation</small></div>
              <cl-icon name="Pin" />
            </div>
            @if (!sampleFocus) {
              <div class="focus-row">
                <img [src]="threads[2].avatar" alt="" />
                <div>
                  <b>Studio updates</b><small>Other conversation</small>
                </div>
              </div>
            } @else {
              <div class="mini-caption focus-muted">
                1 other conversation hidden in this sample.
              </div>
            }
          </div>
        </article>
      </div>
    </section>
    <section class="closing">
      <div class="closing-content">
        <span class="eyebrow">A workspace for your conversations</span>
        <h2>Meet your new loop.</h2>
        <p>
          Explore real interface tools with fictional conversations before you
          sign in. Your guest demo changes reset when you leave.
        </p>
        <div class="buttons">
          <a routerLink="/demo" class="cta"
            >Open demo <cl-icon name="ArrowRight" /></a
          ><a routerLink="/register" class="quiet-button">Create an account</a>
        </div>
      </div>
      <div class="closing-mark" aria-hidden="true">
        <img src="assets/loop.svg" alt="" />
      </div>
    </section>
    <footer>
      <span class="footer-brand"
        ><img src="assets/loop.svg" width="28" alt="" />
        <span
          ><b>ChatLoop</b><small>Built by Krishna Pathak · v4.0</small></span
        ></span
      >
      <div class="footer-links">
        <a routerLink="/demo">Product tour</a
        ><a
          href="https://github.com/krishna0321/ChatLoop"
          target="_blank"
          rel="noopener noreferrer"
          >GitHub <cl-icon name="ArrowUpRight" /></a
        ><a routerLink="/login">Sign in</a>
      </div>
    </footer>
  </main>`,
  styleUrl: './home.css',
})
export class Home {
  theme = inject(ThemeService);
  user = authState(inject(Auth));
  current = 0;
  reacted: Record<number, boolean> = {};
  packed = false;
  sampleFocus = true;
  sampleQuery = '';
  studioAccent = '#2563eb';
  sampleColors = [
    { name: 'Sample blue', hex: '#2563eb' },
    { name: 'Sample teal', hex: '#047857' },
    { name: 'Sample violet', hex: '#6d28d9' },
    { name: 'Sample rose', hex: '#be123c' },
    { name: 'Sample amber', hex: '#946200' },
  ];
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
  get filteredThreads() {
    const query = this.sampleQuery.trim().toLowerCase();
    return this.threads.filter((t) =>
      (t.name + ' ' + t.message + ' ' + t.summary)
        .toLowerCase()
        .includes(query),
    );
  }
}
