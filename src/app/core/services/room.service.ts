import { Injectable, inject } from '@angular/core';
import { Firestore } from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import {
  addDoc,
  doc,
  collection,
  updateDoc,
  serverTimestamp,
  arrayRemove,
  arrayUnion,
  onSnapshot,
} from 'firebase/firestore';
export type RoomType = 'group' | 'channel';
@Injectable({ providedIn: 'root' })
export class RoomService {
  private db = inject(Firestore);
  private auth = inject(Auth);
  async createRoom(data: { name: string; description: string; members: string[]; type: RoomType }) {
    const uid = this.auth.currentUser!.uid;
    const members = [...new Set([uid, ...data.members])];
    const created = await addDoc(collection(this.db, 'rooms'), {
      ...data,
      members,
      admins: [uid],
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastMessageAt: serverTimestamp(),
      lastMessage: '',
      lastSenderId: '',
    });
    return created.id;
  }
  listenRoom(id: string, cb: (room: any) => void) {
    return onSnapshot(
      doc(this.db, 'rooms', id),
      (snap) => cb(snap.exists() ? { ...snap.data(), id } : null),
      () => cb(null),
    );
  }
  addMembers(id: string, list: string[]) {
    return updateDoc(doc(this.db, 'rooms', id), {
      members: arrayUnion(...list),
      updatedAt: serverTimestamp(),
    });
  }
  leaveRoom(id: string, uid: string) {
    return updateDoc(doc(this.db, 'rooms', id), {
      members: arrayRemove(uid),
      admins: arrayRemove(uid),
      updatedAt: serverTimestamp(),
    });
  }
  deleteRoom(id: string) {
    return updateDoc(doc(this.db, 'rooms', id), { members: [], updatedAt: serverTimestamp() });
  }
}
