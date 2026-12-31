import { Injectable } from '@angular/core';
export type ThemeMode = 'dark' | 'light' | 'system';
export type ThemePreset = 'mint' | 'blue' | 'purple' | 'red' | 'yellow';
export type Appearance = {
  glass: 'low' | 'balanced' | 'high';
  density: 'comfortable' | 'compact';
  wallpaper: 'mist' | 'grid' | 'plain';
  bubbles: 'rounded' | 'compact';
  motion: boolean;
  solid: boolean;
  enterSend: boolean;
  inboxWidth: number;
  fontSize: number;
  animation: 'subtle' | 'standard' | 'rich';
};
const defaults: Appearance = {
  glass: 'balanced',
  density: 'comfortable',
  wallpaper: 'mist',
  bubbles: 'rounded',
  motion: true,
  solid: false,
  enterSend: true,
  inboxWidth: 332,
  fontSize: 15,
  animation: 'standard',
};
const key = 'chatloop_appearance_v4';
function read(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function write(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {}
}
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private mode: ThemeMode = 'system';
  private color = '#2563eb';
  private configured = false;
  private paletteEpoch = 0;
  private media = matchMedia('(prefers-color-scheme: dark)');
  private presets: Record<ThemePreset, string> = {
    mint: '#047857',
    blue: '#2563eb',
    purple: '#6d28d9',
    red: '#be123c',
    yellow: '#946200',
  };
  appearance: Appearance = { ...defaults };
  initTheme() {
    if (this.configured) return;
    this.configured = true;
    const stored = read('chatloop_theme_mode');
    this.mode =
      stored === 'light' || stored === 'dark' || stored === 'system'
        ? stored
        : 'system';
    const c = read('chatloop_theme_color');
    if (c && /^#[0-9a-f]{6}$/i.test(c)) this.color = c;
    try {
      const p = JSON.parse(read(key) || '{}');
      this.appearance = {
        glass: ['low', 'balanced', 'high'].includes(p.glass)
          ? p.glass
          : defaults.glass,
        density: p.density === 'compact' ? 'compact' : 'comfortable',
        wallpaper: ['mist', 'grid', 'plain'].includes(p.wallpaper)
          ? p.wallpaper
          : 'mist',
        bubbles: p.bubbles === 'compact' ? 'compact' : 'rounded',
        motion: p.motion !== false,
        solid: p.solid === true,
        enterSend: p.enterSend !== false,
        inboxWidth:
          typeof p.inboxWidth === 'number' && Number.isFinite(p.inboxWidth)
            ? Math.max(260, Math.min(440, p.inboxWidth))
            : 332,
        fontSize: typeof p.fontSize === 'number' && Number.isFinite(p.fontSize) ? Math.max(13, Math.min(19, Math.round(p.fontSize))) : 15,
        animation: p.animation === 'subtle' || p.animation === 'rich' ? p.animation : 'standard',
      };
    } catch {}
    this.media.addEventListener('change', () => {
      if (this.mode === 'system') this.apply();
    });
    this.apply();
  }
  private apply() {
    const dark =
      this.mode === 'dark' || (this.mode === 'system' && this.media.matches);
    const root = document.documentElement;
    const resolvedMode = dark ? 'dark' : 'light';
    const paletteChanged = root.dataset['themeMode'] !== resolvedMode ||
      root.style.getPropertyValue('--theme') !== this.color;
    if (paletteChanged) {
      // Commit contrast-dependent colors together. Transitions with different
      // timings (or inherited vs. local colors) otherwise cause unreadable frames.
      const epoch = ++this.paletteEpoch;
      root.dataset['themeSwitching'] = 'true';
      root.dataset['themeMode'] = resolvedMode;
      document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#0d1728' : '#eaf3ff');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (this.paletteEpoch === epoch) delete root.dataset['themeSwitching'];
      }));
    }
    document.body.classList.toggle('dark-mode', dark);
    document.body.classList.toggle('light-mode', !dark);
    root.style.setProperty('--theme', this.color);
    const rgb = [1, 3, 5].map((i) => parseInt(this.color.slice(i, i + 2), 16));
    const luminance = (v: number[]) =>
      v
        .map((c) => c / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
        .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
    while (luminance(rgb) > 0.178)
      for (let i = 0; i < 3; i++) rgb[i] = Math.floor(rgb[i] * 0.92);
    root.style.setProperty(
      '--brand',
      '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join(''),
    );
    root.style.setProperty('--inbox-width', this.appearance.inboxWidth + 'px');
    root.style.setProperty('--cl-text-size', this.appearance.fontSize + 'px');
    root.style.setProperty('--message-font-size', this.appearance.fontSize + 'px');
    const duration = this.appearance.motion ? ({ subtle: 110, standard: 190, rich: 280 })[this.appearance.animation] : 0;
    const distance = this.appearance.motion ? ({ subtle: 3, standard: 7, rich: 12 })[this.appearance.animation] : 0;
    root.style.setProperty('--cl-motion', duration + 'ms');
    root.style.setProperty('--motion-duration', duration + 'ms');
    root.style.setProperty('--motion-distance', distance + 'px');
    root.dataset['animation'] = this.appearance.animation;
    root.dataset['glass'] = this.appearance.glass;
    root.dataset['density'] = this.appearance.density;
    root.dataset['wallpaper'] = this.appearance.wallpaper;
    root.dataset['bubbles'] = this.appearance.bubbles;
    root.dataset['solid'] = String(this.appearance.solid);
    root.dataset['motion'] = String(this.appearance.motion);
  }
  setMode(mode: ThemeMode, persist = true) {
    this.mode = mode;
    if (persist) write('chatloop_theme_mode', mode);
    this.apply();
  }
  getMode(): ThemeMode {
    return this.mode === 'system'
      ? this.media.matches
        ? 'dark'
        : 'light'
      : this.mode;
  }
  getPreference(): ThemeMode {
    return this.mode;
  }
  setPreset(preset: ThemePreset, persist = true) {
    this.setCustomColor(this.presets[preset] || this.presets.blue, persist);
  }
  getPreset(): ThemePreset {
    return (
      (Object.keys(this.presets) as ThemePreset[]).find(
        (p) => this.presets[p] === this.color,
      ) || 'blue'
    );
  }
  setCustomColor(color: string, persist = true) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return;
    this.color = color;
    if (persist) write('chatloop_theme_color', color);
    this.apply();
  }
  getColor() {
    return this.color;
  }
  getSavedColor() {
    return this.color;
  }
  setThemeColor(color: string) {
    this.setCustomColor(color);
  }
  update<K extends keyof Appearance>(name: K, value: Appearance[K]) {
    this.appearance = { ...this.appearance, [name]: value };
    write(key, JSON.stringify(this.appearance));
    this.apply();
  }
  reset() {
    this.appearance = { ...defaults };
    write(key, JSON.stringify(this.appearance));
    this.setCustomColor('#2563eb');
    this.setMode('system');
  }
}
