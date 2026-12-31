import { inject, Injectable } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore } from '@angular/fire/firestore';
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { features } from '../../features-config';
@Injectable({ providedIn: 'root' })
export class PushService {
  private auth = inject(Auth);
  private db = inject(Firestore);
  private device() {
    return doc(this.db, 'users', this.auth.currentUser!.uid, 'devices', 'browser');
  }
  async active() {
    return (
      !!features.vapid &&
      localStorage.getItem('push-owner') === this.auth.currentUser?.uid &&
      (await getDoc(this.device())).exists()
    );
  }
  async enable() {
    if (
      !features.vapid ||
      !('Notification' in window) ||
      (await Notification.requestPermission()) !== 'granted'
    )
      throw Error();
    const { getMessaging, getToken } = await import('firebase/messaging');
    const serviceWorkerRegistration = await navigator.serviceWorker.ready;
    const token = await getToken(getMessaging(), { vapidKey: features.vapid, serviceWorkerRegistration });
    await setDoc(this.device(), { token, updatedAt: serverTimestamp() });
    localStorage.setItem('push-owner', this.auth.currentUser!.uid);
  }
  async disable() {
    const { getMessaging, deleteToken } = await import('firebase/messaging');
    await deleteToken(getMessaging());
    localStorage.removeItem('push-owner');
    await deleteDoc(this.device());
  }
  async disconnect() {
    if (features.vapid && localStorage.getItem('push-owner') === this.auth.currentUser?.uid)
      await this.disable().catch(() => {});
  }
}
