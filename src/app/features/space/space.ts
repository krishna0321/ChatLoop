import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Icon } from '../chats/icon';
import { SettingsNavigation } from '../settings/settings-navigation';
import { Segmented } from '../../ui/segmented';
import { editorKinds, newItem, linkHost, openWorkspaceEditor, closeWorkspaceEditor, isSafeWorkspaceLink, validateSpaceItem, normalizedSpaceItem, orderSpaceItems, checklistTasks, toggledChecklistTask, workspaceViewFor } from './workspace-view';
import {
  PrivateWorkspaceService,
  SpaceItem,
  SpaceKind,
} from '../../core/services/private-workspace.service';
@Component({
  selector: 'cl-space',
  imports: [RouterLink, FormsModule, Icon, SettingsNavigation, Segmented],
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './space.css',
  templateUrl: './space.html',
})
export class Space implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private router = inject(Router);
  private service = inject(PrivateWorkspaceService);
  uid = this.auth.currentUser!.uid;
  private stops: (() => void)[] = [];
  readonly review = false;
  @ViewChild('editorDialog') editorDialog?: ElementRef<HTMLDialogElement>;
  readonly editorKinds = editorKinds;
  linkHost = linkHost;
  get noteCount(){return this.items.filter(i=>i.kind==='note').length;}
  get linkCount(){return this.items.filter(i=>i.kind==='link').length;}
  get checklistCount(){return this.items.filter(i=>i.kind==='checklist').length;}
  get completeCount(){return this.items.filter(i=>i.kind==='checklist'&&i.done).length;}
  get checklistProgress(){return this.checklistCount?Math.round(this.completeCount/this.checklistCount*100):0;}
  openEditor(kind: SpaceKind = 'note') {
    this.editing = newItem(kind); this.notice = '';
    openWorkspaceEditor(this.editorDialog?.nativeElement);
  }
  closeEditor() {
    if (!this.busy) closeWorkspaceEditor(this.editorDialog?.nativeElement);
  }
  onEditorCancel(event: Event) { event.preventDefault(); this.closeEditor(); }
  onEditorClosed() { this.reset(); }

  loadError = false;
  items: SpaceItem[] = [];
  editing: SpaceItem = {
    id: '',
    kind: 'note',
    title: '',
    body: '',
    done: false,
  };
  private viewState = workspaceViewFor(this.auth.currentUser!);
  get filter(){return this.viewState.filter;} set filter(value:string){this.viewState.filter=value;}
  get sortOrder(){return this.viewState.sortOrder;} set sortOrder(value:string){this.viewState.sortOrder=value;}
  get viewMode(){return this.viewState.viewMode;} set viewMode(value:string){this.viewState.viewMode=value;}
  get term(){return this.viewState.term;} set term(value:string){this.viewState.term=value;}
  kinds = ['all', 'note', 'link', 'checklist'];
  checklistTasks=checklistTasks;
  busy = false;
  loading = true;
  notice = '';
  get visible() {
    const q = this.term.toLowerCase().trim();
    return orderSpaceItems(this.items.filter(
      (i) =>
        (this.filter === 'all' || i.kind === this.filter) &&
        (!q || (i.title + ' ' + i.body).toLowerCase().includes(q)),
    ), this.sortOrder);
  }
  ngOnInit() {
    this.stops.push(
      onAuthStateChanged(this.auth, (u) => {
        if (u?.uid !== this.uid) {
          this.items = [];
          this.reset();
          void this.router.navigateByUrl('/login');
        }
      }),
    );
    this.stops.push(
      this.service.watch(
        this.uid,
        (i) => {
          this.items = i;
          this.loadError = false;
          this.loading = false;
        },
        () => {
          this.loadError = true;
          this.loading = false;
        },
      ),
    );
  }
  ngOnDestroy() {
    this.stops.forEach((s) => s());
    this.items = [];
  }
  safeLink = isSafeWorkspaceLink;
  editItem(item: SpaceItem) {
    this.editing = { ...item }; this.notice = '';
    openWorkspaceEditor(this.editorDialog?.nativeElement);
  }
  reset() {
    this.editing = { id: '', kind: 'note', title: '', body: '', done: false };
  }
  async save() {
    if (this.busy) return;
    const error = validateSpaceItem(this.editing);
    if (error) { this.notice = error; return; }
    this.busy = true;
    try {
      await this.service.save(this.uid, normalizedSpaceItem(this.editing));
      closeWorkspaceEditor(this.editorDialog?.nativeElement);
      this.notice = 'Saved to your private workspace.';
    } catch {
      this.notice = 'Could not save the item. Your input remains here.';
    } finally {
      this.busy = false;
    }
  }
  async toggleTask(item:SpaceItem,index:number,event:Event){
    const next=toggledChecklistTask(item,index);
    if(!next||this.busy)return;
    this.busy=true;
    try{await this.service.save(this.uid,next);}
    catch{(event.target as HTMLInputElement).checked=checklistTasks(item)[index].done;this.notice='Could not update checklist task.';}
    finally{this.busy=false;}
  }
  async toggle(i: SpaceItem) {
    try {
      await this.service.save(this.uid, { ...i, done: !i.done });
    } catch {
      this.notice = 'Could not update checklist.';
    }
  }
  async remove(i: SpaceItem) {
    if (!confirm('Remove this item from LoopSpace?')) return;
    try {
      await this.service.remove(this.uid, i.id);
      if (this.editing.id === i.id) this.reset();
    } catch {
      this.notice = 'Could not remove this item.';
    }
  }
}
