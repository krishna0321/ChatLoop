import { Injectable } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  getDoc,
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';

/* ===============================
   USER MODEL
================================ */

export interface AppUser {
  uid: string;
  name: string;
  phone?: string;
  email?: string;

  bio?: string;
  blocked?: string[];
  photoURL?: string;
  online?: boolean;
  lastSeen?: any;

  createdAt?: any;
  updatedAt?: any;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  constructor(private firestore: Firestore) {}

  /* ===============================
     HELPERS
  ================================ */

  normalizePhone(phone: string): string {
    return (phone || '').replace(/\D/g, '').trim();
  }

  /* ===============================
     READ USERS
  ================================ */

  getUsers(): Observable<AppUser[]> {
    const ref = collection(this.firestore, 'users');
    return collectionData(ref, { idField: 'uid' }) as Observable<AppUser[]>;
  }

  getUser(uid: string): Observable<AppUser> {
    const ref = doc(this.firestore, `users/${uid}`);
    return docData(ref, { idField: 'uid' }) as Observable<AppUser>;
  }

  /* ===============================
     CREATE USER (🔥 FIXED SAFE)
  ================================ */

  async createUser(user: AppUser) {
    if (!user?.uid) throw new Error('Missing UID');

    const ref = doc(this.firestore, `users/${user.uid}`);

    const payload = {
      uid: user.uid,
      name: user.name || 'User',
      email: user.email || '',
      phone: user.phone ? this.normalizePhone(user.phone) : '',
      bio: user.bio || '',
      blocked: user.blocked ?? [],
      photoURL: user.photoURL || '',
      online: true,
      lastSeen: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    console.log('🔥 Creating user:', payload);

    try {
      // 🔥 IMPORTANT: use merge true to avoid overwrite issues
      await setDoc(ref, payload, { merge: true });

      console.log('✅ User created in Firestore');
    } catch (err) {
      console.error('❌ Firestore create error:', err);
      throw err;
    }
  }

  /* ===============================
     UPDATE USER
  ================================ */

  async updateUser(uid: string, data: Partial<AppUser>) {
    if (!uid) throw new Error('Missing UID');

    const ref = doc(this.firestore, `users/${uid}`);

    const patch: any = { ...data };

    if (patch.phone) {
      patch.phone = this.normalizePhone(patch.phone);
    }

    return updateDoc(ref, {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  }

  /* ===============================
     DELETE USER
  ================================ */

  async deleteUser(uid: string) {
    if (!uid) throw new Error('Missing UID');

    const ref = doc(this.firestore, `users/${uid}`);
    return deleteDoc(ref);
  }

  /* ===============================
     BLOCK SYSTEM
  ================================ */

  async blockUser(myUid: string, targetUid: string) {
    if (!myUid || !targetUid || myUid === targetUid) return;

    const ref = doc(this.firestore, `users/${myUid}`);

    return updateDoc(ref, {
      blocked: arrayUnion(targetUid),
      updatedAt: serverTimestamp(),
    });
  }

  async unblockUser(myUid: string, targetUid: string) {
    if (!myUid || !targetUid || myUid === targetUid) return;

    const ref = doc(this.firestore, `users/${myUid}`);

    return updateDoc(ref, {
      blocked: arrayRemove(targetUid),
      updatedAt: serverTimestamp(),
    });
  }

  /* ===============================
     PHONE UNIQUE SYSTEM
  ================================ */

  async isPhoneTaken(phone: string): Promise<boolean> {
    const clean = this.normalizePhone(phone);
    if (!clean) return false;

    const ref = doc(this.firestore, `phone_index/${clean}`);

    try {
      const snap = await getDoc(ref);
      return snap.exists();
    } catch (err) {
      console.error('❌ Phone check error:', err);
      return false;
    }
  }

  async reservePhone(uid: string, phone: string) {
    const clean = this.normalizePhone(phone);

    if (!uid) throw new Error('Missing UID');
    if (!clean) throw new Error('Phone required');

    const ref = doc(this.firestore, `phone_index/${clean}`);
    const snap = await getDoc(ref);

    if (snap.exists()) {
      throw new Error('Phone already registered');
    }

    try {
      await setDoc(ref, {
        uid,
        phone: clean,
        createdAt: serverTimestamp(),
      });

      console.log('✅ Phone reserved');
    } catch (err) {
      console.error('❌ Phone reserve error:', err);
      throw err;
    }
  }
}