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
  template: ` <main class="space-shell">
    <header>
      <a routerLink="/app/chats"><cl-icon name="ChevronLeft" /> Inbox</a
      ><a routerLink="/app/studio"><cl-icon name="Settings" /> LoopStudio</a>
    </header>
    <div class="space-title">
      <div>
        <h1>LoopSpace</h1>
        <p>Your private notes, links, checklists and saved conversations.</p>
      </div>
      <a
        class="secondary"
        routerLink="/app/chats"
        [queryParams]="{ saved: '1' }"
        ><cl-icon name="Bookmark" /> Saved messages</a
      >
    </div>
    <div class="space-grid">
      <section class="glass-panel editor">
        <h2>{{ editing.id ? 'Edit item' : 'Create item' }}</h2>
        <form (ngSubmit)="save()" ngNativeValidate>
          <label
            >Type<select name="kind" [(ngModel)]="editing.kind">
              <option value="note">Note</option>
              <option value="link">Link</option>
              <option value="checklist">Checklist item</option>
            </select></label
          ><label
            >Title<input
              name="title"
              [(ngModel)]="editing.title"
              maxlength="100"
              required
              placeholder="Something worth keeping" /></label
          ><label
            >{{ editing.kind === 'link' ? 'HTTPS URL' : 'Details'
            }}<textarea
              name="body"
              [(ngModel)]="editing.body"
              maxlength="4000"
              rows="5"
              [required]="editing.kind === 'link'"
              [placeholder]="
                editing.kind === 'link' ? 'https://example.com' : 'Write here…'
              "
            ></textarea>
          </label>
          @if (editing.kind === 'checklist') {
            <label class="check"
              ><input type="checkbox" name="done" [(ngModel)]="editing.done" />
              Completed</label
            >
          }
          <div class="actions">
            <button class="primary" [disabled]="busy || !editing.title.trim()">
              Save item
            </button>
            @if (editing.id) {
              <button type="button" (click)="reset()">Cancel</button>
            }
          </div>
        </form>
        @if (notice) {
          <p role="status">{{ notice }}</p>
        }
      </section>
      <section class="glass-panel library">
        <h2>Your collection</h2>
        <label class="search"
          ><cl-icon name="Search" /><input
            aria-label="Search LoopSpace"
            placeholder="Search your items"
            [(ngModel)]="term"
        /></label>
        <div class="filters">
          @for (kind of kinds; track kind) {
            <button
              [attr.aria-pressed]="filter === kind"
              (click)="filter = kind"
            >
              {{ kind }}
            </button>
          }
        </div>
        @if (loading) {
          <p role="status">Loading your workspace…</p>
        }
        @for (item of visible; track item.id) {
          <article>
            <div class="item-top">
              <span class="kind"
                ><cl-icon
                  [name]="
                    item.kind === 'link'
                      ? 'ArrowUpRight'
                      : item.kind === 'checklist'
                        ? 'CheckCheck'
                        : 'FileText'
                  "
                />{{ item.kind }}</span
              ><button
                aria-label="Edit item"
                (click)="editing = { ...item }; notice = ''"
              >
                <cl-icon name="Pencil" /></button
              ><button aria-label="Delete item" (click)="remove(item)">
                <cl-icon name="Trash2" />
              </button>
            </div>
            <h3 [class.done]="item.done">{{ item.title }}</h3>
            @if (item.kind === 'link' && safeLink(item.body)) {
              <a [href]="item.body" target="_blank" rel="noopener noreferrer">{{
                item.body
              }}</a>
            } @else {
              <p>{{ item.body }}</p>
            }
            @if (item.kind === 'checklist') {
              <label class="check"
                ><input
                  type="checkbox"
                  [checked]="item.done"
                  (change)="toggle(item)"
                />
                {{ item.done ? 'Completed' : 'Mark complete' }}</label
              >
            }
          </article>
        } @empty {
          @if (!loading) {
            <div class="empty">
              <cl-icon name="Bookmark" /><b>{{
                term ? 'Nothing matches your search' : 'Nothing saved here yet'
              }}</b>
              <p>Save a note or checklist to make this space yours.</p>
            </div>
          }
        }
      </section>
    </div>
  </main>`,
})
export class Space implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private router = inject(Router);
  private service = inject(PrivateWorkspaceService);
  uid = this.auth.currentUser!.uid;
  private stops: (() => void)[] = [];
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
          this.loading = false;
        },
        () => {
          this.notice =
            'Could not load your private workspace. Check the connection and rules.';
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
