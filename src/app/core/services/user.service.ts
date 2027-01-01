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
  onSnapshot,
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
  watchPublicDirectory(next:(rows:AppUser[],confirmed:boolean)=>void,error:()=>void){
    const uid=this.auth.currentUser?.uid;
    return onSnapshot(collection(this.db,'directory'),{includeMetadataChanges:true},snap=>{
      if(this.auth.currentUser?.uid!==uid)return;
      const rows=snap.docs.map(d=>({...d.data(),uid:d.id} as AppUser)).filter(u=>typeof u.name==='string'&&!!u.name.trim());
      next(rows,!snap.metadata.fromCache);
    },error);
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
    const publicRef=doc(this.db,'directory',uid);
    const [old,publicProfile]=await Promise.all([getDoc(ref),getDoc(publicRef)]);
    const safeName=(value:unknown)=>{
      const name=typeof value==='string'?value.trim():'';
      return name&&!name.includes('@')&&!/^[+0-9 -]{7,}$/.test(name)?name.slice(0,60):'';
    };
    // Do not replace a valid saved public name on every sign-in. Legacy
    // profiles opt in to the directory through their own signed-in account.
    const storedPublic=publicProfile.get('name');
    const existingName=typeof storedPublic==='string'&&storedPublic.length<=60?safeName(storedPublic):'';
    const name=existingName||safeName(display)||safeName(old.get('name'))||safeName(user.displayName)||'Member '+uid.slice(0,5);
    if(old.exists()&&existingName)return;
    const batch=writeBatch(this.db);
    if(!old.exists())batch.set(ref,{uid,name,email:user.email||'',blocked:[],createdAt:serverTimestamp()});
    if(!existingName)batch.set(publicRef,{name},{merge:true});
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
