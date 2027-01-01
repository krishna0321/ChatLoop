import { Location } from '@angular/common';
import { Component, inject, ChangeDetectionStrategy, ElementRef, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Icon } from '../chats/icon';
import { SettingsNavigation } from '../settings/settings-navigation';
import { SettingsSwitch } from '../settings/settings-switch';
import { Studio } from '../studio/studio';
import { editorKinds, newItem, linkHost, openWorkspaceEditor, closeWorkspaceEditor, validateSpaceItem, normalizedSpaceItem, orderSpaceItems, checklistTasks, toggledChecklistTask, workspaceViewFor } from '../space/workspace-view';
import { GuestSessionService } from '../../core/services/guest-session.service';
import type { SpaceKind, SpaceItem } from '../../core/services/private-workspace.service';
import { Segmented } from '../../ui/segmented';
import { ChatsComponent } from '../chats/chats.component';
import { ThemeService } from '../../core/services/theme.service';

/**
 * Review-only components for the isolated guest and authenticated QA preview routes.
 * No production authentication, database, storage, account or private
 * workspace service is injected into these illustrative pages.
 */
@Component({
  selector: 'cl-preview-auth',
  imports: [FormsModule, RouterLink, Icon],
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
  action = this.mode === 'action'||this.mode==='auth/action';
  private actionParam=this.route.snapshot.queryParamMap.get('mode');
  actionMode=['resetPassword','verifyEmail','verifyAndChangeEmail','recoverEmail'].includes(this.actionParam||'')?this.actionParam:'resetPassword';
  get passwordAction(){return this.actionMode==='resetPassword';}
  get actionTitle(){return ({resetPassword:'Choose a new password',verifyEmail:'Verify your email',verifyAndChangeEmail:'Confirm your new email',recoverEmail:'Restore your email address'} as Record<string,string>)[this.actionMode||'resetPassword'];}
  get actionButton(){return ({resetPassword:'Save password',verifyEmail:'Verify email',verifyAndChangeEmail:'Confirm email change',recoverEmail:'Restore email'} as Record<string,string>)[this.actionMode||'resetPassword'];}
  constructor(){
    const loc=inject(Location);
    if(this.action)loc.replaceState(this.mode==='auth/action'?'/auth/action':'/action','mode='+this.actionMode,history.state);
  }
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
  private guest = inject(GuestSessionService);
  @ViewChild('editorDialog') editorDialog?: ElementRef<HTMLDialogElement>;
  readonly editorKinds = editorKinds;
  linkHost = linkHost;
  get items() { return this.guest.spaceItems; }
  get noteCount(){return this.items.filter(i=>i.kind==='note').length;}
  get linkCount(){return this.items.filter(i=>i.kind==='link').length;}
  get checklistCount(){return this.items.filter(i=>i.kind==='checklist').length;}
  get completeCount(){return this.items.filter(i=>i.kind==='checklist'&&i.done).length;}
  get checklistProgress(){return this.checklistCount?Math.round(this.completeCount/this.checklistCount*100):0;}
  openEditor(kind: SpaceKind = 'note') {
    this.editing = newItem(kind);
    this.notice = '';
    openWorkspaceEditor(this.editorDialog?.nativeElement);
  }
  closeEditor() { closeWorkspaceEditor(this.editorDialog?.nativeElement); }
  onEditorCancel(event: Event) {event.preventDefault(); this.closeEditor();}
  onEditorClosed() {this.reset();}
  readonly loadError = false;
  remove(item: SpaceItem) {
    const index = this.items.findIndex(i => i.id === item.id);
    if (index < 0 || !confirm('Remove this item from your guest LoopSpace?')) return;
    this.items.splice(index, 1);
    this.notice = 'Removed from this guest session.';
  }
  editItem(item: SpaceItem) {
    this.editing = {...item};
    this.notice = '';
    openWorkspaceEditor(this.editorDialog?.nativeElement);
  }
  editing: SpaceItem = newItem();
  private viewState = workspaceViewFor(this.guest.spaceItems);
  get filter(){return this.viewState.filter;} set filter(value:string){this.viewState.filter=value;}
  get sortOrder(){return this.viewState.sortOrder;} set sortOrder(value:string){this.viewState.sortOrder=value;}
  get viewMode(){return this.viewState.viewMode;} set viewMode(value:string){this.viewState.viewMode=value;}
  get term(){return this.viewState.term;} set term(value:string){this.viewState.term=value;}
  kinds = ['all', 'note', 'link', 'checklist'];
  checklistTasks=checklistTasks;
  busy = false;
  loading = false;
  notice = '';
  get visible() {
    const query = this.term.toLowerCase().trim();
    return orderSpaceItems(this.items.filter(
      (i) =>
        (this.filter === 'all' || i.kind === this.filter) &&
        (!query || (i.title + ' ' + i.body).toLowerCase().includes(query)),
    ), this.sortOrder);
  }
  // Valid guest URLs are displayed only; there are no automatic visits,
  // external previews, remote requests, or account/Firestore interactions.
  safeLink(_s: string) { return false; }
  reset() { this.editing = newItem(); }
  save() {
    const error = validateSpaceItem(this.editing);
    if (error) { this.notice = error; return; }
    const item = normalizedSpaceItem(this.editing);
    const index = this.items.findIndex(i => i.id === item.id);
    if (index < 0 && this.items.length >= 200) {
      this.notice = 'Your guest workspace is full. Remove an item before adding another.';
      return;
    }
    if (item.id && index < 0) {
      this.notice = 'This item is no longer available in the guest session.';
      return;
    }
    if (index >= 0) this.items.splice(index, 1);
    this.items.unshift({ ...item, id: item.id || crypto.randomUUID() });
    // Ensure the newly saved item can be seen even after a filtered edit.
    this.term = '';
    this.filter = 'all';
    closeWorkspaceEditor(this.editorDialog?.nativeElement);
    this.notice = 'Saved in this guest session.';
  }
  toggleTask(item:SpaceItem,index:number,_event:Event){
    const current=this.items.find(i=>i.id===item.id);
    if(!current)return;
    const next=toggledChecklistTask(current,index);
    if(next){Object.assign(current,next);this.notice='Checklist updated in this guest session.';}
  }
  toggle(item: SpaceItem) {
    const current = this.items.find(i => i.id === item.id);
    if (!current || current.kind !== 'checklist') return;
    current.done = !current.done;
    this.notice = 'Checklist updated in this guest session.';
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
  private guest = inject(GuestSessionService);
  prefs = { ...this.guest.shieldPrefs };
  notice = '';
  saveGuestPreferences() {
    Object.assign(this.guest.shieldPrefs, this.prefs);
    this.notice = 'Preferences saved for this guest session. No account settings changed.';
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
