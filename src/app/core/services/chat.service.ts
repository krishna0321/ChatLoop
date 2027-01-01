import { Injectable, inject } from '@angular/core';
import { features } from '../../features-config';
import { environment } from '../../../environments/environment';
import { Auth } from '@angular/fire/auth';
import { Firestore } from '@angular/fire/firestore';
import { Storage } from '@angular/fire/storage';
import { ref, uploadBytesResumable, getBlob, deleteObject } from 'firebase/storage';
import {
  doc,
  collection,
  getDoc,
  getDocsFromServer,
  updateDoc,
  deleteDoc,
  deleteField,
  increment,
  Bytes,
  FieldPath,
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
  type FirestoreError,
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
  sequence?: number;
  pinId?: string;
  archived?: boolean;
  unreadCount?: number;
  pin?: boolean;
  mute?: boolean;
  photo?: string;
  folder?: string;
  /** Original 1.x room-based direct chat; history remains readable. */
  legacyDirect?: boolean;
  legacyUnreadCount?: number;
}
export interface Post {
  replyTo?: string;
  reactions?: Record<string, string>;
  embedded?: boolean;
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
export type AttachmentTransfer = {
  signal: AbortSignal;
  update: (stage: 'preparing' | 'uploading' | 'committing', progress?: number) => void;
};
export type Pref = {
  archive?: boolean;
  folder?: string;
  readSeq?: number;
  pin?: boolean;
  mute?: boolean;
  read?: Timestamp;
};
export const key = (t: Thread) => t.kind + '_' + t.id;
const millis = (v: any) => (v instanceof Timestamp ? v.toMillis() : 0);
const str = (v: any) => (typeof v === 'string' ? v : '');
const ids = (v: any): string[] =>
  Array.isArray(v) ? v.filter((i) => typeof i === 'string') : [];
function decodePost(id: string, d: DocumentData):Post {
  return {id,senderId:str(d['senderId']),text:str(d['text']),replyTo:str(d['replyTo']),
    embedded:d['embedded']===true,reactions:d['reactions']||{},time:millis(d['createdAt']),
    isDeleted:!!d['isDeleted'],edited:!!d['editedAt'],fileName:str(d['fileName']),
    fileId:str(d['fileId']),mimeType:str(d['mimeType']),fileSize:Number(d['fileSize'])||0};
}
function thread(kind: Kind, id: string, d: DocumentData, me: string): Thread {
  const members=ids(kind==='rooms'?d['members']:d['users']);
  const legacyDirect=kind==='rooms'&&d['type']==='dm'&&members.length===2&&members.includes(me);
  const peer=kind==='chats'||legacyDirect?members.find(u=>u!==me):undefined;
  const legacyUnread=Number(d['unread']?.[me]);
  return {
    kind,
    id,
    members,
    peer,legacyDirect,
    admins:[...new Set([...ids(d['admins']),...(typeof d['ownerId']==='string'&&members.includes(d['ownerId'])?[d['ownerId']]:[])])],
    name: str(d['name']),
    type:
      kind==='chats'||legacyDirect?'dm':d['type']==='channel'?'channel':'group',
    time: millis(d['lastMessageAt'])||millis(d['updatedAt'])||millis(d['createdAt']),
    sequence: Number(d['sequence']) || 0,
    pinId: str(d['pinId']),
    lastId: str(d['lastId']),
    lastMessage: str(d['lastMessage']),
    lastSenderId: str(d['lastSenderId']),
    pin: d['pinned']?.[me] === true,
    mute: d['muted']?.[me] === true,
    unread:legacyUnread>0,legacyUnreadCount:Number.isSafeInteger(legacyUnread)&&legacyUnread>=0?legacyUnread:undefined,
    archived:d['hidden']?.[me]===true,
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
  threads(kind:Kind,next:(rows:Thread[],confirmed:boolean)=>void,error:(e:FirestoreError)=>void){
    const me=this.uid;
    const acknowledged=new Set<string>();
    return onSnapshot(
      query(collection(this.db,kind),where(kind==='rooms'?'members':'users','array-contains',me)),
      {includeMetadataChanges:true},
      snap=>{
        if(this.auth.currentUser?.uid!==me)return;
        // New local parent documents are visible before the server commits
        // them. Starting their message query in that window can permanently
        // lose the listener to a valid membership-rule denial. Only expose
        // a new thread after its parent is acknowledged; keep previously
        // acknowledged threads visible during ordinary pending updates.
        const ready=snap.docs.filter(d=>{
          if(!d.metadata.hasPendingWrites){acknowledged.add(d.id);return true;}
          return acknowledged.has(d.id);
        });
        // An empty cache is not proof an account has no conversations.
        next(ready.map(d=>thread(kind,d.id,d.data({serverTimestamps:'estimate'}),me)),!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites);
      },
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
    return setDoc(doc(this.db, 'users', this.uid, 'preferences', key(t)), p, {
      merge: true,
    });
  }
  replaceFolder(threads: Thread[], folder: string) {
    if (threads.length < 1 || threads.length > 400) throw Error('Folder is too large for one atomic update.');
    const batch = writeBatch(this.db), uid = this.uid;
    for (const t of threads) batch.set(doc(this.db, 'users', uid, 'preferences', key(t)), { folder }, { merge: true });
    return batch.commit();
  }
  messages(
    t: Thread,
    count: number,
    next: (posts: Post[]) => void,
    error: () => void,
  ) {
    return onSnapshot(
      query(
        collection(this.db, t.kind, t.id, 'messages'),
        orderBy('createdAt'),
        limitToLast(count),
      ),
      (snap) =>
        next(
          snap.docs.map(row=>decodePost(row.id,row.data({serverTimestamps:'estimate'}))),
        ),
      error,
    );
  }
  /** A user-initiated, bounded server read of existing member-scoped history.
   * Never query from an arbitrary search string or return offline cached results.
   * Firestore rules remain the actual authorization boundary. */
  async recentSearchMessages(t:Thread):Promise<Post[]> {
    const uid=this.auth.currentUser?.uid;
    if(!uid || !['chats','rooms'].includes(t.kind) || !t.members.includes(uid) || !/^[a-zA-Z0-9_-]{1,128}$/.test(t.id))throw Error('Conversation unavailable');
    const snap=await getDocsFromServer(query(collection(this.db,t.kind,t.id,'messages'),orderBy('createdAt'),limitToLast(25)));
    if(this.auth.currentUser?.uid!==uid)throw Error('Account changed');
    return snap.docs.map(row=>decodePost(row.id,row.data())).filter(p=>!p.isDeleted);
  }
  private asset(t: Thread, uid: string, id: string) {
    if (![uid, id, t.id].every((s) => /^[\w-]+$/.test(s)))
      throw Error('Invalid file');
    return ref(this.storage, ['attachments', t.kind, t.id, uid, id].join('/'));
  }
  async download(t: Thread, p: Post) {
    if (p.embedded) {
      const snapshot = await getDoc(doc(this.db, t.kind, t.id, 'media', p.id));
      return new Blob([snapshot.get('bytes').toUint8Array()], {
        type: p.mimeType,
      });
    }
    if (!features.storage && !environment.emulate)
      throw Error('Cloud Storage is not enabled for this project');
    return getBlob(this.asset(t, p.senderId, p.fileId!), 10485760);
  }
  private lastAck = 0;
  async send(t: Thread, text: string, file: File | null, replyTo?: string, transfer?: AttachmentTransfer) {
    if(t.legacyDirect)throw Error('Historical direct conversation is read-only');
    const sender = this.uid;
    const check = () => {
      if (transfer?.signal.aborted) throw new DOMException('Canceled before sending', 'AbortError');
      if (this.uid !== sender) throw Error('Session changed');
    };
    if (file) transfer?.update('preparing');
    const wait = 550 - (Date.now() - this.lastAck);
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    check();
    const uid = this.uid,
      target = doc(this.db, t.kind, t.id),
      post = doc(collection(target, 'messages'));
    const embedded = !!file && file.size <= 614400;
    if (file && file.size > 10485760) throw Error('Attachment exceeds the maximum size');
    if (file && !embedded && !features.storage && !environment.emulate)
      throw Error('Attachment exceeds the Spark-mode limit');
    const asset = file && !embedded ? this.asset(t, uid, post.id) : null;
    let uploadAttempted = false;
    try {
      if (asset && file) {
        uploadAttempted = true;
        const task = uploadBytesResumable(asset, file, { contentType: file.type });
        const abort = () => task.cancel();
        transfer?.signal.addEventListener('abort', abort, { once: true });
        const unsubscribe = task.on('state_changed', (snapshot) =>
          transfer?.update('uploading', snapshot.bytesTransferred / snapshot.totalBytes));
        try {
          await task;
        } finally {
          unsubscribe();
          transfer?.signal.removeEventListener('abort', abort);
        }
        check();
      }
      const content = file
        ? {
            type: file.type.startsWith('audio/')
              ? 'voice'
              : file.type.startsWith('video/')
                ? 'video'
                : file.type === 'application/pdf'
                  ? 'file'
                  : 'image',
            embedded,
            fileId: post.id,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type,
          }
        : { type: 'text' };
      const batch = writeBatch(this.db);
      if (file && embedded) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        check();
        batch.set(doc(target, 'media', post.id), {
          author: uid,
          bytes: Bytes.fromUint8Array(bytes),
        });
      }
      batch.set(doc(this.db, 'sendWindows', uid), {
        kind: t.kind,
        tid: t.id,
        mid: post.id,
        at: serverTimestamp(),
      });
      batch.set(post, {
        ...content,
        ...(replyTo ? { replyTo } : {}),
        text,
        senderId: uid,
        createdAt: serverTimestamp(),
      });
      batch.update(target, {
        lastId: post.id,
        sequence: increment(1),
        lastMessage: text,
        lastMessageAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastSenderId: uid,
      });
      check();
      if (file) transfer?.update('committing');
      // A Firestore commit cannot be cancelled once requested. The UI only
      // exposes cancellation before this boundary and retains the file on failure.
      await batch.commit();
      this.lastAck = Date.now();
    } catch (e) {
      // Even a canceled task may have finalized immediately before its abort
      // was observed. Attempt cleanup whenever the upload started.
      if (asset && uploadAttempted) {
        try { await deleteObject(asset); }
        catch (cleanup: any) {
          if (cleanup?.code !== 'storage/object-not-found')
            throw Error('attachment-cleanup', { cause: e });
        }
      }
      throw e;
    }
  }
  async revise(t: Thread, p: Post, value: string | null) {
    if(t.legacyDirect)throw Error('Historical direct conversation is read-only');
    const parent = doc(this.db, t.kind, t.id),
      message = doc(collection(parent, 'messages'), p.id);
    const text = value ?? 'Message deleted';
    await runTransaction(this.db, async (tx) => {
      const [room, post] = await Promise.all([tx.get(parent), tx.get(message)]);
      if (
        post.get('senderId') !== this.uid ||
        post.get('isDeleted') ||
        post.get('text') !== p.text
      )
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
      if (value === null && p.embedded) tx.delete(doc(parent, 'media', p.id));
      if (room.get('lastId') === p.id)
        tx.update(parent, { lastMessage: text, updatedAt: serverTimestamp() });
    });
    if (value === null && p.fileId && !p.embedded)
      await deleteObject(this.asset(t, p.senderId, p.fileId)).catch(() => {
        throw Error('cleanup');
      });
  }

  clearSignal(t: Thread, uid: string) {
    return deleteDoc(doc(this.db, t.kind, t.id, 'signals', uid));
  }
  react(t: Thread, p: Post, symbol: string) {
    if(t.legacyDirect)throw Error('Historical direct conversation is read-only');
    return updateDoc(
      doc(this.db, t.kind, t.id, 'messages', p.id),
      new FieldPath('reactions', this.uid),
      p.reactions?.[this.uid] === symbol ? deleteField() : symbol,
    );
  }
  pinMessage(t: Thread, id: string) {
    if(t.legacyDirect)throw Error('Historical direct conversation is read-only');
    return updateDoc(doc(this.db, t.kind, t.id), { pinId: id });
  }
  signal(t: Thread, online: boolean, typing: boolean, read: number) {
    return setDoc(doc(this.db, t.kind, t.id, 'signals', this.uid), {
      online,
      typing,
      read,
      at: serverTimestamp(),
    });
  }
  signals(t: Thread, next: (s: Map<string, DocumentData>) => void) {
    return onSnapshot(
      collection(this.db, t.kind, t.id, 'signals'),
      (snap) => next(new Map(snap.docs.map((p) => [p.id, p.data()]))),
      () => next(new Map()),
    );
  }
  save(t: Thread, p: Post, remove: boolean) {
    const mark = doc(this.db, 'users', this.uid, 'saved', key(t) + '_' + p.id);
    return remove
      ? deleteDoc(mark)
      : setDoc(mark, {
          thread: t.id,
          kind: t.kind,
          message: p.id,
          at: serverTimestamp(),
        });
  }
  saved(
    next: (items: { thread: string; kind: Kind; message: string }[]) => void,
  ) {
    return onSnapshot(
      query(
        collection(this.db, 'users', this.uid, 'saved'),
        orderBy('at', 'desc'),
      ),
      (snap) => next(snap.docs.map((d) => d.data() as any)),
      () => next([]),
    );
  }
  async lookup(t: Thread, id: string) {
    const post = await getDoc(doc(this.db, t.kind, t.id, 'messages', id));
    return post.exists() && !post.get('isDeleted')
      ? str(post.get('text'))
      : 'Message unavailable';
  }
  report(t: Thread, p: Post, reason: string) {
    return setDoc(
      doc(this.db, 'reports', this.uid + '_' + key(t) + '_' + p.id),
      {
        author: this.uid,
        thread: t.id,
        kind: t.kind,
        message: p.id,
        at: serverTimestamp(),
        reason,
      },
    );
  }
}
