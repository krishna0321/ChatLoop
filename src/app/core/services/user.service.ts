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
  runTransaction,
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
    const safeName=(value:unknown)=>{
      const name=typeof value==='string'?value.trim():'';
      return name&&!name.includes('@')&&!/^[+0-9 -]{7,}$/.test(name)?name.slice(0,60):'';
    };
    // A server transaction avoids replacing a profile created or edited by
    // another signed-in tab between the read and write. Only the user's own
    // minimal directory name is initialized; private legacy fields stay private.
    await runTransaction(this.db,async tx=>{
      if(this.auth.currentUser?.uid!==uid)throw Error('Session changed');
      const old=await tx.get(ref),publicProfile=await tx.get(publicRef);
      const storedPublic=publicProfile.get('name');
      const existingName=typeof storedPublic==='string'&&storedPublic.length<=60?safeName(storedPublic):'';
      const name=existingName||safeName(display)||safeName(old.get('name'))||safeName(user.displayName)||'Member '+uid.slice(0,5);
      if(this.auth.currentUser?.uid!==uid)throw Error('Session changed');
      if(!old.exists())tx.set(ref,{uid,name,email:user.email||'',blocked:[],createdAt:serverTimestamp()});
      // Auth owns only this private email field. After a confirmed email
      // change, sync the verified address on the next successful sign-in.
      else if(user.emailVerified&&user.email&&old.get('email')!==user.email)tx.update(ref,{email:user.email});
      if(!existingName)tx.set(publicRef,{name},{merge:true});
    });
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
