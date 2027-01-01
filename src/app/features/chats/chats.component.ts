import { ThemeService } from '../../core/services/theme.service';
import { PrivateWorkspaceService } from '../../core/services/private-workspace.service';
import { PushService } from '../../core/services/push.service';
import {
  Component,
  ChangeDetectionStrategy,
  ElementRef,
  ViewChild,
  inject,
  HostListener,
  OnInit,
  OnDestroy,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Auth } from '@angular/fire/auth';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { Timestamp } from 'firebase/firestore';
import {
  ChatService,
  Thread,
  Post,
  Pref,
  key,
} from '../../core/services/chat.service';
import { AppUser, UserService } from '../../core/services/user.service';
import { RoomService } from '../../core/services/room.service';
import { SettingsService } from '../../core/services/settings.service';
import { Icon } from './icon';
import { ConversationTools, validateFile, types } from './extras';
import { environment } from '../../../environments/environment';
import { names } from './sample';
import { GuestSessionService, GuestSample } from '../../core/services/guest-session.service';
import { Segmented } from '../../ui/segmented';
import { SMALL_IMAGE_BYTES, optimizeRaster, rasterEligible } from './raster-optimizer';
import { InboxSessionService } from '../../core/services/inbox-session.service';
import type { InboxViewState } from '../../core/services/guest-session.service';

export type SearchHit = { thread: Thread; post: Post; key: string };

