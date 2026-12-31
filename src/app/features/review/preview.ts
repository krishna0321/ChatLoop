import { Component, inject, ChangeDetectionStrategy, ElementRef, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Icon } from '../chats/icon';
import { SettingsNavigation } from '../settings/settings-navigation';
import { SettingsSwitch } from '../settings/settings-switch';
import { Studio } from '../studio/studio';
import { editorKinds, linkHost, openWorkspaceEditor, closeWorkspaceEditor } from '../space/workspace-view';
import { Segmented } from '../../ui/segmented';
import { ChatsComponent } from '../chats/chats.component';
import { ThemeService } from '../../core/services/theme.service';

/**
 * Review-only components, routed exclusively in app.routes.preview.ts.
 * No production authentication, database, storage, account or private
 * workspace service is injected into these illustrative pages.
 */
@Component({
  selector: 'cl-preview-auth',
  imports: [FormsModule, RouterLink],
  templateUrl: './preview-auth.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [
    `
      :host {
        display: block;
      }
      .review-warning {
        background: var(--glass-active);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 18px !important;
        font-size: 13px !important;
        line-height: 1.5;
      }
      input[readonly] {
        cursor: default;
      }
    `,
  ],
})
export class PreviewAuthComponent {
  private route = inject(ActivatedRoute);
  mode = this.route.snapshot.routeConfig?.path;
  register = this.mode === 'register';
  reset = this.mode === 'forgot-password';
  flags = { google: true, github: true };
  action = this.mode === 'action';
  verification = this.route.snapshot.queryParamMap.get('mode') === 'verifyEmail';
  email = 'reviewer@example.invalid';
  password = '';
  name = 'Sample reviewer';
  remember = false;
  visible = false;
  busy = false;
  error = '';
  success = false;
  notice = '';
  get strength() {
    return 4;
  }
  get strengthLabel() {
    return 'Very strong';
  }
  submit(_method: 'email' | 'google' | 'github' = 'email') {
    this.notice =
      'Visual preview only — no sign-in, account creation, email or provider request was sent.';
  }
}

type PreviewKind = 'note' | 'link' | 'checklist';
type PreviewItem = {
  id: string;
  kind: PreviewKind;
  title: string;
  body: string;
  done: boolean;
};
@Component({
  selector: 'cl-preview-space',
  imports: [FormsModule, RouterLink, Icon, SettingsNavigation, Segmented],
  templateUrl: '../space/space.html',
  styleUrl: '../space/space.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [
    `
      .preview-warning {
        padding: 13px 16px;
        border: 1px solid var(--border);
        background: var(--glass-active);
        border-radius: 13px;
        line-height: 1.6;
        font-size: 14px;
        margin-bottom: 22px;
      }
    `,
  ],
})
export class PreviewSpaceComponent {
  readonly review = true;
  @ViewChild('editorDialog') editorDialog?: ElementRef<HTMLDialogElement>;
  readonly editorKinds = editorKinds;
  linkHost = linkHost;
  get noteCount(){return this.items.filter(i=>i.kind==='note').length;}
  get linkCount(){return this.items.filter(i=>i.kind==='link').length;}
  get checklistCount(){return this.items.filter(i=>i.kind==='checklist').length;}
  get completeCount(){return this.items.filter(i=>i.kind==='checklist'&&i.done).length;}
  get checklistProgress(){return this.checklistCount?Math.round(this.completeCount/this.checklistCount*100):0;}
  openEditor(kind: PreviewKind = 'note') {
    const sample = this.items.find(i=>i.kind===kind);
    this.editing = sample ? {...sample,id:''} : {id:'',kind,title:'Sample item',body:'Fictional review',done:false};
    this.notice=''; openWorkspaceEditor(this.editorDialog?.nativeElement);
  }
  closeEditor() { closeWorkspaceEditor(this.editorDialog?.nativeElement); }
  onEditorCancel(event: Event) {event.preventDefault(); this.closeEditor();}
  onEditorClosed() {this.editing={...this.items[0]};}
  readonly loadError = false;
  remove(_item: PreviewItem) { this.notice = 'Review only. No item was deleted.'; }
  editItem(item: PreviewItem) { this.editing = {...item}; this.notice = ''; openWorkspaceEditor(this.editorDialog?.nativeElement); }
  items: PreviewItem[] = [
    {
      id: 'note-sample',
      kind: 'note',
      title: 'Weekend ideas',
      body: 'Pack a camera and find a quiet walking trail. Bring a picnic.',
      done: false,
    },
    {
      id: 'link-sample',
      kind: 'link',
      title: 'Design reference',
      body: 'https://example.invalid/sample',
      done: false,
    },
    {
      id: 'check-sample',
      kind: 'checklist',
      title: 'Pack the camera',
      body: 'Fictional weekend checklist',
      done: false,
    },
  ];
  editing: PreviewItem = { ...this.items[0] };
  filter = 'all';
  kinds = ['all', 'note', 'link', 'checklist'];
  term = '';
  busy = false;
  loading = false;
  notice = '';
  get visible() {
    const query = this.term.toLowerCase().trim();
    return this.items.filter(
      (i) =>
        (this.filter === 'all' || i.kind === this.filter) &&
        (!query || (i.title + ' ' + i.body).toLowerCase().includes(query)),
    );
  }
  safeLink(_s: string) {
    return false;
  } // Fictional URL is displayed, never opened.
  reset() {
    this.editing = { ...this.items[0] };
    this.notice = 'Read-only sample item.';
  }
  save() {
    this.notice = 'Review only. No item was saved.';
  }
  toggle(i: PreviewItem) {
    i.done = !i.done;
    this.notice = 'Sample checklist state changed locally only.';
  }
}

@Component({
  selector: 'cl-preview-shield',
  imports: [Icon, SettingsNavigation, SettingsSwitch, RouterLink, Studio],
  templateUrl: './preview-shield.html',
  styleUrl: '../hub/hub.css',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class PreviewShieldComponent {
  private route = inject(ActivatedRoute);
  get section() {
    const value = this.route.snapshot.queryParamMap.get('section');
    return value && ['appearance','notifications','storage','folders'].includes(value) ? value : 'settings';
  }
  theme = inject(ThemeService);
  prefs = {
    allowFriendRequests: true,
    showOnlineStatus: false,
    readReceipts: true,
    notifyMessages: true,
  };
  notice = '';
  illustrate() {
    this.notice =
      'These are fictional preview preferences. Nothing was saved or sent.';
  }
}

/** Direct links open the existing functional fictional inbox feature. */
@Component({
  selector: 'cl-preview-inbox',
  imports: [DatePipe, FormsModule, RouterLink, Icon, Segmented],
  templateUrl: '../chats/chats.component.html',
  styleUrl: '../chats/chats.component.css',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class PreviewInboxComponent extends ChatsComponent {
  private reviewRoute = inject(ActivatedRoute);
  override ngOnInit() {
    super.ngOnInit();
    // This subclass only has demo routes in the isolated preview build.
    if (!this.demo) return;
    const feature = this.reviewRoute.snapshot.data['reviewFeature'];
    if (feature === 'find') this.openPalette();
    if (feature === 'focus') this.changeFocus(true);
  }
}
