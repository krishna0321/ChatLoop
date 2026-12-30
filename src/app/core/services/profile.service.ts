import { Injectable } from '@angular/core';
import { Auth, authState, signOut } from '@angular/fire/auth';
import { Firestore, doc, docData, writeBatch, serverTimestamp } from '@angular/fire/firestore';
import { Observable, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { ImageUploadService } from './image-upload.service';

export interface ProfileUser {
  uid: string;
  name: string;
  phone?: string;
  email?: string;

  username?: string;
  bio?: string;
  status?: string;

  theme?: string;
  photoURL?: string;

  createdAt?: any;
  updatedAt?: any;
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  constructor(
    private auth: Auth,
    private firestore: Firestore,
    private uploader: ImageUploadService,
  ) {}

  // 🔥 REALTIME profile (NO REFRESH EVER)
  getMyProfile(): Observable<ProfileUser | null> {
    return authState(this.auth).pipe(
      switchMap((user) => {
        if (!user) return of(null);

        const refDoc = doc(this.firestore, `users/${user.uid}`);
        return docData(refDoc, { idField: 'uid' }) as Observable<ProfileUser>;
      }),
    );
  }

  async updateMyProfile(data: Partial<ProfileUser>) {
    const uid = this.auth.currentUser?.uid;
    if (!uid) throw new Error('Not logged in');

    const refDoc = doc(this.firestore, `users/${uid}`);

    const batch = writeBatch(this.firestore);
    batch.update(refDoc, { ...data, updatedAt: serverTimestamp() });
    batch.set(
      doc(this.firestore, 'directory', uid),
      data.photoURL ? { photoURL: data.photoURL } : { name: data.name },
      { merge: true },
    );
    if (!data.photoURL)
      batch.set(
        doc(this.firestore, 'settings', uid),
        { name: data.name, phone: data.phone || '' },
        { merge: true },
      );
    await batch.commit();
  }
  async updateAvatar(file: File) {
    const { url } = await this.uploader.uploadImage(file);
    await this.updateMyProfile({ photoURL: url });
    return url;
  }

  async logout() {
    await signOut(this.auth);
  }
}
