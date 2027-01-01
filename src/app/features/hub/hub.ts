import { ChangeDetectorRef } from '@angular/core';
import {
  Component,
  inject,
  ChangeDetectionStrategy,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Auth } from '@angular/fire/auth';
import { Firestore } from '@angular/fire/firestore';
import {
  onAuthStateChanged,
  deleteUser,
  signOut,
  GoogleAuthProvider,
  GithubAuthProvider,
  sendEmailVerification,
  linkWithPopup,
  reauthenticateWithPopup,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from 'firebase/auth';
import {
  doc,
  collection,
  query,
  where,
  onSnapshot,
  getDoc,
  setDoc,
  deleteDoc,
  updateDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { UserService, AppUser } from '../../core/services/user.service';
import { ChatService } from '../../core/services/chat.service';
import { RoomService, RoomType } from '../../core/services/room.service';
import { ImageUploadService } from '../../core/services/image-upload.service';
import { ThemeService } from '../../core/services/theme.service';
import { Icon } from '../chats/icon';
import { SettingsNavigation } from '../settings/settings-navigation';
import { SettingsSwitch } from '../settings/settings-switch';
import { Studio } from '../studio/studio';
import { features } from '../../features-config';
import { environment } from '../../../environments/environment';
import { PrivateWorkspaceService } from '../../core/services/private-workspace.service';
import { PushService } from '../../core/services/push.service';
const titles: Record<string, string> = {
  users: 'People',
  contact: 'Contacts',
  profile: 'My profile',
  settings: 'Settings',
  create: 'New conversation',
  info: 'Room details',
  member: 'Member profile',
  about: 'About ChatLoop',
  faq: 'Help',
};
type Invite = { id: string; from: string; to: string; state: string };
type Contact = { id: string; name: string; phone: string; uid?: string };
@Component({
  selector: 'cl-hub',
  imports: [FormsModule, RouterLink, Icon, SettingsNavigation, SettingsSwitch, Studio],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './hub.html',
  styleUrl: './hub.css',
})
export class Hub implements OnInit, OnDestroy {
  private view = inject(ChangeDetectorRef);
  private auth = inject(Auth);
  private db = inject(Firestore);
  private people = inject(UserService);
  private chats = inject(ChatService);
  private rooms = inject(RoomService);
  private router = inject(Router);
  private activeRoute = inject(ActivatedRoute);
  private route = this.activeRoute.snapshot;
  private image = inject(ImageUploadService);
  theme = inject(ThemeService);
  private workspace = inject(PrivateWorkspaceService);
  claimedUsername = '';
  push = inject(PushService);
  user = this.auth.currentUser!;
  me = this.user.uid;
  uid = this.route.paramMap.get('uid') || '';
  roomId = this.route.paramMap.get('id') || '';
  mode = this.uid
    ? 'member'
    : this.roomId
      ? 'info'
      : this.route.routeConfig?.path?.includes('-')
        ? 'create'
        : this.route.url.at(-1)!.path;
  private validSections = ['appearance', 'notifications', 'storage', 'folders'];
  section = this.settingsSection(this.route.queryParamMap.get('section'));
  private settingsSection(value: string | null) {
    return value && this.validSections.includes(value) ? value : 'settings';
  }
  get navigationMode() { return this.mode === 'settings' ? this.section : this.mode; }
  get title() { return ({notifications:'Notifications', storage:'Data & storage', folders:'Folders & focus'} as Record<string,string>)[this.navigationMode] || titles[this.mode]; }
  get intro() {
    return ({
      notifications: 'Choose your notification preferences and manage conversation mute controls.',
      storage: 'Understand available file formats, limits and local preferences.',
      folders: 'Organize conversations and reduce distractions.',
      users: 'Find people, start a conversation or send a friend request.',
      contact: 'Manage your friends and your private address book.',
      profile: 'Choose what members see, and manage your private details.',
      settings: 'Manage your sign-ins, privacy, notifications and personal data.',
      create: 'Bring people together in a group or an announcement channel.',
      info: 'Members, conversation details and room membership.',
      member: 'See member information and conversation options.',
      faq: 'Learn how ChatLoop connects and protects conversations.',
      about: 'Get to know the ChatLoop experience.',
    } as Record<string, string>)[this.navigationMode] || '';
  }
  providerLabel(provider: string) {
    const names: Record<string, string> = { 'google.com': 'Google', 'github.com': 'GitHub', password: 'Email & password' };
    return names[provider] || provider;
  }
  readonly storageAvailable = features.storage || environment.emulate;
  readonly mediaLimit = this.storageAvailable ? '10 MiB' : '600 KiB (614,400 bytes)';
  flags = environment.emulate
    ? { ...features, google: true, github: true }
    : features;
  private stops: (() => void)[] = [];
  loading = true;
  busy = false;
  notice = '';
  directory: AppUser[] = [];
  contacts: Contact[] = [];
  incoming: Invite[] = [];
  outgoing: Invite[] = [];
  blocked: string[] = [];
  profile = {
    name: '',
    bio: '',
    phone: '',
    photoURL: '',
    username: '',
    status: '',
  };
  prefs = {
    notifyMessages: true,
    showOnlineStatus: false,
    allowFriendRequests: true,
    readReceipts: true,
  };
  search = '';
  picked = new Set<string>();
  name = '';
  phone = '';
  description = '';
  type: RoomType = 'group';
  room: any;
  showDelete = false;
  linkTarget: 'google' | 'github' | '' = '';
  linkPassword = '';
  // This ephemeral UI proof is deliberately not written to storage.
  private linkProof: { uid: string; target: 'google' | 'github'; expires: number } | null = null;
  get linkReady() {
    const proof = this.linkProof;
    return !!proof && proof.uid === this.auth.currentUser?.uid &&
      proof.target === this.linkTarget && Date.now() < proof.expires;
  }
  get linkLabel() {
    return this.linkTarget === 'google' ? 'Google' : 'GitHub';
  }
  cancelLink() {
    this.linkProof = null;
    this.linkTarget = '';
    this.linkPassword = '';
  }
  password = '';
  qr = '';
  pushActive = false;
  get url() {
    return location.origin + '/u/' + encodeURIComponent(this.me);
  }
  get visible() {
    return this.directory.filter(
      (p) =>
        p.uid !== this.me &&
        !this.room?.members.includes(p.uid) &&
        (p.name + ' ' + (p.username || ''))
          .toLowerCase()
          .includes(this.search.trim().toLowerCase().replace(/^@/, '')),
    );
  }
  get friends() {
    return [...this.incoming, ...this.outgoing].filter(
      (i) => i.state === 'accepted',
    );
  }
  person(id: string) {
    return this.directory.find(p => p.uid === id);
  }
  matchesPerson(id: string) {
    const person = this.person(id);
    return this.matchesSearch(this.label(id), person?.username || '');
  }
  matchesSearch(...fields: string[]) {
    const term = this.search.trim().toLowerCase().replace(/^@/, '');
    return fields.join(' ').toLowerCase().includes(term);
  }
  get filteredFriends() {
    return this.friends.filter(i => this.matchesPerson(i.from === this.me ? i.to : i.from));
  }
  get filteredContacts() {
    return this.contacts.filter(c => this.matchesSearch(c.name, c.phone, c.uid ? this.person(c.uid)?.username || '' : ''));
  }
  get roomCapacity() {
    return Math.max(0, 100 - (this.room?.members?.length || 1));
  }
  get requests() {
    return this.incoming.filter((i) => i.state === 'pending');
  }
  get member() {
    return this.directory.find((x) => x.uid === this.uid);
  }
  label(id: string) {
    return id === this.me
      ? 'You'
      : this.directory.find((p) => p.uid === id)?.name ||
          'Member ' + id.slice(0, 5);
  }
  pair(id: string) {
    return (
      this.incoming.find((i) => i.from === id) ||
      this.outgoing.find((i) => i.to === id)
    );
  }
  linked(id: string) {
    return this.user.providerData.some((p) => p.providerId === id);
  }
  failed = () => {
    this.notice =
      'Could not load this information. Check your connection and access.';
    this.loading = false;
  };
  async ngOnInit() {
    const sections = this.activeRoute.queryParamMap.subscribe(params => {
      this.section = this.settingsSection(params.get('section'));
      if(this.section!=='settings') this.cancelLink();
      this.notice = '';
    });
    this.stops.push(() => sections.unsubscribe());
    this.stops.push(
      onAuthStateChanged(this.auth, (user) => {
        if (user?.uid !== this.me) {this.cancelLink();void this.router.navigateByUrl('/login');}
      }),
    );
    try {
      if (
        ['users', 'contact', 'member', 'create', 'info', 'settings'].includes(
          this.mode,
        )
      ) {
        const sub = this.people.getUsers().subscribe({
          next: (rows) => {
            this.directory = rows.sort((a, b) => a.name.localeCompare(b.name));
          },
          error: this.failed,
        });
        this.stops.push(() => sub.unsubscribe());
      }
      if (['users', 'contact', 'member'].includes(this.mode)) {
        for (const field of ['from', 'to'])
          this.stops.push(
            onSnapshot(
              query(
                collection(this.db, 'friendRequests'),
                where(field, '==', this.me),
              ),
              (s) => {
                const list = s.docs.map(
                  (d) => ({ ...d.data(), id: d.id }) as Invite,
                );
                if (field === 'to') this.incoming = list;
                else this.outgoing = list;
              },
              this.failed,
            ),
          );
        this.stops.push(
          onSnapshot(
            collection(this.db, 'users', this.me, 'contacts'),
            (s) =>
              (this.contacts = s.docs.map(
                (d) => ({ ...d.data(), id: d.id }) as Contact,
              )),
            this.failed,
          ),
        );
      }
      if (this.roomId)
        this.stops.push(
          this.rooms.listenRoom(this.roomId, (r) => (this.room = r)),
        );
      if (this.mode === 'settings') {
        const s = await getDoc(doc(this.db, 'settings', this.me));
        for (const k of Object.keys(this.prefs) as (keyof typeof this.prefs)[])
          if (typeof s.get(k) === 'boolean') this.prefs[k] = s.get(k);
        if (features.vapid) this.pushActive = await this.push.active();
      }
      if (['users', 'contact', 'member', 'profile', 'settings'].includes(this.mode)) {
        const p = await getDoc(doc(this.db, 'users', this.me));
        this.blocked = p.get('blocked') || [];
        if (this.mode === 'profile') {
          const pub = await getDoc(doc(this.db, 'directory', this.me));
          const claim = await getDoc(doc(this.db, 'handleOwners', this.me));
          this.profile = {
            name: pub.get('name') || p.get('name') || '',
            bio: p.get('bio') || '',
            phone: p.get('phone') || '',
            photoURL: pub.get('photoURL') || '',
            username: pub.get('username') || claim.get('handle') || '',
            status: pub.get('status') || '',
          };
          this.claimedUsername = this.profile.username;
          this.qr = await (
            await import('qrcode')
          ).toDataURL(this.url, { margin: 2, width: 180 });
        }
      }
      this.loading = false;
    } catch {
      this.failed();
    } finally {
      this.view.markForCheck();
    }
  }
  ngOnDestroy() {
    this.cancelLink();
    this.stops.forEach((stop) => stop());
  }
  async run(job: () => Promise<unknown>, success = '') {
    if (this.busy) return;
    this.busy = true;
    this.notice = '';
    try {
      await job();
      this.notice = success;
    } catch (e: any) {
      this.notice =
        e.code === 'auth/credential-already-in-use'
          ? 'Already connected to another account. Sign in there to manage it.'
          : e.code === 'auth/requires-recent-login'
            ? 'Sign in again before making this change.'
            : e.code === 'auth/invalid-credential'
              ? 'Check your sign-in details.'
              : 'Could not complete this action. Check your connection and permissions.';
    } finally {
      this.busy = false;
      this.view.markForCheck();
    }
  }
  chat(id: string) {
    return this.run(async () => {
      await this.chats.ensureChat(this.chats.getChatId(this.me, id), [
        this.me,
        id,
      ]);
      await this.router.navigate(['/app/chats'], { queryParams: { uid: id } });
    });
  }
  pick(id: string) {
    if (this.picked.has(id)) this.picked.delete(id);
    else if (this.picked.size < this.roomCapacity) this.picked.add(id);
  }
  saveRoom() {
    if (this.picked.size > this.roomCapacity || (this.roomId && (!this.picked.size || this.room?.ownerId !== this.me)) || (!this.roomId && !this.name.trim())) return;
    return this.run(async () => {
      const id =
        this.roomId ||
        (await this.rooms.createRoom({
          type: this.type,
          name: this.name.trim(),
          description: this.description.trim(),
          members: [...this.picked],
        }));
      if (this.roomId) await this.rooms.addMembers(id, [...this.picked]);
      await this.router.navigate(['/app/chats'], { queryParams: { room: id } });
    });
  }
  leave() {
    const owner = this.room.ownerId === this.me;
    if (
      confirm(
        owner
          ? 'Close this room for everyone? This cannot be undone.'
          : 'Leave this conversation?',
      )
    )
      void this.run(async () => {
        if (owner) await this.rooms.deleteRoom(this.roomId);
        else await this.rooms.leaveRoom(this.roomId, this.me);
        await this.router.navigateByUrl('/app/chats');
      });
  }
  invite(id: string) {
    return this.run(
      () =>
        setDoc(doc(this.db, 'friendRequests', this.me + '_' + id), {
          from: this.me,
          to: id,
          state: 'pending',
          at: serverTimestamp(),
        }),
      'Request sent.',
    );
  }
  respond(i: Invite, state: string) {
    const r = doc(this.db, 'friendRequests', i.id);
    return this.run(() =>
      state === 'remove' ? deleteDoc(r) : updateDoc(r, { state }),
    );
  }
  block() {
    const remove = this.blocked.includes(this.uid);
    return this.run(
      async () => {
        if (remove) {
          await this.people.unblockUser(this.me, this.uid);
          this.blocked = this.blocked.filter((i) => i !== this.uid);
        } else {
          await this.people.blockUser(this.me, this.uid);
          this.blocked.push(this.uid);
        }
      },
      remove
        ? 'Unblocked.'
        : 'Direct messaging blocked. Shared groups and earlier messages are still visible.',
    );
  }
  add(uid = '') {
    return this.run(async () => {
      const base = collection(this.db, 'users', this.me, 'contacts');
      await setDoc(uid ? doc(base, uid) : doc(base), {
        name: uid ? this.label(uid) : this.name.trim(),
        phone: uid ? '' : this.phone.trim(),
        uid,
        createdAt: serverTimestamp(),
      });
      this.name = this.phone = '';
    }, 'Saved to your private contacts.');
  }
  remove(id: string) {
    return this.run(() =>
      deleteDoc(doc(this.db, 'users', this.me, 'contacts', id)),
    );
  }
  avatar(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (file)
      void this.run(async () => {
        this.profile.photoURL = (await this.image.uploadImage(file)).url;
      }, 'Preview updated. Save your changes to publish.');
    input.value = '';
  }
  save() {
    const username = this.profile.username.trim().toLowerCase();
    if (username && !/^[a-z0-9_]{3,24}$/.test(username)) {
      this.notice =
        'Username must contain 3–24 lowercase letters, digits or underscores.';
      return;
    }
    if (this.claimedUsername && username !== this.claimedUsername) {
      this.notice = 'A claimed username cannot be changed.';
      return;
    }
    return this.run(async () => {
      const batch = writeBatch(this.db);
      const { name, photoURL, status } = this.profile;
      batch.set(
        doc(this.db, 'users', this.me),
        { ...this.profile, name: name.trim() },
        { merge: true },
      );
      batch.set(
        doc(this.db, 'directory', this.me),
        {
          name: name.trim(),
          photoURL,
          status: status.trim(),
          ...(username ? { username } : {}),
        },
        { merge: true },
      );
      if (username && !this.claimedUsername) {
        batch.set(doc(this.db, 'handles', username), { uid: this.me });
        batch.set(doc(this.db, 'handleOwners', this.me), { handle: username });
      }
      await batch.commit();
      this.claimedUsername = username;
      this.profile.username = username;
    }, 'Profile saved.');
  }
  copy() {
    return this.run(
      () => navigator.clipboard.writeText(this.url),
      'Profile link copied.',
    );
  }
  exportData() {
    return this.run(
      () => this.workspace.exportOwn(this.me),
      'Your personal-data export was downloaded. Keep it private.',
    );
  }
  unblock(id: string) {
    return this.run(async () => {
      await this.people.unblockUser(this.me, id);
      this.blocked = this.blocked.filter((u) => u !== id);
    }, 'Member unblocked.');
  }
  settings() {
    return this.run(
      () =>
        setDoc(
          doc(this.db, 'settings', this.me),
          { ...this.prefs, updatedAt: serverTimestamp() },
          { merge: true },
        ),
      'Preferences saved.',
    );
  }
  verify() {
    return this.run(
      () => sendEmailVerification(this.user),
      'Check your inbox. Sign in again after verifying.',
    );
  }
  link(google: boolean) {
    if (this.busy || this.auth.currentUser?.uid !== this.me) return;
    const target = google ? 'google' : 'github';
    if (this.linked(target + '.com') || !this.flags[target]) return;
    this.cancelLink();
    this.linkTarget = target;
    this.notice = '';
  }
  verifyLinkIdentity() {
    const current = this.auth.currentUser, target = this.linkTarget;
    if (this.busy || !current || current.uid !== this.me || !target) return;
    this.linkProof = null;
    return this.run(async () => {
      try {
        const result = this.linked('password') && current.email
          ? await reauthenticateWithCredential(current, EmailAuthProvider.credential(current.email, this.linkPassword))
          : this.linked('google.com')
            ? await reauthenticateWithPopup(current, new GoogleAuthProvider())
            : this.linked('github.com')
              ? await reauthenticateWithPopup(current, new GithubAuthProvider())
              : null;
        if (!result || result.user.uid !== this.me || this.auth.currentUser?.uid !== this.me || this.linkTarget !== target)
          throw Error('Identity changed');
        this.user = result.user;
        this.linkProof = { uid: this.me, target, expires: Date.now() + 120000 };
      } finally {
        this.linkPassword = '';
      }
    }, 'Identity confirmed. Continue to link the new sign-in method.');
  }
  completeLink() {
    if (this.busy || !this.linkReady || !this.linkProof) return;
    const proof = this.linkProof, current = this.auth.currentUser;
    this.linkProof = null;
    return this.run(async () => {
      try {
        if (!current || current.uid !== proof.uid || current.uid !== this.me ||
            this.linkTarget !== proof.target || Date.now() >= proof.expires)
          throw Error('Confirm identity again');
        if (this.linked(proof.target + '.com')) throw Error('Already linked');
        const result = await linkWithPopup(current, proof.target === 'google' ? new GoogleAuthProvider() : new GithubAuthProvider());
        if (result.user.uid !== proof.uid || this.auth.currentUser?.uid !== proof.uid)
          throw Error('Identity changed');
        this.user = result.user;
      } finally {
        this.cancelLink();
      }
    }, 'Sign-in method linked.');
  }
  notifications() {
    return this.run(async () => {
      if (this.pushActive) await this.push.disable();
      else await this.push.enable();
      this.pushActive = await this.push.active();
    });
  }
  logout() {
    return this.run(async () => {
      await this.push.disconnect();
      await signOut(this.auth);
    });
  }
  erase() {
    if (
      !confirm(
        'Permanently delete this sign-in and remove your public profile? You cannot undo this.',
      )
    )
      return;
    return this.run(async () => {
      if (this.linked('password'))
        await reauthenticateWithCredential(
          this.user,
          EmailAuthProvider.credential(this.user.email!, this.password),
        );
      else
        await reauthenticateWithPopup(
          this.user,
          this.linked('google.com')
            ? new GoogleAuthProvider()
            : new GithubAuthProvider(),
        );
      this.password = '';
      await this.push.disconnect();
      await deleteDoc(doc(this.db, 'directory', this.me));
      await deleteUser(this.user);
    });
  }
}
