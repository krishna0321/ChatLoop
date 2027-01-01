import { Component, inject, ChangeDetectionStrategy, AfterViewInit, OnDestroy, ElementRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from './chats/icon';
import { ThemeService } from '../core/services/theme.service';
import { Auth, authState } from '@angular/fire/auth';
import { AsyncPipe } from '@angular/common';
import { features } from '../features-config';

@Component({
  selector: 'cl-home',
  imports: [RouterLink, Icon, AsyncPipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<main class="landing">
    <header class="site-header">
      <a routerLink="/" class="brandlink"
        ><img src="assets/loop.svg" alt="" />ChatLoop</a
      >
      <nav aria-label="Site navigation">
        <a class="navdemo" href="#features">Product tour</a>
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
          <span class="eyebrow pill"><span class="status-dot"></span> CHATLOOP</span>
          <h1><span>Plans start with</span><br /><em>a hello.</em></h1>

        </div>
        <div class="hero-action">
          <p>Real-time messages, personal notes and a thoughtful workspace for every conversation.</p>
          <div class="buttons">
            <a class="cta" [routerLink]="review ? '/login' : '/register'">{{ review ? 'Open QA review' : 'Get started' }} <cl-icon name="ArrowRight" /></a>
            <a class="quiet-button" routerLink="/demo"><cl-icon name="Play" /> Try the demo</a>
          </div>
          <p class="hero-note">Explore the fictional sample without an account.</p>
        </div>
      </div>
      <div id="features" class="showcase-stage" data-reveal>
        <div class="tour-top">
          <div class="tour-caption"><span class="eyebrow">INTERACTIVE PRODUCT TOUR</span><b>{{ tourSlides[tourIndex].title }}</b></div>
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
          <div role="group" aria-label="Preview device" title="Preview size is limited by your actual screen">
            @for (item of devices; track item) {
              <button [attr.aria-pressed]="device === item" [disabled]="narrowScreen && item !== 'Mobile'" (click)="selectDevice(item)">{{ item }}</button>
            }
          </div>
          @if (narrowScreen) { <small class="device-limit">Larger previews need a wider screen.</small> }
        </div>
        <div class="preview-frame" [class.tablet]="device === 'Tablet'" [class.phone]="device === 'Mobile'">
          <div class="showcase" aria-label="Interactive fictional ChatLoop preview">
            <div class="showcase-header"><span><img src="assets/loop.svg" alt="" width="23" /> ChatLoop</span><small>{{ tourSlides[tourIndex].title }} · Sample <i></i></small></div>
            @switch (tourIndex) {
              @case (0) {
          <div class="showcase-body" [class.sample-thread-open]="sampleThreadOpen">
            <div class="preview-rail" aria-hidden="true">
              <cl-icon name="MessagesSquare" /><cl-icon
                name="Bookmark"
              /><cl-icon name="Search" /><cl-icon name="Settings" />
            </div>
            <div class="preview-list">
              <div class="preview-inbox-title">
                <b>Messages</b><cl-icon name="SquarePen" />
              </div>
              <label class="sample-search">
                <cl-icon name="Search" /><input type="search" aria-label="Filter sample conversations" placeholder="Find a conversation" [value]="sampleFilter" (input)="sampleFilter = $any($event.target).value" />
              </label>
              @for (t of sampleThreads; track t.name) {
                <button
                  type="button"
                  [class.chosen]="current === threads.indexOf(t)"
                  [attr.aria-pressed]="current === threads.indexOf(t)"
                  (click)="openSampleThread(t)"
                >
                  <img [src]="t.avatar" alt="" /><span
                    ><strong>{{ t.name }}</strong
                    ><small>{{ t.summary }}</small></span
                  >
                </button>
              } @empty {
                <p class="sample-empty" role="status">No matching conversations.</p>
              }
              <small class="sample-label">Sample conversations</small>
            </div>
            <div class="preview-chat">
              <div class="preview-top">
                <button type="button" class="sample-back" aria-label="Back to sample conversations" (click)="backToSampleThreads()"><cl-icon name="ChevronLeft" /></button>
                <img [src]="threads[current].avatar" alt="" />
                <div>
                  <b>{{ threads[current].name }}</b
                  ><small>{{ threads[current].type }}</small>
                </div>
                <cl-icon name="Info" />
              </div>
              <div class="preview-log">
                <small>Today · 10:24</small>
                @for (thread of [threads[current]]; track thread.name) {
                  <div class="preview-exchange">
                <div class="preview-bubble">{{ thread.message }}</div>
                <div class="preview-bubble mine">
                  {{ thread.reply }}<small>10:25 <cl-icon name="CheckCheck" /></small>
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
                }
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
                    <article class="tour-note"><small>CHECKLIST</small><h4>Ready to go?</h4><label><input type="checkbox" [checked]="tourPacked" (change)="tourPacked = !tourPacked" /> Pack the camera</label><label><input type="checkbox" [checked]="tourTickets" (change)="tourTickets = !tourTickets" /> Check transport</label><small>{{ (tourPacked ? 1 : 0) + (tourTickets ? 1 : 0) }} of 2 complete</small></article>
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
                        @for (color of sampleColors; track color.hex) { <button [style.background]="color.hex" [attr.aria-label]="color.name" [attr.aria-pressed]="tourAccent === color.hex" (click)="tourAccent = color.hex"></button> }
                      </div>
                      <small>Changes here stay in this illustration.</small><a class="studio-tour-link" routerLink="/demo/studio">Open guest Studio <cl-icon name="ArrowRight" /></a>
                    </div>
                    <div class="tour-chat"><div><img [src]="threads[0].avatar" alt="" />Weekend plans</div><span class="tour-message">See you soon!</span><span class="tour-message reply">On my way. <cl-icon name="CheckCheck" /></span></div>
                  </div>
                </div>
              }
              @case (3) {
                <div class="tour-screen find-screen">
                  <div class="tour-heading"><div><small>WORKSPACE SEARCH</small><h3>Pick up the thread.</h3></div><cl-icon name="Search" /></div>
                  <div class="tour-search find-visual"><label><cl-icon name="Search" /><input aria-label="Search sample messages" placeholder="Try “coffee” or “Friday”" [value]="tourQuery" (input)="tourQuery = $any($event.target).value" /></label>
                    <small>SAMPLE RESULTS · {{ filteredTourThreads.length }}</small>
                    @for (item of filteredTourThreads; track item.name) {<button (click)="chooseTour(0); openSampleThread(item)"><img [src]="item.avatar" alt="" /><span><b>{{ item.name }}</b><small>{{ item.message }}</small></span><cl-icon name="ArrowRight" /></button>}
                    @empty {<p>No matching sample messages.</p>}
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
                  <div class="tour-pane focus-pane focus-visual"><div class="sample-control"><span>Focus mode</span><button role="switch" [attr.aria-checked]="tourFocus" (click)="tourFocus = !tourFocus" aria-label="Toggle showcase focus"><span></span></button></div>
                    @for (item of threads; track item.name; let i = $index) {@if (!tourFocus || i < 2) {<div class="tour-focus-row focus-row"><img [src]="item.avatar" alt="" /><span><b>{{ item.name }}</b><small>{{ i < 2 ? 'Pinned conversation' : 'Other conversation' }}</small></span>@if (i < 2) {<cl-icon name="Pin" />}</div>}}
                    <small>{{ tourFocus ? '1 other conversation hidden in this sample.' : 'All sample conversations shown.' }}</small>
                  </div>
                </div>
              }
            }
          </div>
        </div>
        <div class="tour-bottom"><p aria-live="polite">{{ tourSlides[tourIndex].description }}</p></div>
      </div>
    </section>
    <section class="privacy-panel" data-reveal>
      <div><span class="eyebrow"><cl-icon name="ShieldCheck" /> CLEAR BY DESIGN</span><h2>Know how your workspace works.</h2></div>
      <div><h3>Your account, your preferences.</h3><p>Signed-in users can manage their connected providers, read receipts, presence settings, blocked accounts and supported personal data exports.</p></div>
      <div><h3>Try without a commitment.</h3><p>Guest conversations are fictional and reset when you leave. Real media sharing requires sign-in; supported file types and current attachment limits appear in the workspace.</p></div>
    </section>
    <footer>
      <span class="footer-brand"
        ><img src="assets/loop.svg" width="28" alt="" />
        <span
          ><b>ChatLoop</b><small>Built by Krishna Pathak</small></span
        ></span
      >
      <div class="footer-links">
        <a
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
    this.deviceMedia.addEventListener('change', this.deviceWidthChanged);
    if (typeof IntersectionObserver === 'undefined') return;
    this.revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        this.revealObserver?.unobserve(entry.target);
      }
    }, { threshold: 0.1 });
    this.host.nativeElement.querySelectorAll('[data-reveal]').forEach((el: Element) => this.revealObserver?.observe(el));
  }
  ngOnDestroy() { this.revealObserver?.disconnect(); this.deviceMedia.removeEventListener('change', this.deviceWidthChanged); }
  devices = ['Desktop', 'Tablet', 'Mobile'];
  private deviceMedia = window.matchMedia('(max-width: 680px)');
  narrowScreen = this.deviceMedia.matches;
  private widerPreview = 'Desktop';
  device = this.narrowScreen ? 'Mobile' : this.widerPreview;
  private deviceWidthChanged = (event: MediaQueryListEvent) => {
    this.narrowScreen = event.matches;
    this.device = event.matches ? 'Mobile' : this.widerPreview;
  };
  sampleThreadOpen = false;
  private sampleIsPhone() { return this.device === 'Mobile' || window.matchMedia('(max-width: 680px)').matches; }
  selectDevice(device: string) {
    if (this.narrowScreen && device !== 'Mobile') return;
    if (!this.narrowScreen) this.widerPreview = device;
    this.device = device;
    if (device === 'Mobile') this.sampleThreadOpen = false;
  }
  openSampleThread(thread: typeof this.threads[number]) {
    const selected = this.threads.indexOf(thread);
    if (selected < 0) return;
    this.current = selected;
    this.sampleThreadOpen = true;
    if (this.sampleIsPhone()) requestAnimationFrame(() => {
      (this.host.nativeElement.querySelector('.sample-back') as HTMLButtonElement | null)?.focus({preventScroll:true});
    });
  }
  backToSampleThreads() {
    this.sampleThreadOpen = false;
    requestAnimationFrame(() => {
      const selected = this.host.nativeElement.querySelector('.preview-list button.chosen') || this.host.nativeElement.querySelector('.sample-search input');
      (selected as HTMLElement | null)?.focus({preventScroll:true});
    });
  }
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
  sampleFilter = '';
  get sampleThreads() {
    const query = this.sampleFilter.trim().toLowerCase();
    return this.threads.filter(t => (t.name + ' ' + t.summary).toLowerCase().includes(query));
  }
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
  readonly review=features.authenticatedReview;
  user = authState(inject(Auth));
  current = 0;
  reacted: Record<number, boolean> = {};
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
}
