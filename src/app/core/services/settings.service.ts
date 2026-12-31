import { inject, Injectable } from '@angular/core';
import { Firestore, doc, docData } from '@angular/fire/firestore';
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private db = inject(Firestore);
  getSettings(uid: string) {
    return docData(doc(this.db, 'settings', uid));
  }
}
