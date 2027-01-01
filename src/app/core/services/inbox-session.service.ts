import { Injectable } from '@angular/core';
import { Auth, onAuthStateChanged } from 'firebase/auth';
import type { InboxViewState } from './guest-session.service';

type InboxSession = { uid: string; folderOrder: string[]; view?: InboxViewState };

/** Private browser-tab memory only. No storage or network queries, cleared on
 * sign out/UID change. Existing assigned folders are still Firestore preferences. */
@Injectable({providedIn:'root'})
export class InboxSessionService {
  private current?: InboxSession;
  private listening = false;
  activate(uid:string, auth:Auth): InboxSession {
    if(!this.listening){
      this.listening=true;
      onAuthStateChanged(auth,user=>{
        if(this.current?.uid!==user?.uid)this.current=undefined;
      });
    }
    if(this.current?.uid!==uid)this.current={uid,folderOrder:[]};
    return this.current;
  }
  remember(uid:string,view:InboxViewState){
    if(this.current?.uid===uid)this.current.view=view;
  }
}
