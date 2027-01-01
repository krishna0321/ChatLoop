import { Component, inject, ChangeDetectionStrategy, Input } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ThemeService, ThemeMode, Appearance } from '../../core/services/theme.service';
import { Icon } from '../chats/icon';
import { SettingsNavigation } from '../settings/settings-navigation';
import { SettingsSwitch } from '../settings/settings-switch';
import { Segmented } from '../../ui/segmented';
@Component({
  selector: 'cl-studio',
  imports: [FormsModule, Icon, SettingsNavigation, Segmented, SettingsSwitch],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './studio.css',
  templateUrl: './studio.html',
})
export class Studio {
  theme = inject(ThemeService);
  demo = inject(ActivatedRoute).snapshot.data['demo'] === true;
  @Input() embedded = false;
  mobilePreview = typeof window !== 'undefined' && window.matchMedia('(max-width: 430px)').matches;
  sampleDraft = '';
  sampleMessages: string[] = [];
  sendPreviewMessage() {
    const value = this.sampleDraft.trim();
    if (!value) return;
    this.sampleMessages = [...this.sampleMessages, value].slice(-2);
    this.sampleDraft = '';
  }
  applyLook(look: 'frost'|'midnight'|'minimal') {
    const minimal = look === 'minimal';
    this.theme.setMode(look==='frost'?'light':look==='midnight'?'dark':'system');
    this.theme.setCustomColor('#2563eb');
    this.theme.update('wallpaper',minimal?'plain':'mist');
    this.theme.update('glass',minimal?'low':'balanced');
    this.theme.update('solid',minimal);
    this.theme.update('density',minimal?'compact':'comfortable');
    this.theme.update('bubbles',minimal?'compact':'rounded');
  }
  readonly glassLevels: Appearance['glass'][] = ['low','balanced','high'];
  readonly animationLevels: Appearance['animation'][] = ['subtle','standard','rich'];
  readonly densities: Appearance['density'][] = ['comfortable','compact'];
  readonly bubbleShapes: Appearance['bubbles'][] = ['rounded','compact'];
  readonly wallpapers: {value: Appearance['wallpaper'], label: string}[] = [
    {value:'mist',label:'Soft mist'}, {value:'grid',label:'Grid'}, {value:'plain',label:'Plain'},
  ];
  readonly previewContacts = [
    {name:'Maya Chen',note:'See you there',avatar:'assets/images/avatars/avatar-2.png'},
    {name:'Isha Rao',note:'On my way',avatar:'assets/images/avatars/avatar-5.png'},
    {name:'Studio team',note:'Shared notes',avatar:'assets/images/avatars/avatar-3.png'},
  ];
  setGlass(value: number) { const next = this.glassLevels[value]; if(next) this.theme.update('glass',next); }
  setDensity(value: string) { if(value==='comfortable'||value==='compact') this.theme.update('density',value); }
  setBubble(value: string) { if(value==='rounded'||value==='compact') this.theme.update('bubbles',value); }
  setAnimation(value: number) { const next = this.animationLevels[value]; if(next) this.theme.update('animation',next); }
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
