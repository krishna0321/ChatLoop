import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore } from '@angular/fire/firestore';
import { Storage } from '@angular/fire/storage';
import { ref, uploadBytes, getBlob, deleteObject } from 'firebase/storage';
import {
  doc,
  collection,
  getDoc,
  setDoc,
  runTransaction,
  query,
  where,
  onSnapshot,
  orderBy,
  limitToLast,
  serverTimestamp,
  writeBatch,
  Timestamp,
  type DocumentData,
} from 'firebase/firestore';

export type Kind = 'chats' | 'rooms';
export interface Thread {
  id: string;
  kind: Kind;
  name: string;
  type: 'group' | 'channel' | 'dm';
  peer?: string;
  members: string[];
  admins: string[];
  lastMessage: string;
  time: number;
  lastSenderId: string;
  lastId?: string;
  unread?: boolean;
  pin?: boolean;
  mute?: boolean;
  photo?: string;
}
export interface Post {
  id: string;
  senderId: string;
  text: string;
  time: number;
  edited?: boolean;
  isDeleted?: boolean;
  fileId?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  art?: boolean;
}
export type Pref = { pin?: boolean; mute?: boolean; read?: Timestamp };
export const key = (t: Thread) => t.kind + '_' + t.id;
const millis = (v: any) => (v instanceof Timestamp ? v.toMillis() : 0);
const str = (v: any) => (typeof v === 'string' ? v : '');
const ids = (v: any): string[] => (Array.isArray(v) ? v.filter((i) => typeof i === 'string') : []);
function thread(kind: Kind, id: string, d: DocumentData, me: string): Thread {
  const members = ids(kind === 'rooms' ? d['members'] : d['users']);
  return {
    kind,
    id,
    members,
    peer: kind === 'chats' ? members.find((u) => u !== me) : undefined,
    admins: ids(d['admins']),
    name: str(d['name']),
    type: kind === 'chats' ? 'dm' : d['type'] === 'channel' ? 'channel' : 'group',
    time: millis(d['lastMessageAt']),
    lastId: str(d['lastId']),
    lastMessage: str(d['lastMessage']),
    lastSenderId: str(d['lastSenderId']),
    pin: d['pinned']?.[me] === true,
    mute: d['muted']?.[me] === true,
    unread: d['unread']?.[me] > 0,
  };
}
@Injectable({ providedIn: 'root' })
export class ChatService {
  private auth = inject(Auth);
  private db = inject(Firestore);
  private storage = inject(Storage);
  private get uid() {
    return this.auth.currentUser!.uid;
  }
  getChatId(a: string, b: string) {
    return [a, b].sort().join('_');
  }
  async ensureChat(id: string, users: string[]) {
    const target = doc(this.db, 'chats', id);
    if (!(await getDoc(target)).exists())
      await setDoc(target, {
        users: [...users].sort(),
        lastMessage: '',
        lastSenderId: '',
        lastMessageAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
  }
  threads(kind: Kind, next: (rows: Thread[]) => void, error: () => void) {
    const me = this.uid;
    return onSnapshot(
      query(collection(this.db, kind), where(kind === 'rooms' ? 'members' : 'users', 'array-contains', me)),
      (snap) =>
        next(snap.docs.map((d) => thread(kind, d.id, d.data({ serverTimestamps: 'estimate' }), me))),
      error,
    );
  }
  preferences(next: (prefs: Map<string, Pref>) => void, error: () => void) {
    return onSnapshot(
      collection(this.db, 'users', this.uid, 'preferences'),
      (snap) => next(new Map(snap.docs.map((d) => [d.id, d.data() as Pref]))),
      error,
    );
  }
  prefer(t: Thread, p: Pref) {
    return setDoc(doc(this.db, 'users', this.uid, 'preferences', key(t)), p, { merge: true });
  }
  messages(t: Thread, count: number, next: (posts: Post[]) => void, error: () => void) {
    return onSnapshot(
      query(collection(this.db, t.kind, t.id, 'messages'), orderBy('createdAt'), limitToLast(count)),
      (snap) =>
        next(
          snap.docs.map((row) => {
            const d = row.data({ serverTimestamps: 'estimate' });
            return {
              id: row.id,
              senderId: str(d['senderId']),
              text: str(d['text']),
              time: millis(d['createdAt']),
              isDeleted: !!d['isDeleted'],
              edited: !!d['editedAt'],
              fileName: str(d['fileName']),
              fileId: str(d['fileId']),
              mimeType: str(d['mimeType']),
              fileSize: Number(d['fileSize']) || 0,
            };
          }),
        ),
      error,
    );
  }
  private asset(t: Thread, uid: string, id: string) {
    if (![uid, id, t.id].every((s) => /^[\w-]+$/.test(s))) throw Error('Invalid file');
    return ref(this.storage, ['attachments', t.kind, t.id, uid, id].join('/'));
  }
  download(t: Thread, p: Post) {
    return getBlob(this.asset(t, p.senderId, p.fileId!), 5242880);
  }
  async send(t: Thread, text: string, file: File | null) {
    const uid = this.uid,
      target = doc(this.db, t.kind, t.id),
      post = doc(collection(target, 'messages'));
    const asset = file ? this.asset(t, uid, post.id) : null;
    if (asset && file) await uploadBytes(asset, file, { contentType: file.type });
    const content = file
      ? {
          type: file.type === 'application/pdf' ? 'file' : 'image',
          fileId: post.id,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
        }
      : { type: 'text' };
    const batch = writeBatch(this.db);
    batch.set(post, { ...content, text, senderId: uid, createdAt: serverTimestamp() });
    batch.update(target, {
      lastId: post.id,
      lastMessage: text,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastSenderId: uid,
    });
    try {
      await batch.commit();
    } catch (e) {
      if (asset) await deleteObject(asset).catch(() => {});
      throw e;
    }
  }
  async revise(t: Thread, p: Post, value: string | null) {
    const parent = doc(this.db, t.kind, t.id),
      message = doc(collection(parent, 'messages'), p.id);
    const text = value ?? 'Message deleted';
    await runTransaction(this.db, async (tx) => {
      const [room, post] = await Promise.all([tx.get(parent), tx.get(message)]);
      if (post.get('senderId') !== this.uid || post.get('isDeleted') || post.get('text') !== p.text)
        throw Error('Message changed');
      if (value === null)
        tx.set(message, {
          senderId: this.uid,
          createdAt: post.get('createdAt'),
          text,
          type: 'text',
          deletedAt: serverTimestamp(),
          isDeleted: true,
        });
      else tx.update(message, { text, editedAt: serverTimestamp() });
      if (room.get('lastId') === p.id)
        tx.update(parent, { lastMessage: text, updatedAt: serverTimestamp() });
    });
    if (value === null && p.fileId)
      await deleteObject(this.asset(t, p.senderId, p.fileId)).catch(() => {
        throw Error('cleanup');
      });
  }
}
