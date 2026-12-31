import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import type { User } from 'firebase/auth';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
} from '@angular/fire/firestore';
import {
  serverTimestamp,
  writeBatch,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { Observable } from 'rxjs';
export interface AppUser {
  uid: string;
  name: string;
  username?: string;
  status?: string;
  email?: string;
  phone?: string;
  photoURL?: string;
  blocked?: string[];
  bio?: string;
  online?: boolean;
  lastSeen?: any;
}
@Injectable({ providedIn: 'root' })
export class UserService {
  private db = inject(Firestore);
  private auth = inject(Auth);
  getUsers() {
    return collectionData(collection(this.db, 'directory'), {
      idField: 'uid',
    }) as Observable<AppUser[]>;
  }
  getUser(uid: string) {
    return docData(
      doc(
        this.db,
        this.auth.currentUser?.uid === uid ? 'users' : 'directory',
        uid,
      ),
      {
        idField: 'uid',
      },
    ) as Observable<AppUser>;
  }
  async ensureProfile(user: User, display: string) {
    const uid = user.uid;
    const ref = doc(this.db, 'users', uid);
    const old = await getDoc(ref);
    const candidate = String(
      old.data()?.['name'] || user.displayName || '',
    ).trim();
    const name = (
      display.trim() ||
      (!candidate || candidate.includes('@') || /^[+0-9 -]{7,}$/.test(candidate)
        ? 'Member ' + uid.slice(0, 5)
        : candidate)
    ).slice(0, 60);
    const batch = writeBatch(this.db);
    if (!old.exists())
      batch.set(ref, {
        uid,
        name,
        email: user.email || '',
        blocked: [],
        createdAt: serverTimestamp(),
      });
    batch.set(doc(this.db, 'directory', uid), { name }, { merge: true });
    await batch.commit();
  }
  blockUser(uid: string, target: string) {
    return updateDoc(doc(this.db, 'users', uid), {
      blocked: arrayUnion(target),
    });
  }
  unblockUser(uid: string, target: string) {
    return updateDoc(doc(this.db, 'users', uid), {
      blocked: arrayRemove(target),
    });
  }
}
