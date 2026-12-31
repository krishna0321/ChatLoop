import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ThemeService, ThemeMode } from '../../core/services/theme.service';
import { Icon } from '../chats/icon';
@Component({
  selector: 'cl-studio',
  imports: [RouterLink, FormsModule, Icon],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './studio.css',
  template: ` <main class="studio-shell">
    <header>
      <a [routerLink]="demo ? '/demo' : '/app/chats'"
        ><cl-icon name="ChevronLeft" /> {{ demo ? 'Demo inbox' : 'Inbox' }}</a
      ><a routerLink="/" class="brand"
        ><img src="assets/loop.svg" alt="" width="30" />ChatLoop</a
      >
    </header>
    <div class="studio-title">
      <div>
        <h1>LoopStudio</h1>
        <p>
          Make the interface feel like yours. Appearance preferences stay on
          this device.
        </p>
      </div>
      <button (click)="theme.reset()">Reset appearance</button>
    </div>
    <div class="studio-grid">
      <section class="studio-controls glass-panel">
        <h2>Appearance</h2>
        <h3 id="theme-label" class="control-heading">Theme</h3>
        <div class="choices" role="group" aria-labelledby="theme-label">
          @for (mode of modes; track mode) {
            <button
              [attr.aria-pressed]="theme.getPreference() === mode"
              (click)="theme.setMode(mode)"
            >
              {{ mode }}
            </button>
          }
        </div>
        <h3 id="accent-label" class="control-heading">Accent color <small>{{accentName}}</small></h3>
        <div class="colors" role="group" aria-labelledby="accent-label">
          @for (color of colors; track color.value) {
            <button
              [style.background]="color.value"
              [title]="color.name"
              [attr.aria-label]="color.name"
              [attr.aria-pressed]="theme.getColor() === color.value"
              (click)="theme.setCustomColor(color.value)"
            ></button>
          }
        </div>
        <label for="glass">Glass intensity</label
        ><select
          id="glass"
          [ngModel]="theme.appearance.glass"
          (ngModelChange)="theme.update('glass', $event)"
        >
          <option value="low">Low</option>
          <option value="balanced">Balanced</option>
          <option value="high">High</option>
        </select>
        <label for="density">Layout density</label
        ><select
          id="density"
          [ngModel]="theme.appearance.density"
          (ngModelChange)="theme.update('density', $event)"
        >
          <option value="comfortable">Comfortable</option>
          <option value="compact">Compact</option>
        </select>
        <label for="wallpaper">Message wallpaper</label
        ><select
          id="wallpaper"
          [ngModel]="theme.appearance.wallpaper"
          (ngModelChange)="theme.update('wallpaper', $event)"
        >
          <option value="mist">Soft mist</option>
          <option value="grid">Grid</option>
          <option value="plain">Plain</option>
        </select>
        <label for="bubbles">Bubble shape</label
        ><select
          id="bubbles"
          [ngModel]="theme.appearance.bubbles"
          (ngModelChange)="theme.update('bubbles', $event)"
        >
          <option value="rounded">Rounded</option>
          <option value="compact">Compact</option>
        </select>
        <label for="inbox"
          >Desktop inbox width · {{ theme.appearance.inboxWidth }} px</label
        ><input
          id="inbox"
          type="range"
          min="260"
          max="440"
          step="2"
          [ngModel]="theme.appearance.inboxWidth"
          (ngModelChange)="theme.update('inboxWidth', +$event)"
        />
<div class="range-labels"><small>260 px</small><small>440 px</small></div>
        <h2>Accessibility & composer</h2>
        <label class="switch"
          ><input
            type="checkbox"
            [ngModel]="theme.appearance.solid"
            (ngModelChange)="theme.update('solid', $event)"
          />Reduce transparency</label
        >
        <label class="switch"
          ><input
            type="checkbox"
            [ngModel]="!theme.appearance.motion"
            (ngModelChange)="theme.update('motion', !$event)"
          />Reduce motion</label
        >
        <label class="switch"
          ><input
            type="checkbox"
            [ngModel]="theme.appearance.enterSend"
            (ngModelChange)="theme.update('enterSend', $event)"
          />Enter sends a message</label
        >
      </section>
      <section class="studio-preview glass-panel">
        <h2>Live preview</h2>
        <div class="preview-window" [style.--preview-inbox-width]="(theme.appearance.inboxWidth / 440 * 38) + '%'">
          <div class="preview-layout">
            <div class="preview-list" aria-hidden="true"><div class="preview-list-header">Chats</div><div class="preview-list-row selected"><span></span><b>Maya</b></div><div class="preview-list-row"><span></span><b>Isha</b></div><div class="preview-list-row"><span></span><b>Studio</b></div></div>
            <div class="preview-conversation">
          <div class="preview-window-top">
            <img src="assets/images/avatars/avatar-2.png" alt="" width="44" />
            <div><b>Maya Chen</b><small>Direct message</small></div>
            <cl-icon name="Info" />
          </div>
          <div class="preview-dialog">
            <small>Today</small>
            <div class="bubble">Want to try the new cafe?</div>
            <div class="bubble mine">Absolutely! Let's go.</div>
            <div class="bubble">See you there ☕</div>
          </div>
          <div class="preview-compose">
            <cl-icon name="Paperclip" /><span>Write a message…</span
            ><cl-icon name="Send" />
          </div>
            </div>
          </div>
        </div>
        <p>
          Changes apply instantly to the actual inbox. The preview uses sample
          text.
        </p>
      </section>
    </div>
  </main>`,
})
export class Studio {
  theme = inject(ThemeService);
  demo = inject(ActivatedRoute).snapshot.data['demo'] === true;
  modes: ThemeMode[] = ['light', 'dark', 'system'];
  get accentName() { return this.colors.find((c) => c.value === this.theme.getColor())?.name || 'Custom'; }
  colors = [
    { name: 'Electric blue', value: '#2563eb' },
    { name: 'Ocean teal', value: '#047857' },
    { name: 'Slate', value: '#475569' },
    { name: 'Violet', value: '#6d28d9' },
    { name: 'Rose', value: '#be123c' },
    { name: 'Amber', value: '#946200' },
  ];
}