@Component({
  selector: 'app-chats',
  imports: [DatePipe, FormsModule, RouterLink, RouterOutlet, Icon, Segmented],
  templateUrl: './chats.component.html',
  styleUrl: './chats.component.css',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ChatsComponent
  extends ConversationTools
  implements OnInit, OnDestroy
{
  theme = inject(ThemeService);
  private workspaceService = inject(PrivateWorkspaceService);
  readonly builtinFolders = ['', 'Personal', 'Work', 'Projects'];
  private inboxSession = inject(InboxSessionService);
  private customFolderOrder:string[] = [];
  get folders() {
    return [...new Set([...this.builtinFolders,...this.customFolderOrder,...this.rows.map(t=>t.folder || '').filter(f=>f && f.length<=40)])];
  }
  private rememberFolder(name:string){
    if(name && !this.builtinFolders.includes(name) && !this.customFolderOrder.includes(name))this.customFolderOrder.push(name);
  }
  folderCreateOpen=false;
  emptyFolderName='';
  folderCreateError='';
  createEmptyFolder(){
    const name=this.emptyFolderName.trim().replace(/\s+/g,' ');
    if(!name||name.length>40||/[\u0000-\u001f\u007f]/.test(name)){this.folderCreateError='Enter a folder name of 1–40 characters.';return;}
    if(this.folders.some(f=>f.toLocaleLowerCase()===name.toLocaleLowerCase())){this.folderCreateError='That folder already exists.';return;}
    if(this.folders.length>=100){this.folderCreateError='This workspace has reached 100 folders.';return;}
    this.rememberFolder(name);
    this.folderCreateOpen=false;this.emptyFolderName=this.folderCreateError='';
    this.filterFolder(name);
  }
  get customFolders(){return this.folders.filter(f=>!this.builtinFolders.includes(f));}
  moveFolder(direction:number){
    const ordered=this.customFolders,index=ordered.indexOf(this.folder),to=index+direction;
    if(index<0||to<0||to>=ordered.length)return;
    [ordered[index],ordered[to]]=[ordered[to],ordered[index]];
    this.customFolderOrder.splice(0,this.customFolderOrder.length,...ordered);
  }
  private restoredView?:InboxViewState;
  private focusReturn?:InboxViewState;
  private restoreKey='';
  private pendingScroll?:{key:string;distance:number};
  private prefsReady=false;
  private restoreView(view:InboxViewState){
    this.restoredView=view;this.focusReturn=view.focusReturn;
    this.archive=view.archive;this.folder=view.folder;this.tab=view.tab;this.term=view.term;this.focusMode=view.focusMode;
    if(view.activeKey&&view.messageDistance!==undefined)this.pendingScroll={key:view.activeKey,distance:view.messageDistance};
    setTimeout(()=>{if(this.threadList)this.threadList.nativeElement.scrollTop=view.listScroll||0;},0);
  }
  private captureView():InboxViewState{
    const log=this.log?.nativeElement;
    return {activeKey:this.active?key(this.active):'',archive:this.archive,folder:this.folder,tab:this.tab,term:this.term,focusMode:this.focusMode,mobile:this.mobile,listScroll:this.threadList?.nativeElement.scrollTop||0,messageDistance:log?Math.max(0,log.scrollHeight-log.clientHeight-log.scrollTop):0,focusReturn:this.focusReturn};
  }
  private restoreMessageScroll(t:Thread){
    const pending=this.pendingScroll;
    if(!pending||pending.key!==key(t))return;
    this.pendingScroll=undefined;
    setTimeout(()=>{
      if(!this.active||key(this.active)!==pending.key)return;
      const log=this.log?.nativeElement;
      if(log){log.scrollTop=Math.max(0,log.scrollHeight-log.clientHeight-pending.distance);this.scrollAway=pending.distance>160;}
    },0);
  }
  customFolder = '';
  folderEdit = false;
  folderError = '';
  async createFolder(t: Thread) {
    const name = this.customFolder.trim().replace(/\s+/g,' ');
    if (!name || name.length>40 || /[\u0000-\u001f\u007f]/.test(name)) { this.folderError='Enter a folder name of 1–40 characters.'; return; }
    const existing = this.folders.find(f=>f.toLocaleLowerCase()===name.toLocaleLowerCase());
    try {
      if (this.demo) t.folder = existing || name;
      else await this.api.prefer(t,{folder:existing || name});
      this.rememberFolder(existing || name);
      this.folderEdit=false; this.customFolder=this.folderError='';
      if(this.demo) this.reconcileSection();
    } catch { this.folderError='Folder could not be saved. Try again.'; }
  }
  folderManageOpen = false;
  folderManageBusy = false;
  folderManageName = '';
  folderManageError = '';
  get canManageFolder() {
    return !!this.folder && this.customFolders.includes(this.folder);
  }
  openFolderManager() {
    if (!this.canManageFolder) return;
    this.folderManageName = this.folder;
    this.folderManageError = '';
    this.folderManageOpen = true;
  }
  async manageFolder(remove = false) {
    if (!this.canManageFolder || this.folderManageBusy) return;
    const from = this.folder;
    const affected = this.rows.filter(t => t.folder === from);
    if (affected.length && !this.demo && (this.offline || !navigator.onLine)) {
      this.folderManageError = 'Reconnect before changing a folder.';
      return;
    }
    if (affected.length > 400) {
      this.folderManageError = 'This folder is too large to rename in one operation.';
      return;
    }
    const next = remove ? '' : this.folderManageName.trim().replace(/\s+/g, ' ');
    if (!remove && (!next || next.length > 40 || /[\u0000-\u001f\u007f]/.test(next))) {
      this.folderManageError = 'Enter a folder name of 1–40 characters.';
      return;
    }
    if (!remove && next !== from && this.folders.some(f => f !== from && f.toLocaleLowerCase() === next.toLocaleLowerCase())) {
      this.folderManageError = 'That folder already exists.';
      return;
    }
    if (remove && !window.confirm('Remove this folder assignment from its conversations? No messages will be deleted.')) return;
    if (next === from) {
      this.folderManageOpen = false;
      return;
    }
    this.folderManageBusy = true;
    this.folderManageError = '';
    try {
      if (!this.demo && affected.length) await this.api.replaceFolder(affected, next);
      const reordered=this.customFolders.map(f=>f===from?next:f).filter(Boolean);
      this.customFolderOrder.splice(0,this.customFolderOrder.length,...reordered);
      const ids = new Set(affected.map(key));
      for (const t of this.rows) if (ids.has(key(t))) t.folder = next;
      // Preserve a different section if navigation occurred while the save was pending.
      if (this.folder === from) {
        this.folder = next;
        this.folderManageOpen = false;
        this.reconcileSection();
      }
    } catch {
      this.folderManageError = 'Could not update the folder. No messages were removed.';
    } finally {
      this.folderManageBusy = false;
    }
  }
  folder = '';
  focusMode = false;
  liveInboxWidth: number | null = null;
  resizing = false;
  private resizeOrigin = 0;
  private resizeWidth = 0;
  threadMenu?: Thread;
  threadMenuX = 0;
  threadMenuY = 0;
  guestAttachmentOpen = false;
  guestAttachmentVoice = false;
  guestSampleChoice: 'image' | 'pdf' = 'image';
  guestSample: 'image' | 'pdf' | null = null;
  guestFiles = new Map<string, GuestSample>();
  private guest = inject(GuestSessionService);
  private guestExited = false;
  get compactViewport(){return matchMedia('(max-width:760px), (max-height:540px) and (pointer:coarse)').matches;}
  viewportHeight:number|null=null;
  viewportTop=0;
  private syncViewport=()=>{
    const v=window.visualViewport;
    const compact=this.compactViewport&&(!v||Math.abs(v.scale-1)<.02);
    const h=compact?Math.floor(v?.height||innerHeight):null;
    const top=compact?Math.max(0,Math.floor(v?.offsetTop||0)):0;
    if(h===this.viewportHeight&&top===this.viewportTop)return;
    const latest=!this.scrollAway;this.viewportHeight=h;this.viewportTop=top;
    if(latest&&this.active)this.bottom();
  };
  detailDrawer = innerWidth < 1024;
  private detailsTrigger?: HTMLElement;
  @HostListener('window:resize') onDetailResize() {
    this.syncViewport();
    const drawer = innerWidth < 1024;
    if (drawer !== this.detailDrawer && this.info) {
      this.detailDrawer = drawer;
      if (drawer) setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('.details-header button')?.focus());
    } else this.detailDrawer = drawer;
  }
  toggleDetails() {
    if (this.info) { this.closeDetails(); return; }
    this.detailsTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    this.info = true;
    this.detailSection = 'Profile';
    this.folderEdit=false;
    this.detailMediaFilter = 'All';
    this.searching = false;
    if (this.detailDrawer) setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('.details-header button')?.focus());
    if (!this.scrollAway) this.bottom();
  }
  closeDetails(restoreFocus = true) {
    if (!this.info) return;
    this.info = false;
    const trigger = this.detailsTrigger;
    this.detailsTrigger = undefined;
    if (restoreFocus && trigger?.isConnected) setTimeout(() => trigger.focus());
    if (!this.scrollAway) this.bottom();
  }
  private threadKinds=new Set<string>();
  private feedStops: (()=>void)[]=[];
  private feedErrors=new Map<string,string>();
  private feedTimer?:ReturnType<typeof setTimeout>;
  get threadsLoading(){return !this.demo&&this.threadKinds.size<2;}
  get threadsUnavailable(){return !this.demo&&this.feedErrors.size>0;}
  get inboxReadNotice(){return [...this.feedErrors.values()].join(' · ');}
  retryInbox(){
    if(this.demo||this.auth.currentUser?.uid!==this.me)return;
    this.feedStops.forEach(stop=>stop());this.feedStops=[];
    this.feedErrors.clear();this.threadKinds.clear();clearTimeout(this.feedTimer);
    for(const kind of ['chats','rooms'] as const){
      this.feedStops.push(this.api.threads(kind,(rows,confirmed)=>{
        if(this.auth.currentUser?.uid!==this.me)return;
        this.lists[kind]=rows;
        if(confirmed){this.threadKinds.add(kind);this.feedErrors.delete(kind);}
        if(this.threadKinds.size===2)clearTimeout(this.feedTimer);
        this.refresh();
      },error=>{
        this.threadKinds.add(kind);this.lists[kind]=[];
        const label=kind==='chats'?'Direct chats':'Groups and channels';
        const message=error.code==='permission-denied'?'access denied':error.code==='failed-precondition'?'query setup required':error.code==='unavailable'?'server unavailable':'could not load';
        this.feedErrors.set(kind,label+': '+message);this.refresh();
      }));
    }
    this.feedTimer=setTimeout(()=>{
      for(const kind of ['chats','rooms'] as const)if(!this.threadKinds.has(kind)){
        this.threadKinds.add(kind);this.feedErrors.set(kind,(kind==='chats'?'Direct chats':'Groups and channels')+': server confirmation timed out');
      }
      this.refresh();
    },12000);
  }
  private clampInboxWidth(width: number) {
    const workspace = this.host.nativeElement.querySelector<HTMLElement>('.workspace');
    const details = workspace?.querySelector<HTMLElement>('.details');
    const available = (workspace?.clientWidth || innerWidth) - (this.info && !this.detailDrawer ? (details?.offsetWidth || 300) : 0) - 350;
    return Math.max(260, Math.min(440, Math.max(260, available), Math.round(width)));
  }
  startResize(event: PointerEvent) {
    if (event.button !== 0 || innerWidth < 1000) return;
    const grip = event.currentTarget as HTMLElement;
    const inbox = this.host.nativeElement.querySelector<HTMLElement>('.inbox');
    if (!inbox) return;
    event.preventDefault();
    this.resizeOrigin = event.clientX;
    this.resizeWidth = inbox.getBoundingClientRect().width;
    this.liveInboxWidth = this.resizeWidth;
    this.resizing = true;
    grip.setPointerCapture(event.pointerId);
  }
  moveResize(event: PointerEvent) {
    if (!this.resizing) return;
    this.liveInboxWidth = this.clampInboxWidth(this.resizeWidth + event.clientX - this.resizeOrigin);
  }
  finishResize(event?: PointerEvent, persist = true) {
    if (!this.resizing) return;
    const width = this.liveInboxWidth;
    const grip = event?.currentTarget as HTMLElement | undefined;
    if (event && grip?.hasPointerCapture(event.pointerId)) grip.releasePointerCapture(event.pointerId);
    this.resizing = false;
    this.liveInboxWidth = null;
    if (persist && width !== null) this.theme.update('inboxWidth', width);
  }
  resizeKey(event: KeyboardEvent) {
    const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!direction && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const target = event.key === 'Home' ? 260 : event.key === 'End' ? 440 :
      this.theme.appearance.inboxWidth + direction * (event.shiftKey ? 32 : 12);
    this.theme.update('inboxWidth', this.clampInboxWidth(target));
  }
  openThreadMenu(thread: Thread, event: MouseEvent | KeyboardEvent) {
    event.preventDefault();
    event.stopPropagation();
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = event instanceof MouseEvent && event.type === 'contextmenu' ? event.clientX : box.right + 5;
    const y = event instanceof MouseEvent && event.type === 'contextmenu' ? event.clientY : box.top;
    this.threadMenuX = Math.max(10, Math.min(innerWidth - 338, x));
    this.threadMenuY = Math.max(10, Math.min(innerHeight - 330, y));
    this.threadMenu = thread;
    this.focusDialog('.thread-menu .dismiss');
  }
  threadMenuKey(thread: Thread, event: KeyboardEvent) {
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) this.openThreadMenu(thread, event);
  }
  async threadAction(thread: Thread, action: 'pin' | 'mute' | 'archive') {
    this.dismissDialog();
    if (action === 'archive') await this.archiveChat(thread);
    else await this.toggle(thread, action);
  }
  guestSampleName(sample: 'image' | 'pdf') { return sample === 'image' ? 'lake-postcard.svg' : 'weekend-itinerary.pdf'; }
  addGuestSample() {
    if (!this.demo || !this.canSend) return;
    this.guestSample = this.guestSampleChoice;
    if (this.active) this.guest.pending.set(key(this.active), this.guestSample);
    this.dismissDialog();
    setTimeout(() => this.composer?.nativeElement.focus());
  }
  clearGuestSample() {
    if (this.demo && this.active) this.guest.pending.delete(key(this.active));
    this.guestSample = null;
  }
  openGuestAttachment(voice = false) {
    if (!this.demo) return;
    this.guestAttachmentVoice = voice;
    this.guestAttachmentOpen = true;
    this.focusDialog('.guest-attachment-sheet .dismiss');
  }
  paletteOpen = false;
  paletteTerm = '';
  paletteCategory = 'All';
  paletteRemote = new Map<string,Post[]>();
  paletteRemoteBusy = false;
  paletteRemoteDone = false;
  paletteRemoteScanned = 0;
  paletteRemoteFailed = 0;
  private paletteEpoch = 0;
  private pendingSearchJump?:{thread:string;postId:string};
  readonly paletteCategories = ['All', 'Conversations', 'People', 'Messages', 'Files'];
  scrollAway = false;
  private draftTimer?: ReturnType<typeof setTimeout>;
  private dirty = false;
  private draftEpoch = 0;
  private push = inject(PushService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(Auth);
  testing = environment.emulate;
  private people = inject(UserService);
  private settings = inject(SettingsService);
  showBadge = true;
  demo = this.route.snapshot.data['demo'] === true;
  me = this.demo ? 'self' : this.auth.currentUser!.uid;
  tabs = ['All', 'Unread', 'Groups', 'Channels'];
  tab = 'All';
  term = '';
  searching = false;
  find = '';
  info = false;
  detailSection = 'Profile';
  readonly detailSections = ['Profile','Media'];
  detailMediaFilter = 'All';
  readonly detailMediaFilters = ['All','Files','Links'];
  arriving = new Set<string>();
  private arrivalTimers = new Set<ReturnType<typeof setTimeout>>();
  panelOpen=false;
  protected override get conversationVisible(){return !this.panelOpen && !document.hidden && (this.mobile || !this.compactViewport);}
  @ViewChild('panelReturn') panelReturn?:ElementRef<HTMLButtonElement>;
  private panelTrigger?:HTMLElement;
  activatePanel(){
    if(!this.panelOpen&&!this.panelTrigger)this.panelTrigger=this.dialogReturn||document.activeElement as HTMLElement;
    if(this.paletteOpen||this.bookmarks||this.mobileMenu)this.dismissDialog(true);
    this.mobileMenu=false;this.dialogReturn=undefined;this.panelOpen=true;this.pulse(true);
    setTimeout(()=>this.panelReturn?.nativeElement.focus());
  }
  deactivatePanel(){
    this.panelOpen=false;
    if(this.demo)this.showBadge=this.guest.shieldPrefs.notifyMessages;
    setTimeout(()=>{if(!this.panelOpen){this.markRead();this.pulse(true);const trigger=this.panelTrigger;this.panelTrigger=undefined;if(this.routeFeature==='find'&&!this.paletteOpen)this.openPalette(true);else if(trigger?.isConnected&&!trigger.closest('[inert]'))trigger.focus();else this.host.nativeElement.querySelector<HTMLElement>('.workspace-brand button:not([disabled])')?.focus();}});
  }
  closePanel(){
    void this.router.navigate([this.demo?'/demo':'/app/chats'],{queryParams:{section:null},queryParamsHandling:'merge'}).catch(()=>{});
  }
  private routeFeature = '';
  private routeTargetSignature = '';
  private routeArchive=false;
  private routeSaved=false;
  private routeTargetTimer?:ReturnType<typeof setTimeout>;
  private targetKind: 'chats'|'rooms'|''='';
  private setFeatureUrl(next:''|'find'|'focus',replace=false){
    if(this.routeFeature===next && (this.route.snapshot.queryParamMap.get('feature')||'')===next)return;
    this.routeFeature=next;
    void this.router.navigate([this.demo?'/demo':'/app/chats'], {queryParams:{feature:next||null,section:null},queryParamsHandling:'merge',replaceUrl:replace}).catch(()=>{this.notice='Could not update the workspace URL.';});
  }
  /** A real selected conversation is addressable; changing tools never rewrites
   * this identifier or restarts its listener. Back/forward restores an explicit
   * authorised room through the same membership-filtered inbox. */
  private syncSelectedUrl(t:Thread){
    if(this.demo)return;
    const q=this.route.snapshot.queryParamMap;
    if(q.get('room')===t.id&&q.get('kind')===t.kind&&!q.has('uid'))return;
    this.target='';this.targetKind='';clearTimeout(this.routeTargetTimer);
    this.routeTargetSignature=['',t.id,t.kind].join('|');
    void this.router.navigate(['/app/chats'],{queryParams:{uid:null,room:t.id,kind:t.kind,section:null},queryParamsHandling:'merge'}).catch(()=>{this.notice='Could not update the conversation URL.';});
  }
  emoji = false;
  picker = false;
  pickerTerm = '';
  pickerMode = 'People';
  readonly pickerModes = ['People','Group','Channel'];
  roomName = '';
  roomMembers = new Set<string>();
  pickerError = '';
  pickerBusy=false;
  private roomApi=inject(RoomService);
  sampleUsername(uid: string) { return (names[uid] || '').toLowerCase().replace(/[^a-z0-9]/g,''); }
  pickerUsername(uid:string){return this.demo?this.sampleUsername(uid):this.directory.get(uid)?.username||'';}
  get pickerPeople() {
    const q=this.pickerTerm.trim().toLowerCase().replace(/^@/,'');
    const people=this.demo?this.samplePeople:[...this.directory.keys()].filter(uid=>uid!==this.me);
    return people.filter(uid=>!q||(this.name(uid)+' '+this.pickerUsername(uid)).toLowerCase().includes(q)).sort((a,b)=>this.name(a).localeCompare(this.name(b)));
  }
  openPicker() { this.picker=true; this.pickerMode='People'; this.pickerTerm=this.roomName=this.pickerError=''; this.roomMembers.clear(); this.focusDialog('.picker input'); }
  setPickerMode(mode:string) { if(this.pickerBusy)return;this.pickerMode=mode; this.pickerTerm=this.roomName=this.pickerError=''; this.roomMembers.clear(); }
  toggleRoomMember(uid:string) { if(this.pickerBusy)return;if(this.roomMembers.has(uid))this.roomMembers.delete(uid);else if(this.roomMembers.size<99)this.roomMembers.add(uid); }
  async createGuestRoom() {
    if(this.pickerBusy||!['Group','Channel'].includes(this.pickerMode))return;
    const name=this.roomName.trim().replace(/\s+/g,' ');
    const members=[...this.roomMembers];
    if(!name||name.length>60||!members.length){this.pickerError='Enter a name and select at least one '+(this.demo?'fictional member.':'member.');return;}
    if(!this.demo){
      if(this.auth.currentUser?.uid!==this.me||members.some(id=>!this.directory.has(id))){this.pickerError='One or more profiles are unavailable. Refresh and try again.';return;}
      this.pickerBusy=true;this.pickerError='';
      try{
        const id=await this.roomApi.createRoom({name,type:this.pickerMode==='Group'?'group':'channel',description:'',members});
        if(this.auth.currentUser?.uid!==this.me)return;
        this.pickerBusy=false;this.dismissDialog();
        await this.router.navigate(['/app/chats'],{queryParams:{room:id,kind:'rooms'}});
      }catch{this.pickerError='Could not create the conversation. Check your connection and access.';}
      finally{this.pickerBusy=false;}
      return;
    }
    const t:Thread={id:crypto.randomUUID(),kind:'rooms',type:this.pickerMode==='Group'?'group':'channel',name,time:Date.now(),members:[this.me,...members],admins:[this.me],lastMessage:'',lastSenderId:''};
    this.example.set(key(t),[]);this.rows.unshift(t);this.sort();this.dismissDialog();this.chooseThread(t);
  }
  emojiTerm='';
  emojiCategory='All';
  readonly emojiCategories=['All','Faces','Gestures','Hearts','Things'];
  readonly emojiItems=[
    ['🙂','smile happy','Faces'],['😂','laugh tears','Faces'],['😍','love heart eyes','Faces'],['😊','smiling blush','Faces'],['🤔','think thinking','Faces'],['😎','cool sunglasses','Faces'],['😮','surprised wow','Faces'],['😢','sad cry','Faces'],
    ['👍','thumbs up like','Gestures'],['🙌','hands celebrate','Gestures'],['👏','clap applause','Gestures'],['🤝','handshake','Gestures'],['👋','wave hello','Gestures'],['🙏','thanks please','Gestures'],
    ['❤️','red heart love','Hearts'],['💙','blue heart','Hearts'],['💛','yellow heart','Hearts'],
    ['🎉','party congratulations','Things'],['🔥','fire','Things'],['✨','sparkles','Things'],['👀','eyes look','Things'],['☀️','sun sunshine','Things'],['📷','camera photo','Things'],['☕','coffee tea','Things'],['✅','check done','Things']
  ];
  get filteredEmoji(){const q=this.emojiTerm.trim().toLowerCase();return this.emojiItems.filter(e=>(this.emojiCategory==='All'||e[2]===this.emojiCategory)&&(!q||(e[0]+' '+e[1]).includes(q)));}
  toggleEmoji(){const keepLatest=!this.scrollAway;this.emoji=!this.emoji;if(this.emoji){this.emojiCategory='All';this.emojiTerm='';}if(keepLatest)this.bottom();}
  mediaDialog?:Post;
  mediaDialogBusy=false;
  mediaDialogError='';
  get previewImage(){const p=this.mediaDialog;if(!p)return '';return this.demo&&this.guestFiles.get(p.id)==='image'?'assets/lake.svg':this.media.get(p.id)||'';}
  async openAttachmentPreview(p:Post){
    if(p.isDeleted||!p.fileName)return;
    this.mediaDialog=p;this.mediaDialogError='';this.mediaDialogBusy=false;
    this.focusDialog('.attachment-preview .dismiss');
    if(p.mimeType?.startsWith('image/')&&!this.previewImage&&!this.demo){
      this.mediaDialogBusy=true;await this.viewMedia(p);
      if(this.mediaDialog===p){this.mediaDialogBusy=false;if(!this.previewImage)this.mediaDialogError='Image preview is not available.';}
    }
  }

  mobile = false;
  mobileMenu = false;
  private dialogReturn?: HTMLElement;
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  draft = '';
  editing?: Post;
  rasterSource:File|null=null;
  rasterCandidate:File|null=null;
  rasterBusy=false;
  rasterError='';
  rasterNotice='';
  private clearRasterOffer(){this.rasterSource=this.rasterCandidate=null;this.rasterBusy=false;this.rasterError='';}
  discardRaster(){this.clearRasterOffer();}
  fileSize(f:File){return (f.size/1024).toFixed(1)+' KiB';}
  async prepareRaster(){
    const source=this.rasterSource;
    if(!source||this.rasterBusy||this.sending||!this.active)return;
    const thread=key(this.active),sequence=this.attachmentSequence;
    this.rasterBusy=true;this.rasterError='';
    try{
      const result=await optimizeRaster(source);
      if(!this.live||!this.active||key(this.active)!==thread||this.rasterSource!==source||sequence!==this.attachmentSequence||this.sending)return;
      if(result.size>SMALL_IMAGE_BYTES||!await validateFile(result))throw Error('invalid-result');
      if(this.rasterSource===source&&this.active&&key(this.active)===thread&&sequence===this.attachmentSequence&&!this.sending)this.rasterCandidate=result;
    }catch{
      if(this.rasterSource===source)this.rasterError='Could not safely optimize this image. Try a smaller standard JPEG, PNG or WebP.';
    }finally{if(this.rasterSource===source)this.rasterBusy=false;}
  }
  acceptRaster(){
    const candidate=this.rasterCandidate;
    if(!candidate||this.sending||!this.active)return;
    this.file=candidate;
    this.rasterNotice='Locally optimized JPEG · '+this.fileSize(candidate);
    this.notice='';
  }
  private pendingFile: File | null = null;
  filePreviewUrl = '';
  get file() { return this.pendingFile; }
  set file(value: File | null) {
    this.clearRasterOffer();this.rasterNotice='';
    if (this.filePreviewUrl) URL.revokeObjectURL(this.filePreviewUrl);
    this.pendingFile = value;
    this.filePreviewUrl = value && /^(image|audio|video)\//.test(value.type) ? URL.createObjectURL(value) : '';
  }
  transferStage: '' | 'preparing' | 'uploading' | 'committing' = '';
  transferProgress = 0;
  private transferController?: AbortController;
  private attachmentSequence = 0;
  get attachmentSize() {
    return this.file ? this.file.size < 1024 ? this.file.size + ' B' : this.file.size < 1048576 ?
      (this.file.size / 1024).toFixed(1) + ' KB' : (this.file.size / 1048576).toFixed(1) + ' MB' : '';
  }
  get transferDescription() {
    return this.transferStage === 'preparing' ? 'Preparing attachment…' :
      this.transferStage === 'uploading' ? 'Uploading · ' + Math.round(this.transferProgress * 100) + '%' :
      this.transferStage === 'committing' ? 'Sending attachment · waiting for acknowledgment…' : '';
  }
  cancelTransfer() {
    if (this.transferStage && this.transferStage !== 'committing')
      this.transferController?.abort();
  }
  notice = '';
  sending = false;
  loading = false;
  historyUnavailable = false;
  directoryUnavailable=false;
  directoryLoading=true;
  private directoryStop?:()=>void;
  private directoryTimer?:ReturnType<typeof setTimeout>;
  retryDirectory(){
    if(this.demo||this.auth.currentUser?.uid!==this.me)return;
    this.directoryStop?.();clearTimeout(this.directoryTimer);
    this.directoryLoading=true;this.directoryUnavailable=false;
    this.directoryStop=this.people.watchPublicDirectory((rows,confirmed)=>{
      this.directory=new Map(rows.map(u=>[u.uid,u]));
      if(confirmed){this.directoryLoading=false;this.directoryUnavailable=false;clearTimeout(this.directoryTimer);}
    },()=>{this.directory.clear();this.directoryUnavailable=true;this.directoryLoading=false;clearTimeout(this.directoryTimer);});
    this.directoryTimer=setTimeout(()=>{this.directoryUnavailable=true;this.directoryLoading=false;},12000);
  }
  rows: Thread[] = [];
  posts: Post[] = [];
  active?: Thread;
  directory = new Map<string, AppUser>();
  private lists: { rooms: Thread[]; chats: Thread[] } = {
    rooms: [],
    chats: [],
  };
  private prefs = new Map<string, Pref>();
  private drafts = new Map<string, string>();
  example = new Map<string, Post[]>();
  private cleanup: (() => void)[] = [];
  private stop?: () => void;
  private historyEpoch=0;
  private count = 50;
  private target = '';
  private auto = true;

  offline = !navigator.onLine;
  @ViewChild('log') log?: ElementRef<HTMLElement>;
  @ViewChild('threadList') threadList?: ElementRef<HTMLElement>;
  @ViewChild('composer') composer?: ElementRef<HTMLTextAreaElement>;
  @ViewChild('paletteInput') paletteInput?: ElementRef<HTMLInputElement>;
  @ViewChild('conversationSearch')
  conversationSearch?: ElementRef<HTMLInputElement>;
  @ViewChild('messageSearch') messageSearch?: ElementRef<HTMLInputElement>;

  private focusDialog(selector: string) {
    this.dialogReturn =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : undefined;
    setTimeout(() => {
      this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus();
    });
  }
  openTools(post: Post) {
    this.focusPost = post;
    this.forwarding = this.reporting = false;
    this.focusDialog('.sheet .dismiss');
  }
  toggleBookmarks() {
    this.bookmarks = !this.bookmarks;
    if (this.bookmarks) this.focusDialog('.sheet .dismiss');
  }
  workspaceMenuX=16;
  workspaceMenuY=66;
  toggleMobileMenu(event?: MouseEvent) {
    if(this.mobileMenu){this.dismissDialog();return;}
    const trigger=event?.currentTarget instanceof HTMLElement?event.currentTarget:document.activeElement;
    const rect=trigger?.getBoundingClientRect();
    this.workspaceMenuX=Math.max(10,Math.min(innerWidth-326,(rect?.right||326)-310));
    this.workspaceMenuY=Math.max(10,Math.min(innerHeight-210,(rect?.bottom||58)+8));
    this.mobileMenu=true;
    this.focusDialog('.mobile-sheet .dismiss');
  }
  trapTab(event: KeyboardEvent) {
    const dialog =
      this.host.nativeElement.querySelector<HTMLElement>('[role="dialog"]:not([inert])');
    if (!dialog || !dialog.getClientRects().length) return;
    const items = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary',
      ),
    ).filter((el) => el.getClientRects().length > 0);
    if (!items.length) return;
    const first = items[0],
      last = items[items.length - 1],
      active = document.activeElement;
    if (event.shiftKey && (!dialog.contains(active) || active === first)) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (!dialog.contains(active) || active === last)
    ) {
      event.preventDefault();
      first.focus();
    }
  }
  @HostListener('window:keydown', ['$event'])
  quickFind(event: KeyboardEvent) {
    if(this.panelOpen){if(event.key==='Tab'&&!document.querySelector('dialog[open]'))this.trapTab(event);return;}
    if (event.key === 'Tab') {
      this.trapTab(event);
      return;
    }
    if (
      !(event.ctrlKey || event.metaKey) ||
      event.altKey ||
      event.key.toLowerCase() !== 'k'
    )
      return;
    if (
      this.focusPost ||
      this.previewText ||
      this.bookmarks ||
      this.picker || this.mediaDialog ||
      this.mobileMenu ||
      this.threadMenu ||
      this.guestAttachmentOpen || (this.info && this.detailDrawer)
    )
      return;
    event.preventDefault();
    if (event.shiftKey) {
      this.openPalette();
      return;
    }
    if (this.active && (this.mobile || !this.compactViewport)) {
      this.searching = true;
      this.info = false;
      setTimeout(() => this.messageSearch?.nativeElement.select());
    } else {
      this.conversationSearch?.nativeElement.select();
    }
  }
  @HostListener('window:offline') lost() {
    this.offline = true;
  }
  @HostListener('window:online') connected() {
    this.offline = false;
  }
  dismissDialog(fromRoute=false) {
    if(this.picker&&this.pickerBusy)return;
    const wasPalette=this.paletteOpen,wasSaved=this.bookmarks;
    const wasPreview = !!this.mediaDialog;
    this.clearRemoteSearch();
    this.paletteOpen = this.mobileMenu = this.bookmarks = this.guestAttachmentOpen = this.picker = false;
    this.mediaDialog=undefined; this.mediaDialogBusy=false;
    this.threadMenu = undefined;
    this.focusPost = undefined;
    this.previewText = '';
    const previous = this.dialogReturn;
    this.dialogReturn = undefined;
    if (previous?.isConnected) previous.focus();
    else if(wasPreview) this.host.nativeElement.querySelector<HTMLElement>('button[aria-controls="conversation-info"]')?.focus();
    if(!fromRoute&&wasPalette)this.setFeatureUrl('',true);
    if(!fromRoute&&wasSaved&&this.route.snapshot.queryParamMap.get('saved')==='1')
      void this.router.navigate([this.demo?'/demo':'/app/chats'], {queryParams:{saved:null},queryParamsHandling:'merge',replaceUrl:true}).catch(()=>{});
  }
  @HostListener('window:keydown.escape',['$event']) close(event?:Event) {
    if(this.panelOpen){if(!event?.defaultPrevented&&!document.querySelector('dialog[open]'))this.closePanel();return;}
    if (
      this.paletteOpen ||
      this.mobileMenu ||
      this.bookmarks ||
      this.focusPost ||
      this.previewText ||
      this.threadMenu ||
      this.guestAttachmentOpen || this.picker || this.mediaDialog
    ) {
      this.dismissDialog();
      return;
    }
    if(this.emoji){this.emoji=false;this.host.nativeElement.querySelector<HTMLElement>('[aria-label="Choose emoji"]')?.focus();return;}
    if (this.info) { this.closeDetails(); return; }
    this.picker = this.emoji = this.searching = false;
    this.find = '';
    this.cancel();
    this.focusPost = this.replying = undefined;
    this.bookmarks = false;
    this.previewText = '';
  }
  @HostListener('document:visibilitychange') visible() {
    if (!document.hidden) this.markRead();
    this.pulse(true);
  }
  get visibleRows() {
    return this.rows.filter(
      (t) =>
        !!t.archived === this.archive &&
        (!this.focusMode || !!t.pin) &&
        (!this.folder || t.folder === this.folder) &&
        this.title(t).toLowerCase().includes(this.term.trim().toLowerCase()) &&
        (this.tab === 'All' ||
          (this.tab === 'Unread' && t.unread) ||
          (this.tab === 'Groups' && t.type === 'group') ||
          (this.tab === 'Channels' && t.type === 'channel')),
    );
  }
  openPalette(fromRoute=false) {
    if(this.focusMode)this.changeFocus(false,true);
    if(!fromRoute)this.setFeatureUrl('find');
    this.clearRemoteSearch();
    this.paletteTerm = '';
    this.paletteCategory = 'All';
    this.paletteOpen = true;
    this.focusDialog('.palette input');
  }
  get paletteThreads() {
    const q = this.paletteTerm.trim().toLowerCase();
    return this.rows
      .filter((t) => this.title(t).toLowerCase().includes(q))
      .slice(0, 12);
  }
  get palettePeople() {
    const q = this.paletteTerm.trim().toLowerCase();
    return q
      ? (this.demo
          ? this.samplePeople
          : [...this.directory.keys()].filter((uid) => uid !== this.me)
        )
          .filter((uid) =>
            (this.name(uid) + ' ' + (this.demo ? this.sampleUsername(uid) : this.directory.get(uid)?.username || ''))
              .toLowerCase()
              .includes(q.replace(/^@/, '')),
          )
          .slice(0, 8)
      : [];
  }
  private clearRemoteSearch(){
    ++this.paletteEpoch;this.paletteRemote.clear();this.paletteRemoteBusy=false;this.paletteRemoteDone=false;
    this.paletteRemoteScanned=this.paletteRemoteFailed=0;
  }
  get canSearchRecent(){
    return !this.demo && !this.offline && !this.paletteRemoteBusy && !this.paletteRemoteDone &&
      this.paletteTerm.trim().length>=2 && !!this.rows.some(t=>!this.active||key(t)!==key(this.active));
  }
  async searchRecentConversations(){
    if(!this.canSearchRecent || this.auth.currentUser?.uid!==this.me)return;
    const epoch=++this.paletteEpoch,activeKey=this.active?key(this.active):'';
    // User opt-in. At most five other membership-scoped queries, 25 posts each.
    // No reads on typing, no media bytes, no subscription, no persistence.
    const threads=[...this.rows].filter(t=>key(t)!==activeKey&&t.members.includes(this.me)).sort((a,b)=>b.time-a.time).slice(0,5);
    this.paletteRemoteBusy=true;
    const results=await Promise.allSettled(threads.map(t=>this.api.recentSearchMessages(t)));
    if(epoch!==this.paletteEpoch||!this.paletteOpen||this.auth.currentUser?.uid!==this.me)return;
    for(let i=0;i<threads.length;i++){
      const result=results[i],tid=key(threads[i]);
      if(result.status==='fulfilled'&&this.rows.some(t=>key(t)===tid&&t.members.includes(this.me))){
        this.paletteRemote.set(tid,result.value);this.paletteRemoteScanned++;
      }else this.paletteRemoteFailed++;
    }
    this.paletteRemoteBusy=false;this.paletteRemoteDone=true;
  }
  private get searchHits():SearchHit[]{
    const hits:SearchHit[]=[];
    for(const t of this.rows){
      const tid=key(t);
      const posts=this.demo?(this.example.get(tid)||[]):this.active&&key(this.active)===tid?this.posts:(this.paletteRemote.get(tid)||[]);
      for(const post of posts)if(!post.isDeleted)hits.push({thread:t,post,key:tid+'_'+post.id});
    }
    return hits.sort((a,b)=>b.post.time-a.post.time);
  }
  get palettePosts(){
    const q=this.paletteTerm.trim().toLowerCase();
    return q?this.searchHits.filter(({post:p})=>(!p.fileName||p.text!==p.fileName)&&p.text.toLowerCase().includes(q)).slice(0,12):[];
  }
  get paletteFiles(){
    const q=this.paletteTerm.trim().toLowerCase();
    return this.searchHits.filter(({post:p})=>p.fileName&&(!q||p.fileName.toLowerCase().includes(q))).slice(0,12);
  }
  get paletteCount() {
    switch (this.paletteCategory) {
      case 'Conversations': return this.paletteThreads.length;
      case 'People': return this.palettePeople.length;
      case 'Messages': return this.palettePosts.length;
      case 'Files': return this.paletteFiles.length;
      default: return this.paletteThreads.length + this.palettePeople.length + this.palettePosts.length +
        (this.paletteTerm.trim() ? this.paletteFiles.length : 0);
    }
  }
  showPaletteCategory(category: string) {
    return this.paletteCategory === 'All' || this.paletteCategory === category;
  }
  highlight(text: string, limit = 180) {
    const q = this.paletteTerm.trim().toLowerCase().replace(/^@/, '');
    if (!q) return [{ text: text.slice(0, limit), match: false }];
    const at = text.toLowerCase().indexOf(q);
    if (at < 0) return [{ text: text.slice(0, limit), match: false }];
    const from = Math.max(0, at - 45), end = Math.min(text.length, from + limit);
    const excerpt = text.slice(from, end), lower = excerpt.toLowerCase();
    const parts: { text: string; match: boolean }[] = [];
    let cursor = 0, next = lower.indexOf(q);
    while (next >= 0) {
      if (next > cursor) parts.push({ text: excerpt.slice(cursor, next), match: false });
      parts.push({ text: excerpt.slice(next, next + q.length), match: true });
      cursor = next + q.length;
      next = lower.indexOf(q, cursor);
    }
    if (cursor < excerpt.length) parts.push({ text: excerpt.slice(cursor), match: false });
    if (from > 0) parts.unshift({ text: '…', match: false });
    if (end < text.length) parts.push({ text: '…', match: false });
    return parts;
  }
  paletteKeys(event: KeyboardEvent) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const items = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.palette [data-search-result]'));
    if (!items.length) return;
    const active = document.activeElement as HTMLElement;
    if (active !== this.paletteInput?.nativeElement && !items.includes(active)) return;
    const index = items.indexOf(active);
    event.preventDefault();
    if (event.key === 'ArrowUp' && index === 0) this.paletteInput?.nativeElement.focus();
    else items[index < 0 ? (event.key === 'ArrowDown' ? 0 : items.length - 1) : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
  }
  /** Archive, folder and focus navigation are mutually coherent. Search/tab
   * filters do not unexpectedly move the current draft; section changes do. */
  openInbox(archived=false,fromRoute=false){
    if(this.sending)return;
    if(this.focusMode)this.changeFocus(false,true);
    this.archive=archived;this.folder=this.term='';this.tab='All';this.focusMode=false;
    this.mobile=this.picker=false;this.reconcileSection();
    if(!fromRoute){
      this.routeArchive=archived;this.routeFeature='';
      void this.router.navigate([this.demo?'/demo':'/app/chats'], {queryParams:{archive:archived?'1':null,feature:null,saved:null,uid:null,room:null,kind:null},queryParamsHandling:'merge',replaceUrl:!archived}).catch(()=>{});
    }
  }
  filterFolder(folder: string) {
    if (this.sending) return;
    this.folderManageOpen=false;this.folderCreateOpen=false;
    this.folder = folder;
    this.mobile = false;
    this.reconcileSection();
  }
  changeFocus(enabled: boolean,fromRoute=false) {
    if(this.sending)return;
    if(enabled&&!this.focusMode){
      const before=!this.active&&this.restoreKey&&this.restoredView?this.restoredView:this.captureView();
      this.focusReturn={...before,focusReturn:undefined,focusMode:false};
      if(this.paletteOpen)this.dismissDialog(true);
      this.focusMode=true;this.archive=false;this.folder=this.term='';this.tab='All';this.mobile=false;
      this.reconcileSection();
    }else if(!enabled&&this.focusMode){
      const previous=this.focusReturn;
      this.focusReturn=undefined;this.focusMode=false;
      if(previous){
        this.restoreView(previous);
        const restored=this.rows.find(t=>key(t)===previous.activeKey);
        if(restored)this.select(restored,previous.mobile,true);
        else if(previous.activeKey&&!this.demo&&this.threadsLoading){this.restoreKey=previous.activeKey;}
        else this.reconcileSection();
      }else{this.archive=false;this.folder=this.term='';this.tab='All';this.mobile=false;this.reconcileSection();}
    }
    if(!fromRoute)this.setFeatureUrl(enabled?'focus':'',!enabled);
  }
  resetFilters() {
    if (this.sending) return;
    if(this.focusMode)this.changeFocus(false);
    this.folder = this.term = '';
    this.tab = 'All';
    this.focusMode = false;
    this.reconcileSection();
  }
  private reconcileSection() {
    if (this.sending) return;
    const active = this.active;
    if (active && !this.visibleRows.some((t) => key(t) === key(active))) {
      this.rememberGuestReply();
      this.flushDraft();
      if (!this.editing) this.drafts.set(key(active), this.draft);
      this.stop?.();
      this.stop = undefined;
      this.resetThread();
      this.active = undefined;
      this.posts = [];
      this.draft = '';
      this.draftEpoch++;
      this.dirty = false;
      this.file = null;
      this.guestSample = null;
      this.editing = this.replying = undefined;
      this.focusPost = undefined;
      this.info = this.emoji = this.searching = this.picker = false;
      this.find = '';
    }
    // Never auto-open a conversation on mobile while browsing a list.
    if (!this.active && !this.compactViewport && this.visibleRows.length) {
      this.select(this.visibleRows[0], false,true);
    }
  }
  override async archiveChat(t: Thread) {
    const previous = !!t.archived;
    await super.archiveChat(t);
    if (this.demo && previous !== !!t.archived) this.reconcileSection();
  }
  override async openSaved(b: {
    kind: 'chats' | 'rooms';
    thread: string;
    message: string;
  }) {
    const t = this.rows.find(
      (row) => row.kind === b.kind && row.id === b.thread,
    );
    if (t) {
      if(this.focusMode)this.changeFocus(false);
      this.archive = !!t.archived;
      this.folder = this.term = '';
      this.tab = 'All';
      this.focusMode = false;
    }
    await super.openSaved(b);
  }
  chooseThread(t: Thread) {
    if (this.sending) return;
    if(this.paletteOpen)this.dismissDialog();
    if(this.focusMode)this.changeFocus(false);
    this.clearRemoteSearch();
    this.paletteOpen = false;
    this.archive = !!t.archived;
    this.focusMode = false;
    this.folder = '';
    this.tab = 'All';
    this.term = '';
    this.select(t);
  }
  chooseLocatedPost(hit:SearchHit){
    if(this.sending)return;
    const t=this.rows.find(row=>key(row)===key(hit.thread));
    if(!t){this.dismissDialog();this.notice='Conversation is no longer available.';return;}
    if(this.active&&key(this.active)===key(t)){void this.choosePost(hit.post);return;}
    this.dismissDialog();this.chooseThread(t);
    if(this.demo)void this.choosePost(hit.post);
    else this.pendingSearchJump={thread:key(t),postId:hit.post.id};
  }
  async choosePost(p: Post) {
    this.dismissDialog();
    this.searching = false;
    this.find = '';
    this.mobile = true;
    // Open the actual loaded message, not a text-only copy that hides media.
    setTimeout(() => {
      const node = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('article[data-message-id]'))
        .find((el) => el.dataset['messageId'] === p.id);
      if (node) {
        node.scrollIntoView({ block: 'center', behavior: 'instant' });
        node.classList.add('search-highlight');
        const action = node.querySelector<HTMLElement>('.more-actions');
        action?.focus({ preventScroll: true });
        setTimeout(() => node.classList.remove('search-highlight'), 1800);
      } else if (this.active) void this.showMessage(this.active, p.id);
    });
  }
  override async forward(t: Thread) {
    if (!this.demo) { await super.forward(t); return; }
    const post = this.focusPost;
    const sample = post && this.guestFiles.get(post.id);
    if (!post || !sample || post.isDeleted) { await super.forward(t); this.sort(); return; }
    if (this.sending) return;
    const rows = this.example.get(key(t)) || [];
    const forwarded: Post = {id:crypto.randomUUID(), text:post.text, senderId:this.me, time:Date.now(),fileName:post.fileName,mimeType:post.mimeType};
    this.guestFiles.set(forwarded.id,sample);
    rows.push(forwarded);
    this.example.set(key(t),rows);
    t.lastId=forwarded.id; t.lastMessage=forwarded.text; t.lastSenderId=this.me; t.time=forwarded.time;
    this.sort();
    this.dismissDialog();
    this.chooseThread(t);
  }
  async setFolder(t: Thread, folder: string) {
    if (!this.folders.includes(folder)) return;
    this.rememberFolder(t.folder||'');this.rememberFolder(folder);
    if (this.demo) {
      t.folder = folder;
      this.reconcileSection();
      return;
    }
    try {
      await this.api.prefer(t, { folder });
    } catch {
      this.notice = 'Could not save this conversation folder.';
    }
  }
  get sharedFiles() {
    return this.posts.filter((p) => p.fileName && !p.isDeleted);
  }
  get sharedLinks() {
    const seen = new Set<string>();
    const matches: { post: Post; url: string }[] = [];
    for (const post of this.posts) {
      if (post.isDeleted) continue;
      for (const url of post.text.match(/https:\/\/[^\s<>()]+/g) || []) {
        if (seen.has(url)) continue;
        seen.add(url); matches.push({ post, url });
      }
    }
    return matches.slice(-8).reverse();
  }
  openSharedLink(post:Post){this.info=false;void this.choosePost(post);}
  openShared(post: Post) {
    this.info = false;
    if (post.fileName && (post.mimeType?.startsWith('image/') || post.mimeType==='application/pdf') && (this.demo || (post.fileId && (post.embedded || !this.smallAttachmentMode)))) { void this.openAttachmentPreview(post); return; }
    void this.choosePost(post);
  }
  scrollState() {
    const e = this.log?.nativeElement;
    if (e)
      this.scrollAway = e.scrollHeight - e.scrollTop - e.clientHeight > 160;
  }
  composerKey(event: KeyboardEvent) {
    if (
      event.key === 'Enter' &&
      !event.isComposing &&
      !event.shiftKey &&
      (this.theme.appearance.enterSend || event.ctrlKey || event.metaKey)
    ) {
      event.preventDefault();
      if (!this.recording) void this.send();
    }
  }
  draftChanged() {
    this.composing();
    if (!this.active || this.editing) return;
    this.drafts.set(key(this.active), this.draft);
    this.dirty = true;
    this.draftEpoch++;
    clearTimeout(this.draftTimer);
    this.draftTimer = setTimeout(() => this.flushDraft(), 900);
  }
  private flushDraft() {
    clearTimeout(this.draftTimer);
    if (
      !this.dirty ||
      !this.active ||
      this.editing ||
      this.demo ||
      this.auth.currentUser?.uid !== this.me
    )
      return;
    const t = this.active,
      value = this.draft;
    this.dirty = false;
    void this.workspaceService.writeDraft(this.me, t, value).catch(() => {
      if (this.active && key(this.active) === key(t))
        this.notice =
          'Draft stays in this inbox session; cloud sync unavailable.';
    });
  }
  insertEmoji(e: string) {
    const c = this.composer?.nativeElement;
    const start = c?.selectionStart ?? this.draft.length,
      end = c?.selectionEnd ?? start;
    const next = this.draft.slice(0, start) + e + this.draft.slice(end);
    if (next.length > 4000) return;
    this.draft = next;
    this.emoji = false;
    this.draftChanged();
    setTimeout(() => {
      c?.focus();
      c?.setSelectionRange(start + e.length, start + e.length);
    });
  }
  dropFile(event: DragEvent) {
    event.preventDefault();
    if (this.demo || this.editing || !this.canSend || this.sending) return;
    const f = event.dataTransfer?.files[0];
    if (f) void this.attach(f);
  }
  get results() {
    return this.find
      ? this.posts.filter((p) =>
          p.text.toLowerCase().includes(this.find.toLowerCase()),
        )
      : this.posts;
  }
  get earlier() {
    return !this.demo && this.posts.length === this.count;
  }
  get canSend() {
    return (
      this.active && !this.active.legacyDirect &&
      (this.active.type !== 'channel' || this.active.admins.includes(this.me))
    );
  }
  get unread() {
    return this.rows
      .filter((t) => t.unread && !t.mute && !t.archived)
      .reduce((n, t) => n + (t.unreadCount || 1), 0);
  }
  get samplePeople() {
    return Object.keys(names).filter((k) => k !== this.me);
  }
  title(t: Thread) {
    return t.peer ? this.name(t.peer) : t.name || 'Group';
  }
  name(id: string) {
    return this.demo
      ? names[id] || 'Member'
      : this.directory.get(id)?.name || 'Member ' + id.slice(0, 5);
  }
  avatar(uid?: string) {
    if (!uid) return '';
    if (this.demo) {
      const n =
        ['dev', 'maya', 'rohan', 'isha', 'tara', 'jay'].indexOf(uid) + 1;
      return n ? 'assets/images/avatars/avatar-' + n + '.png' : '';
    }
    const url = this.directory.get(uid)?.photoURL;
    return url?.startsWith('data:image/jpeg;base64,') ? url : '';
  }
  initials(s: string) {
    return s
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((v) => v[0])
      .join('')
      .toUpperCase();
  }
  day(time: number) {
    const d = new Date(time);
    return d.toDateString() === new Date().toDateString()
      ? 'Today'
      : d.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
  }
  ngOnInit() {
    this.syncViewport();
    window.visualViewport?.addEventListener('resize',this.syncViewport);
    window.visualViewport?.addEventListener('scroll',this.syncViewport);
    this.cleanup.push(()=>{window.visualViewport?.removeEventListener('resize',this.syncViewport);window.visualViewport?.removeEventListener('scroll',this.syncViewport);});
    if (this.demo) {
      const session = this.guest;
      this.example = session.posts;
      this.rows = session.threads;
      this.drafts = session.drafts;
      this.guestFiles = session.files;
      this.savedList = session.saved;
      this.showBadge = session.shieldPrefs.notifyMessages;
      this.customFolderOrder=session.folderOrder;
      const view=session.view;
      this.restoreView(view);
      const selected = this.rows.find(t => key(t) === view.activeKey);
      // Restoring the last open thread never marks a different unread thread read.
      if (selected) this.select(selected,view.mobile);
      else if (this.visibleRows.length && !view.activeKey) this.select(this.visibleRows[0],false);
      const guestParams=this.route.queryParamMap.subscribe(q=>{
        const archive=q.get('archive')==='1';
        if(archive!==this.routeArchive){this.routeArchive=archive;this.openInbox(archive,true);}
        const feature=q.get('feature')==='find'?'find':q.get('feature')==='focus'?'focus':'';
        this.routeFeature=feature;
        if(this.focusMode&&feature!=='focus')this.changeFocus(false,true);
        if(this.paletteOpen&&feature!=='find')this.dismissDialog(true);
        if(feature==='focus'&&!this.focusMode)this.changeFocus(true,true);
        if(feature==='find'&&!this.paletteOpen&&!this.panelOpen)this.openPalette(true);
      });
      this.cleanup.push(()=>guestParams.unsubscribe());
      return;
    }
    this.guest.reset();
    const local=this.inboxSession.activate(this.me,this.auth);
    this.customFolderOrder=local.folderOrder;
    const q0=this.route.snapshot.queryParamMap;
    // Direct settings/profile links must not auto-read another conversation.
    if(this.route.firstChild?.snapshot.routeConfig?.path!=='chats')this.auto=false;
    const explicit=['uid','room'].some(k=>q0.has(k));
    if(local.view&&!explicit){
      // Focus is URL-owned. Returning to the bare inbox restores the normal
      // workspace, not a stale focus mode captured on a settings transition.
      const prior=local.view.focusMode?(q0.get('feature')==='focus'?local.view:local.view.focusReturn||{...local.view,focusMode:false,folder:'',term:'',tab:'All'}):local.view;
      this.restoreView(prior);this.restoreKey=prior.activeKey;
    }
    this.cleanup.push(
      onAuthStateChanged(this.auth, (user) => {
        if (!user || user.uid !== this.me) {
          this.clearRemoteSearch();this.pendingSearchJump=undefined;
          this.posts = [];
          this.rows = [];
          this.active = undefined;
          this.drafts.clear();
          this.router.navigateByUrl('/login');
        }
      }),
    );
    const fail = () =>
      (this.notice =
        'Could not load your inbox. Check your connection and Firestore permissions.');
    const prefs = this.settings.getSettings(this.me).subscribe({
      next: (v: any) => {
        if (
          this.active &&
          (this.allowStatus || this.allowRead) &&
          !v?.showOnlineStatus &&
          v?.readReceipts === false
        )
          void this.api.clearSignal(this.active, this.me).catch(() => {});
        this.showBadge = v?.notifyMessages !== false;
        this.allowStatus = !!v?.showOnlineStatus;
        this.allowRead = v?.readReceipts !== false;
        if (this.active) this.pulse(true);
      },
      error: fail,
    });
    this.cleanup.push(() => prefs.unsubscribe());
    this.cleanup.push(this.api.saved((items) => (this.savedList = items)));
    this.retryDirectory();
    const params = this.route.queryParamMap.subscribe((q) => {
      const peer=q.get('uid')||'',room=q.get('room')||'',kind=q.get('kind');
      const signature=[peer,room,kind||''].join('|');
      if(signature!==this.routeTargetSignature){
        this.routeTargetSignature=signature;clearTimeout(this.routeTargetTimer);
        this.target=peer?this.api.getChatId(this.me,peer):room;
        this.targetKind=peer?'chats':kind==='chats'||kind==='rooms'?kind:'';
        if(this.target&&!/^[a-zA-Z0-9_-]{1,128}$/.test(this.target))this.target='';
        if(this.target&&this.active?.id===this.target&&(!this.targetKind||this.active.kind===this.targetKind)){this.target='';this.targetKind='';}
        if(this.target){
          this.restoreKey='';this.pendingScroll=undefined;
          const pending=this.target;
          this.routeTargetTimer=setTimeout(()=>{
            if(this.target!==pending)return;
            this.target='';this.targetKind='';this.notice='That conversation could not be opened. It may be unavailable or you may no longer be a member.';this.refresh();
          },10000);
        }
      }
      const archiveQuery=q.get('archive')==='1';
      if(archiveQuery!==this.routeArchive){this.routeArchive=archiveQuery;this.openInbox(archiveQuery,true);}
      const savedQuery=q.get('saved')==='1';
      if(savedQuery&&!this.routeSaved)this.bookmarks=true;
      else if(!savedQuery&&this.routeSaved&&this.bookmarks)this.dismissDialog(true);
      this.routeSaved=savedQuery;
      const nextFeature=q.get('feature')==='focus'?'focus':q.get('feature')==='find'?'find':'';
      this.routeFeature=nextFeature;
      if(this.focusMode&&nextFeature!=='focus')this.changeFocus(false,true);
      if(this.paletteOpen&&nextFeature!=='find')this.dismissDialog(true);
      if(nextFeature==='focus'&&!this.focusMode)this.changeFocus(true,true);
      if(nextFeature==='find'&&!this.paletteOpen&&!this.panelOpen)this.openPalette(true);
      this.refresh();
    });
    this.cleanup.push(
      () => {this.directoryStop?.();clearTimeout(this.directoryTimer);},
      () => params.unsubscribe(),
      this.api.preferences((p) => {
        this.prefs = p;
        this.prefsReady=true;
        this.refresh();
      }, () => {this.prefsReady=true; this.refresh(); fail();}),
    );
    this.retryInbox();
    this.cleanup.push(()=>{clearTimeout(this.feedTimer);this.feedStops.forEach(stop=>stop());this.feedStops=[];});
  }
  private refresh() {
    this.rows = [...this.lists.chats, ...this.lists.rooms].map((t) => {
      const p = this.prefs.get(key(t));
      return {
        ...t,
        archived: p?.archive ?? t.archived ?? false,
        folder: p?.folder || '',
        unreadCount:Math.max(0,(t.sequence||0)-(p?.readSeq||0))||(p?.read instanceof Timestamp&&p.read.toMillis()>=t.time?0:t.legacyUnreadCount||0),
        pin: p?.pin ?? t.pin,
        mute: p?.mute ?? t.mute,
        unread:
          t.lastSenderId !== this.me &&
          (p?.read instanceof Timestamp
            ? p.read.toMillis() < t.time
            : t.sequence ? Math.max(0,t.sequence-(p?.readSeq||0))>0 : t.legacyUnreadCount!==undefined ? t.legacyUnreadCount>0 : !!(t.lastSenderId || t.unread)),
      };
    });
    this.sort();
    for(const tid of this.paletteRemote.keys())if(!this.rows.some(t=>key(t)===tid&&t.members.includes(this.me)))this.paletteRemote.delete(tid);
    const target=this.rows.find(t=>t.id===this.target&&(!this.targetKind||t.kind===this.targetKind));
    if(target&&this.prefsReady){
      this.target='';this.targetKind='';clearTimeout(this.routeTargetTimer);
      if(!this.focusMode||target.pin){
        this.archive=!!target.archived;this.folder=this.term='';this.tab='All';
        this.select(target,true,true);
      }
      return;
    }
    if(this.restoreKey && !this.active && !this.target){
      if(this.threadKinds.size<2||!this.prefsReady)return;
      const restored=this.rows.find(t=>key(t)===this.restoreKey);
      this.restoreKey='';
      if(restored&&!!restored.archived===this.archive&&(!this.folder||restored.folder===this.folder)&&(!this.focusMode||restored.pin)){
        this.select(restored,this.restoredView?.mobile??false,true);
        setTimeout(()=>{if(this.threadList)this.threadList.nativeElement.scrollTop=this.restoredView?.listScroll||0;},0);
        return;
      }
      this.pendingScroll=undefined;
    }
    if (this.active) {
      const previous = this.active;
      this.active = this.rows.find((t) => key(t) === key(previous));
      if (!this.active) {
        this.pendingSearchJump=undefined;
        this.stop?.();
        this.resetThread();
        this.posts = [];
        this.mobile = false;
        this.drafts.delete(key(previous));
        this.draft = '';
        this.cancel();
        this.file = null;
        this.info = false;
        return;
      }
      // Preferences can change the active thread’s section asynchronously.
      if (
        !!this.active.archived !== this.archive ||
        (this.folder && this.active.folder !== this.folder) ||
        (this.focusMode && !this.active.pin)
      ) {
        this.reconcileSection();
        return;
      }
      if (this.active.time !== previous.time) {
        this.markRead();
        this.pulse(true);
      }
    } else if (
      this.rows.length &&
      this.prefsReady && !this.threadsLoading &&
      this.auto &&
      !this.pickerBusy &&
      !this.target &&
      !this.compactViewport
    ) {
      const first = this.visibleRows[0];
      if (first) this.select(first, false,true);
    }
  }
  private sort() {
    this.rows.sort(
      (a, b) => Number(!!b.pin) - Number(!!a.pin) || b.time - a.time,
    );
  }
  select(t: Thread, mobile = true,fromRoute=false) {
    if (this.sending) return;
    if(!fromRoute)this.syncSelectedUrl(t);
    this.pendingSearchJump=undefined;
    this.attachmentSequence++;
    this.rememberGuestReply();
    this.flushDraft();
    this.dirty = false;
    this.draftEpoch++;
    this.scrollAway = false;
    if (this.active && !this.editing)
      this.drafts.set(key(this.active), this.draft);
    this.stop?.();
    const sameThread = this.active && key(this.active) === key(t);
    this.active = t;
    this.mobile = mobile;
    this.auto = false;
    if (!sameThread) this.posts = this.demo ? (this.example.get(key(t)) || []) : [];
    this.count = 50;
    this.info = this.picker = this.searching = this.emoji = false;
    this.mediaDialog=undefined; this.mediaDialogBusy=false;
    this.find = this.notice = '';
    this.file = null;
    this.guestSample = this.demo ? this.guest.pending.get(key(t)) ?? null : null;
    this.editing = undefined;
    this.draft = this.drafts.get(key(t)) || '';
    if (!this.demo && !this.drafts.has(key(t))) {
      const rev = this.draftEpoch;
      void this.workspaceService
        .readDraft(this.me, t)
        .then((value) => {
          if (
            this.active &&
            key(this.active) === key(t) &&
            rev === this.draftEpoch &&
            !this.editing
          ) {
            this.draft = value;
            this.drafts.set(key(t), value);
          }
        })
        .catch(() => {});
    }
    this.watch(t);
    this.listen(t);
    if (this.demo) this.replying = this.posts.find(p => p.id === this.guest.replies.get(key(t)) && !p.isDeleted);
    this.markRead();
  }
  private rememberGuestReply() {
    if (!this.demo || !this.active) return;
    if (this.replying) this.guest.replies.set(key(this.active),this.replying.id);
    else this.guest.replies.delete(key(this.active));
  }
  private markArrival(id: string) {
    this.arriving.add(id);
    const timer = setTimeout(() => { this.arriving.delete(id); this.arrivalTimers.delete(timer); },400);
    this.arrivalTimers.add(timer);
  }
  retryHistory(){
    if(this.active&&!this.demo&&!this.sending&&this.auth.currentUser?.uid===this.me){this.notice='';this.listen(this.active);}
  }
  private listen(t: Thread, older = false) {
    const epoch=++this.historyEpoch;
    this.historyUnavailable = false;
    if (this.demo) {
      this.posts = this.example.get(key(t)) || [];
      this.bottom();
      this.restoreMessageScroll(t);
      return;
    }
    this.stop?.();
    this.loading = true;
    let firstSnapshot = true;
    const before = this.log?.nativeElement.scrollHeight || 0;
    this.stop = this.api.messages(
      t,
      this.count,
      (posts) => {
        if(epoch!==this.historyEpoch||this.auth.currentUser?.uid!==this.me||!this.active||key(this.active)!==key(t))return;
        const end = this.log?.nativeElement;
        const scroll =
          this.loading ||
          !end ||
          end.scrollHeight - end.scrollTop - end.clientHeight < 130;
        if (!firstSnapshot && !older) {
          const previous = new Set(this.posts.map(p=>p.id));
          for (const post of posts) if (!previous.has(post.id)) this.markArrival(post.id);
        }
        firstSnapshot = false;
        this.posts = posts;
        this.historyUnavailable = false;
        this.loading = false;
        const jump=this.pendingSearchJump;
        if(jump&&jump.thread===key(t)){
          this.pendingSearchJump=undefined;
          const target=posts.find(p=>p.id===jump.postId&&!p.isDeleted);
          if(target){void this.choosePost(target);return;}
          this.notice='This result is no longer in the loaded conversation history.';
        }
        if (older) {
          older = false;
          setTimeout(() => {
            if (end) end.scrollTop = end.scrollHeight - before;
          }, 0);
        } else if (scroll) this.bottom();
        this.restoreMessageScroll(t);
      },
      () => {
        if(epoch!==this.historyEpoch||this.auth.currentUser?.uid!==this.me||!this.active||key(this.active)!==key(t))return;
        this.pendingSearchJump=undefined;
        this.posts = [];
        this.historyUnavailable = true;
        this.loading = false;
        this.notice = 'This conversation is unavailable.';
      },
    );
  }
  more() {
    if (this.active) {
      this.count += 50;
      this.listen(this.active, true);
    }
  }
  bottom() {
    setTimeout(() => {
      const log = this.log?.nativeElement;
      if (log) log.scrollTop = log.scrollHeight;
      this.scrollAway = false;
    }, 0);
  }
  private markRead() {
    const t = this.active;
    if (
      !t ||
      !t.unread ||
      !this.conversationVisible
    )
      return;
    if (this.demo) t.unread = false;
    else
      this.api
        .prefer(t, {
          read: Timestamp.fromMillis(t.time),
          readSeq: t.sequence || 0,
        })
        .catch(() => (this.notice = 'Could not save read status.'));
  }
  async toggle(t: Thread, field: 'pin' | 'mute') {
    if (this.demo) {
      t[field] = !t[field];
      this.sort();
      if(field==='pin'&&this.focusMode)this.reconcileSection();
      return;
    }
    try {
      await this.api.prefer(t, { [field]: !t[field] });
    } catch {
      this.notice = 'Could not save the preference.';
    }
  }
  async openCurrentDirect(t:Thread){
    if(this.demo||!t.legacyDirect||!t.peer||this.auth.currentUser?.uid!==this.me)return;
    const peer=t.peer;
    try{
      await this.api.ensureChat(this.api.getChatId(this.me,peer),[this.me,peer]);
      if(this.auth.currentUser?.uid!==this.me)return;
      await this.router.navigate(['/app/chats'],{queryParams:{uid:peer}});
    }catch{this.notice='Could not open the current direct conversation. Access may be restricted.';}
  }
  async start(uid: string) {
    if(!this.demo){
      if(this.pickerBusy||uid===this.me||!this.directory.has(uid)||this.auth.currentUser?.uid!==this.me)return;
      this.pickerBusy=true;this.pickerError='';
      try{
        await this.api.ensureChat(this.api.getChatId(this.me,uid),[this.me,uid]);
        if(this.auth.currentUser?.uid!==this.me)return;
        this.pickerBusy=false;this.dismissDialog();
        await this.router.navigate(['/app/chats'],{queryParams:{uid}});
      }catch{this.pickerError='Could not open this conversation. Access may be restricted.';}
      finally{this.pickerBusy=false;}
      return;
    }
    let t = this.rows.find((v) => v.peer === uid);
    if (!t) {
      t = {
        id: uid,
        kind: 'chats',
        type: 'dm',
        peer: uid,
        members: [this.me, uid],
        admins: [],
        name: names[uid],
        time: Date.now(),
        lastMessage: '',
        lastSenderId: '',
      };
      this.rows.unshift(t);
      this.sort();
    }
    this.dismissDialog(); this.chooseThread(t);
  }
  async choose(input: HTMLInputElement) {
    const f = input.files?.[0];
    input.value = '';
    if (f) await this.attach(f);
  }
  private async attach(f: File) {
    if (this.demo || this.sending || this.editing || this.recording || this.requestingMic || this.processingRecording || !this.active) return;
    const t = key(this.active), sequence = ++this.attachmentSequence;
    this.clearRasterOffer();
    const valid = await validateFile(f).catch(() => false);
    if (!this.active || key(this.active) !== t || sequence !== this.attachmentSequence || this.sending) return;
    if (valid) this.file = f;
    if(rasterEligible(f))this.rasterSource=f;
    this.notice = valid || !!this.rasterSource
      ? ''
      : 'Select a valid image, PDF, MP4, WebM or audio file up to ' +
        this.mediaLimit +
        '.';
  }
  clearAttachment() {
    this.attachmentSequence++;
    this.file = null;
  }
  cancel() {
    if (this.editing) {
      this.draft = this.active ? this.drafts.get(key(this.active)) || '' : '';
      this.editing = undefined;
    }
  }
  edit(p: Post) {
    if(this.active?.legacyDirect)return;
    this.attachmentSequence++;
    this.stopRecording(true);
    this.flushDraft();
    if (!this.editing) this.drafts.set(key(this.active!), this.draft);
    this.replying = undefined;
    this.editing = p;
    this.file = null;
    this.clearGuestSample();
    this.draft = p.text;
    this.composer?.nativeElement.focus();
  }
  private preview(t: Thread, p: Post) {
    if (t.lastId === p.id) t.lastMessage = p.text;
  }
  async remove(p: Post) {
    if(this.active?.legacyDirect)return;
    if (this.sending || !confirm('Delete this message for everyone?')) return;
    const t = this.active!;
    this.sending = true;
    try {
      if (this.demo) {
        p.isDeleted = true;
        p.text = 'Message deleted';
        p.edited = false;
        this.preview(t, p);
      } else await this.api.revise(t, p, null);
      if (this.editing?.id === p.id) this.cancel();
    } catch (e: any) {
      this.notice =
        e?.message === 'cleanup'
          ? 'Message removed. The attachment may still be stored.'
          : 'Could not delete this message.';
    } finally {
      this.sending = false;
    }
  }
  async send() {
    const t = this.active,
      text = this.draft.trim() || this.file?.name || (this.demo && this.guestSample ? this.guestSampleName(this.guestSample) : '');
    if (!t || !this.canSend || this.historyUnavailable || !text || text.length > 4000 || this.sending || this.recording || this.requestingMic || this.processingRecording)
      return;
    if (!this.demo && (this.offline || !navigator.onLine)) {
      this.notice = 'You are offline. Your draft and selected attachment remain. Reconnect, then try Send again.';
      return;
    }
    this.sending = true;
    this.notice = '';
    this.emoji = false;
    try {
      if (this.editing) {
        if (this.demo) {
          this.editing.text = text;
          this.editing.edited = true;
          this.preview(t, this.editing);
        } else await this.api.revise(t, this.editing, text);
        this.cancel();
      } else {
        if (this.demo) {
          const post: Post = {
            id: crypto.randomUUID(),
            ...(this.guestSample ? {fileName: this.guestSampleName(this.guestSample), mimeType: this.guestSample === 'image' ? 'image/svg+xml' : 'application/pdf'} : {}),
            replyTo: this.replying?.id,
            text,
            senderId: this.me,
            time: Date.now(),
          };
          if (this.guestSample) this.guestFiles.set(post.id, this.guestSample);
          this.clearGuestSample();
          this.posts.push(post);
          this.markArrival(post.id);
          this.example.set(key(t), this.posts);
          t.lastId = post.id;
          t.lastSenderId = this.me;
          t.time = post.time;
          this.preview(t, post);
          this.sort();
        } else {
          const file = this.file;
          const controller = file ? new AbortController() : undefined;
          this.transferController = controller;
          await this.api.send(t, text, file, this.replying?.id, controller ? {
            signal: controller.signal,
            update: (stage, progress) => { this.transferStage = stage; this.transferProgress = progress ?? 0; }
          } : undefined);
        }
        this.replying = undefined;
        if (this.demo) this.guest.replies.delete(key(t));
        this.draft = '';
        this.drafts.delete(key(t));
        clearTimeout(this.draftTimer);
        this.dirty = false;
        this.draftEpoch++;
        if (!this.demo)
          void this.workspaceService.writeDraft(this.me, t, '').catch(() => {});
        this.file = null;
      }
      this.find = '';
      this.searching = false;
      this.bottom();
    } catch (error) {
      this.notice = error instanceof Error && error.message === 'attachment-cleanup'
        ? 'Could not send. The draft and attachment remain here. A storage cleanup could not be confirmed; please try again later.'
        : this.transferController?.signal.aborted
        ? 'Attachment canceled before sending. It is still attached; send again or remove it.'
        : 'Could not send. Your draft and selected attachment remain. Check your connection or permissions, then try Send again.';
    } finally {
      this.transferController = undefined;
      this.transferStage = '';
      this.transferProgress = 0;
      this.sending = false;
      setTimeout(() => this.composer?.nativeElement.focus());
    }
  }
  async download(post: Post) {
    try {
      const blob = await this.api.download(this.active!, post);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(
        new Blob([blob], { type: 'application/octet-stream' }),
      );
      a.download =
        (post.fileName || 'attachment')
          .replace(/\.[^.]+$/, '')
          .replace(/[^a-zA-Z0-9_-]/g, '_') + (types[post.mimeType!] || '.bin');
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      this.notice = 'Attachment unavailable. Check your storage access.';
    }
  }
  switchTheme() {
    this.theme.setMode(this.theme.getMode() === 'dark' ? 'light' : 'dark');
  }
  async logout() {
    if (!this.demo) {
      this.flushDraft();
      await this.push.disconnect();
      await signOut(this.auth);
    } else {
      this.guestExited = true;
      this.guest.reset();
    }
    await this.router.navigateByUrl('/login');
  }
  ngOnDestroy() {
    const finalView=this.captureView();
    if(!this.demo&&this.auth.currentUser?.uid===this.me)this.inboxSession.remember(this.me,finalView);
    this.clearRemoteSearch();
    this.pendingSearchJump=undefined;
    this.cancelTransfer();
    this.finishResize(undefined, false);
    this.flushDraft();
    clearTimeout(this.draftTimer);clearTimeout(this.routeTargetTimer);
    this.live = false;
    this.historyEpoch++;
    if (!this.guestExited) this.rememberGuestReply();
    for (const timer of this.arrivalTimers) clearTimeout(timer);
    this.arrivalTimers.clear();
    this.resetThread();
    this.stop?.();
    this.cleanup.forEach((stop) => stop());
    if (this.demo) {
      if (!this.guestExited) {
        if (this.active && !this.editing) this.drafts.set(key(this.active),this.draft);
        this.guest.saved = this.savedList;
        this.guest.view = finalView;
      }
    } else this.drafts.clear();
    this.file = null;
  }
}
