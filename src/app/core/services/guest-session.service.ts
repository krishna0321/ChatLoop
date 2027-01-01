import { Injectable } from '@angular/core';
import type { Kind, Post, Thread } from './chat.service';
import type { SpaceItem } from './private-workspace.service';
import { samples } from '../../features/chats/sample';

export type GuestSample = 'image' | 'pdf';
export type GuestSavedMessage = { kind: Kind; thread: string; message: string };
export type InboxViewState = {
  activeKey: string;
  archive: boolean;
  folder: string;
  tab: string;
  term: string;
  focusMode: boolean;
  mobile: boolean;
  railExpanded?: boolean;
  listScroll?: number;
  messageDistance?: number;
  focusReturn?: Omit<InboxViewState,'focusReturn'>;
};

/**
 * Fictional, tab-memory-only workspace. No backend dependency or persistent
 * storage. SPA navigation retains state; explicit Exit demo or a reload resets.
 * Authenticated conversations never use this service's records.
 */
@Injectable({ providedIn: 'root' })
export class GuestSessionService {
  threads: Thread[] = [];
  posts = new Map<string, Post[]>();
  drafts = new Map<string, string>();
  files = new Map<string, GuestSample>();
  pending = new Map<string, GuestSample>();
  replies = new Map<string,string>();
  saved: GuestSavedMessage[] = [];
  view: InboxViewState = this.initialView();
  folderOrder: string[] = [];
  spaceItems: SpaceItem[] = [];
  shieldPrefs = this.initialShield();
  constructor() { this.reset(); }
  private initialView(): InboxViewState {
    return {activeKey:'', archive:false, folder:'', tab:'All', term:'', focusMode:false, mobile:false};
  }
  private initialShield() {
    return {allowFriendRequests:true, showOnlineStatus:false, readReceipts:true, notifyMessages:true};
  }
  reset() {
    const initial = samples();
    this.threads = initial.threads;
    this.posts = initial.posts;
    this.drafts = new Map();
    this.files = new Map();
    // Every bundled sample attachment has a real metadata entry in the local session.
    for (const posts of initial.posts.values()) for (const post of posts) {
      if (post.fileName === 'lake-postcard.svg' && post.mimeType === 'image/svg+xml') this.files.set(post.id, 'image');
    }
    this.pending = new Map();
    this.replies = new Map();
    this.saved = [];
    this.view = this.initialView();
    this.folderOrder = [];
    this.spaceItems = [
      {id:'note-sample',kind:'note',title:'Weekend ideas',body:'Pack a camera and find a quiet walking trail. Bring a picnic.',done:false},
      {id:'link-sample',kind:'link',title:'Design reference',body:'https://example.invalid/sample',done:false},
      {id:'check-sample',kind:'checklist',title:'Pack the camera',body:'Fictional weekend checklist',done:false},
    ];
    this.shieldPrefs = this.initialShield();
  }
}
