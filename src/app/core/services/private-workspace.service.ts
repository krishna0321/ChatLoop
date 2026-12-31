import { inject, Injectable } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore } from '@angular/fire/firestore';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  orderBy,
  limit,
  onSnapshot,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { Thread, key } from './chat.service';
export type SpaceKind = 'note' | 'link' | 'checklist';
export type SpaceItem = {
  id: string;
  kind: SpaceKind;
  title: string;
  body: string;
  done: boolean;
};
@Injectable({ providedIn: 'root' })
export class PrivateWorkspaceService {
  private auth = inject(Auth);
  private db = inject(Firestore);
  private own(uid: string) {
    if (!uid || this.auth.currentUser?.uid !== uid)
      throw Error('Session changed');
    return doc(this.db, 'users', uid);
  }
  watch(uid: string, next: (items: SpaceItem[]) => void, error: () => void) {
    return onSnapshot(
      query(
        collection(this.own(uid), 'space'),
        orderBy('updatedAt', 'desc'),
        limit(200),
      ),
      (s) => next(s.docs.map((d) => ({ id: d.id, ...d.data() }) as SpaceItem)),
      error,
    );
  }
  async save(uid: string, item: SpaceItem) {
    const items = collection(this.own(uid), 'space');
    const ref = item.id ? doc(items, item.id) : doc(items);
    await setDoc(ref, {
      kind: item.kind,
      title: item.title.trim(),
      body: item.body.trim(),
      done: item.done,
      updatedAt: serverTimestamp(),
    });
  }
  async remove(uid: string, id: string) {
    await deleteDoc(doc(this.own(uid), 'space', id));
  }
  async readDraft(uid: string, t: Thread) {
    const snap = await getDoc(doc(this.own(uid), 'drafts', key(t)));
    return String(snap.get('text') || '');
  }
  async writeDraft(uid: string, t: Thread, text: string) {
    const ref = doc(this.own(uid), 'drafts', key(t));
    if (!text.trim()) {
      await deleteDoc(ref);
      return;
    }
    await setDoc(ref, {
      kind: t.kind,
      thread: t.id,
      text,
      updatedAt: serverTimestamp(),
    });
  }
  // Export only records the authenticated account owns. No auth tokens or other members' data.
  async exportOwn(uid: string) {
    const ref = this.own(uid);
    const [profile, settings] = await Promise.all([
      getDoc(ref),
      getDoc(doc(this.db, 'settings', uid)),
    ]);
    const [space, contacts, saved, preferences, drafts] = await Promise.all(
      ['space', 'contacts', 'saved', 'preferences', 'drafts'].map((name) =>
        getDocs(collection(ref, name)),
      ),
    );
    const out = {
      exportedAt: new Date().toISOString(),
      profile: profile.data() || {},
      settings: settings.data() || {},
      space: space.docs.map((d) => ({ id: d.id, ...d.data() })),
      contacts: contacts.docs.map((d) => ({ id: d.id, ...d.data() })),
      saved: saved.docs.map((d) => ({ id: d.id, ...d.data() })),
      preferences: preferences.docs.map((d) => ({ id: d.id, ...d.data() })),
      drafts: drafts.docs.map((d) => ({ id: d.id, ...d.data() })),
    };
    this.own(uid);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chatloop-personal-data.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
