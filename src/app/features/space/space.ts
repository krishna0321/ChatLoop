import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Icon } from '../chats/icon';
import {
  PrivateWorkspaceService,
  SpaceItem,
  SpaceKind,
} from '../../core/services/private-workspace.service';
@Component({
  selector: 'cl-space',
  imports: [RouterLink, FormsModule, Icon],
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
  loadError = false;
  items: SpaceItem[] = [];
  editing: SpaceItem = {
    id: '',
    kind: 'note',
    title: '',
    body: '',
    done: false,
  };
  filter = 'all';
  kinds = ['all', 'note', 'link', 'checklist'];
  term = '';
  busy = false;
  loading = true;
  notice = '';
  get visible() {
    const q = this.term.toLowerCase().trim();
    return this.items.filter(
      (i) =>
        (this.filter === 'all' || i.kind === this.filter) &&
        (!q || (i.title + ' ' + i.body).toLowerCase().includes(q)),
    );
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
  safeLink(s: string) {
    try {
      const u = new URL(s);
      return (
        u.protocol === 'https:' &&
        !u.username &&
        !u.password &&
        s.length <= 2000
      );
    } catch {
      return false;
    }
  }
  editItem(item: SpaceItem) {
    this.editing = { ...item }; this.notice = '';
    setTimeout(() => document.querySelector<HTMLInputElement>('.editor input[name=title]')?.focus());
  }
  reset() {
    this.editing = { id: '', kind: 'note', title: '', body: '', done: false };
  }
  async save() {
    if (this.busy || !this.editing.title.trim()) return;
    if (this.editing.kind === 'link' && !this.safeLink(this.editing.body)) {
      this.notice = 'Enter a valid HTTPS link without credentials.';
      return;
    }
    this.busy = true;
    try {
      await this.service.save(this.uid, this.editing);
      this.reset();
      this.notice = 'Saved to your private workspace.';
    } catch {
      this.notice = 'Could not save the item. Your input remains here.';
    } finally {
      this.busy = false;
    }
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
