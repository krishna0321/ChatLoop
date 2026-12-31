import { Component, inject, ChangeDetectionStrategy, AfterViewInit, OnDestroy, ElementRef } from '@angular/core';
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
      <div class="hero-intro">
        <div class="hero-prism" aria-hidden="true"><i></i><i></i></div>
        <div class="hero-content">
          <span class="eyebrow pill"><span class="status-dot"></span> ChatLoop 4.0 · A new rhythm</span>
          <h1><span>Plans start with</span><br /><em>a hello.</em></h1>
          <p class="hero-subline">Make room for every conversation.</p>
        </div>
        <div class="hero-action">
          <p>Bring your people, plans and little details together in one thoughtful messaging space. Designed to feel at home on every screen.</p>
          <div class="buttons">
            <a class="cta" routerLink="/register">Get started <cl-icon name="ArrowRight" /></a>
            <a class="quiet-button" routerLink="/demo"><cl-icon name="Play" /> Try the demo</a>
          </div>
          <div class="hero-benefits">
            <span><cl-icon name="MessagesSquare" /> Real-time chat</span>
            <span><cl-icon name="Lock" /> Personal space</span>
          </div>
        </div>
      </div>
      <div class="showcase-stage" data-reveal>
        <div class="tour-top">
          <div class="tour-caption"><span class="eyebrow">PRODUCT TOUR</span><b>{{ tourSlides[tourIndex].title }}</b></div>
          <div class="tour-arrows">
            <span class="tour-count">{{ tourIndex + 1 }} / {{ tourSlides.length }}</span>
            <button type="button" (click)="stepTour(-1)" aria-label="Previous showcase"><cl-icon name="ChevronLeft" /></button>
            <button type="button" (click)="stepTour(1)" aria-label="Next showcase"><cl-icon name="ArrowRight" /></button>
          </div>
        </div>
        <div class="tour-progress" aria-hidden="true">@for (item of tourSlides; track item.title; let i = $index) { <i [class.filled]="i <= tourIndex"></i> }</div>
        <div class="tour-tabs" role="group" aria-label="Product showcase" (keydown)="tourKeys($event)">
          @for (item of tourSlides; track item.title; let i = $index) {
            <button type="button" [attr.aria-pressed]="tourIndex === i" (click)="chooseTour(i)">
              <cl-icon [name]="item.icon" /><span>{{ item.title }}</span>
            </button>
          }
        </div>
        <div class="device-controls">
          <span><span class="status-dot"></span> Interactive sample · fictional data</span>
          <div role="group" aria-label="Preview device">
            @for (item of devices; track item) {
              <button [attr.aria-pressed]="device === item" (click)="device = item">{{ item }}</button>
            }
          </div>
        </div>
        <div class="preview-frame" [class.tablet]="device === 'Tablet'" [class.phone]="device === 'Mobile'">
          <div class="showcase" aria-label="Interactive fictional ChatLoop preview">
            <div class="showcase-header"><span><img src="assets/loop.svg" alt="" width="23" /> ChatLoop</span><small>{{ tourSlides[tourIndex].title }} · Sample <i></i></small></div>
            @switch (tourIndex) {
              @case (0) {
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

              }
              @case (1) {
                <div class="tour-screen space-screen">
                  <div class="tour-heading"><div><small>PERSONAL WORKSPACE</small><h3>All the little things.</h3></div><cl-icon name="Bookmark" /></div>
                  <div class="tour-collection">
                    <article class="tour-note"><small>NOTE · PERSONAL</small><h4>Weekend ideas</h4><p>Pack a camera, find a coffee spot and make time for a walk.</p><span><cl-icon name="FileText" /> Note</span></article>
                    <article class="tour-note"><small>CHECKLIST</small><h4>Ready to go?</h4><label><input type="checkbox" [checked]="tourPacked" (change)="tourPacked = !tourPacked" /> Pack a camera</label><label><input type="checkbox" [checked]="tourTickets" (change)="tourTickets = !tourTickets" /> Check transport</label><small>{{ (tourPacked ? 1 : 0) + (tourTickets ? 1 : 0) }} of 2 complete</small></article>
                    <article class="tour-note saved"><small>SAVED ITEM</small><h4>Design notes</h4><p>Keep shared ideas close at hand.</p><span><cl-icon name="Bookmark" /> Saved reference</span></article>
                  </div>
                </div>
              }
              @case (2) {
                <div class="tour-screen studio-screen" [style.--tour-accent]="tourAccent" [class.sample-dark]="tourDark">
                  <div class="tour-heading"><div><small>APPEARANCE</small><h3>Make it yours.</h3></div><cl-icon name="Settings" /></div>
                  <div class="studio-grid">
                    <div class="tour-pane">
                      <b>Theme preview</b>
                      <div class="tour-theme">
                        <button [attr.aria-pressed]="!tourDark" (click)="tourDark = false"><cl-icon name="Sun" />Light</button>
                        <button [attr.aria-pressed]="tourDark" (click)="tourDark = true"><cl-icon name="Moon" />Dark</button>
                      </div>
                      <b>Sample accent</b><div class="tour-swatches">
                        @for (color of sampleColors; track color.hex) { <button [style.background]="color.hex" [attr.aria-label]="'Tour ' + color.name" [attr.aria-pressed]="tourAccent === color.hex" (click)="tourAccent = color.hex"></button> }
                      </div>
                      <small>Changes here stay in this illustration.</small>
                    </div>
                    <div class="tour-chat"><div><img [src]="threads[0].avatar" alt="" />Weekend plans</div><span class="tour-message">See you soon!</span><span class="tour-message reply">On my way. <cl-icon name="CheckCheck" /></span></div>
                  </div>
                </div>
              }
              @case (3) {
                <div class="tour-screen find-screen">
                  <div class="tour-heading"><div><small>WORKSPACE SEARCH</small><h3>Pick up the thread.</h3></div><cl-icon name="Search" /></div>
                  <div class="tour-search"><label><cl-icon name="Search" /><input aria-label="Search showcase conversations" placeholder="Try Friday" [value]="tourQuery" (input)="tourQuery = $any($event.target).value" /></label>
                    <small>SAMPLE RESULTS · {{ filteredTourThreads.length }}</small>
                    @for (item of filteredTourThreads; track item.name) {<button (click)="current = threads.indexOf(item); chooseTour(0)"><img [src]="item.avatar" alt="" /><span><b>{{ item.name }}</b><small>{{ item.message }}</small></span><cl-icon name="ArrowRight" /></button>}
                    @empty {<p>No matching sample results.</p>}
                  </div>
                </div>
              }
              @case (4) {
                <div class="tour-screen shield-screen">
                  <div class="tour-heading"><div><small>PRIVACY &amp; ACCOUNT</small><h3>Keep control close.</h3></div><cl-icon name="ShieldCheck" /></div>
                  <div class="tour-pane shield-pane"><div><span><cl-icon name="Lock" /> Read receipts</span><button role="switch" [attr.aria-checked]="tourReceipt" (click)="tourReceipt = !tourReceipt" aria-label="Toggle sample read receipts"><span></span></button></div><div><span><cl-icon name="UserRound" /> Connected sign-ins</span><b>Manage account</b></div><div><span><cl-icon name="Download" /> Data export</span><b>Supported profile data</b></div><p>Illustrative controls only. Real privacy preferences and export are available after sign-in.</p></div>
                </div>
              }
              @case (5) {
                <div class="tour-screen focus-screen"><div class="tour-heading"><div><small>PINNED CONVERSATIONS</small><h3>A little breathing room.</h3></div><cl-icon name="BellOff" /></div>
                  <div class="tour-pane focus-pane"><div class="sample-control"><span>Focus mode</span><button role="switch" [attr.aria-checked]="tourFocus" (click)="tourFocus = !tourFocus" aria-label="Toggle showcase focus"><span></span></button></div>
                    @for (item of threads; track item.name; let i = $index) {@if (!tourFocus || i < 2) {<div class="tour-focus-row"><img [src]="item.avatar" alt="" /><span><b>{{ item.name }}</b><small>{{ i < 2 ? 'Pinned conversation' : 'Other conversation' }}</small></span>@if (i < 2) {<cl-icon name="Pin" />}</div>}}
                    <small>{{ tourFocus ? '1 other conversation hidden in this sample.' : 'All sample conversations shown.' }}</small>
                  </div>
                </div>
              }
            }
          </div>
        </div>
        <div class="tour-bottom"><p aria-live="polite">{{ tourSlides[tourIndex].description }}</p><a routerLink="/demo">Explore real demo <cl-icon name="ArrowUpRight" /></a></div>
      </div>
    </section>
    <section class="merit-strip" data-reveal aria-label="Messaging essentials">
      <div><cl-icon name="MessageCircle" /><span><b>Direct messages</b><small>The everyday check-in</small></span></div>
      <div><cl-icon name="Users" /><span><b>Groups &amp; channels</b><small>A place for each topic</small></span></div>
      <div><cl-icon name="CheckCheck" /><span><b>Conversation tools</b><small>Replies, reactions &amp; saved items</small></span></div>
    </section>

    <section id="features" class="product-features" data-reveal>
      <div class="section-head">
        <span class="eyebrow">Five signature experiences</span>
        <h2>More than an inbox.<br /><em>More yours.</em></h2>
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
    <section class="experience-section" data-reveal>
      <div class="experience-copy">
        <span class="eyebrow">ONE WORKSPACE · EVERY SCREEN</span>
        <h2>Stay connected wherever life takes you.</h2>
        <p>Open a conversation on desktop, browse your inbox on a tablet, or send a quick reply from your phone. The same tools, adapted for the space you have.</p>
        <a routerLink="/demo" class="quiet-button">Try the guest workspace <cl-icon name="ArrowRight" /></a>
      </div>
      <div class="devices-visual" aria-label="Illustration of desktop, tablet and mobile layouts">
        <div class="device-desktop"><span>ChatLoop · Desktop</span><div><aside><i></i><i></i><i></i></aside><section><b>Weekend plans</b><p>Coffee on Saturday?</p><p class="device-reply">Sounds perfect!</p></section></div></div>
        <div class="device-tablet"><span>Inbox · Tablet</span><div><i></i><i></i><i></i><i></i></div></div>
        <div class="device-phone"><span>Messages</span><p>On my way.</p><p class="device-reply">See you soon!</p><small>Write a message…</small></div>
      </div>
    </section>
    <section class="privacy-panel" data-reveal>
      <div><span class="eyebrow"><cl-icon name="ShieldCheck" /> CLEAR BY DESIGN</span><h2>Know how your workspace works.</h2></div>
      <div><h3>Your account, your preferences.</h3><p>Signed-in users can manage their connected providers, read receipts, presence settings, blocked accounts and supported personal data exports.</p></div>
      <div><h3>Try without a commitment.</h3><p>Guest conversations are fictional and reset when you leave. Real media sharing requires sign-in; supported file types and current attachment limits appear in the workspace.</p></div>
    </section>
    <section class="closing" data-reveal>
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
        ><a href="https://krishna-pathak-portfolio.netlify.app/" target="_blank" rel="noopener noreferrer">Developer portfolio <cl-icon name="ArrowUpRight" /></a><a routerLink="/login">Sign in</a>
      </div>
    </footer>
  </main>`,
  styleUrl: './home.css',
})
export class Home implements AfterViewInit, OnDestroy {
  private host = inject(ElementRef<HTMLElement>);
  private revealObserver?: IntersectionObserver;
  ngAfterViewInit() {
    if (typeof IntersectionObserver === 'undefined') return;
    this.revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        this.revealObserver?.unobserve(entry.target);
      }
    }, { threshold: 0.1 });
    this.host.nativeElement.querySelectorAll('[data-reveal]').forEach((el: Element) => this.revealObserver?.observe(el));
  }
  ngOnDestroy() { this.revealObserver?.disconnect(); }
  devices = ['Desktop', 'Tablet', 'Mobile'];
  device = 'Desktop';
  tourIndex = 0;
  tourSlides = [
    { title: 'Messages', icon: 'MessagesSquare', description: 'Keep conversations flowing. Switch between the fictional threads and try a reaction.' },
    { title: 'LoopSpace', icon: 'Bookmark', description: 'Collect personal notes, checklists, links and saved references.' },
    { title: 'LoopStudio', icon: 'Settings', description: 'Preview a theme and accent. The real Studio applies appearance to your workspace.' },
    { title: 'LoopFind', icon: 'Search', description: 'Find conversations and loaded messages through an organized search palette.' },
    { title: 'LoopShield', icon: 'ShieldCheck', description: 'Manage supported privacy preferences and account controls after signing in.' },
    { title: 'LoopFocus', icon: 'BellOff', description: 'Keep pinned conversations in view when you want fewer distractions.' }
  ] as const;
  tourPacked = false;
  tourTickets = false;
  tourAccent = '#2563eb';
  tourDark = false;
  tourQuery = '';
  tourReceipt = true;
  tourFocus = true;
  chooseTour(index: number) { this.tourIndex = (index + this.tourSlides.length) % this.tourSlides.length; }
  stepTour(delta: number) { this.chooseTour(this.tourIndex + delta); }
  tourKeys(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    this.stepTour(event.key === 'ArrowRight' ? 1 : -1);
    const buttons = (event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('button');
    buttons[this.tourIndex]?.focus();
  }
  get filteredTourThreads() {
    const query = this.tourQuery.trim().toLowerCase();
    return this.threads.filter(t => (t.name + ' ' + t.message + ' ' + t.summary).toLowerCase().includes(query));
  }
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
