import { Component, Input, Injector, inject, ViewChild, ElementRef, HostBinding } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../chats/icon';
import { GuestSessionService } from '../../core/services/guest-session.service';

let nextSettingsStack = 0;

@Component({
  selector: 'cl-settings-navigation',
  imports: [RouterLink, Icon],
  styleUrl: './settings-navigation.css',
  template: `
    <nav aria-label="Workspace settings navigation" (keydown.escape)="closeMenu()">
      <div class="nav-head">
        <a class="nav-return" [routerLink]="review ? '/demo' : '/app/chats'" [attr.aria-label]="returnLabel">
          <img width="33" alt="" src="assets/loop.svg" /><span class="brand-copy">ChatLoop<small>{{review?'Guest workspace':'Your workspace'}}</small></span>
        </a>
        <button type="button" class="desktop-toggle" [attr.aria-label]="collapsed?'Expand workspace navigation':'Collapse workspace navigation'" [attr.aria-expanded]="!collapsed" [title]="collapsed?'Expand menu':'Collapse menu'" (click)="toggleDesktop()"><cl-icon [name]="collapsed?'Menu':'ChevronLeft'" /></button>
        <button #menuToggle type="button" class="menu-toggle" aria-label="Workspace menu" [attr.aria-expanded]="expanded" [attr.aria-controls]="stackId" (click)="toggleMenu()">
          <cl-icon [name]="expanded?'X':'Menu'" /><span>{{expanded?'Close':'Menu'}}</span>
        </button>
      </div>
      <div class="nav-stack" [id]="stackId" [class.expanded]="expanded" (click)="closeMenu()">
        @if (!review) {
          <p>Conversations</p>
          <a routerLink="/app/chats" title="Messages" aria-label="Messages"><cl-icon name="MessagesSquare" /><span>Messages</span></a>
          <a routerLink="/app/chats" [queryParams]="{saved:'1'}" title="Saved messages" aria-label="Saved messages"><cl-icon name="Bookmark" /><span>Saved</span></a>
          <a routerLink="/app/chats" [queryParams]="{archive:'1'}" title="Archived chats" aria-label="Archived chats"><cl-icon name="Archive" /><span>Archive</span></a>
          <a routerLink="/app/chats" [queryParams]="{feature:'find'}" title="LoopFind"><cl-icon name="Search" /><span>LoopFind</span></a>
          <a routerLink="/app/chats" [queryParams]="{feature:'focus'}" title="LoopFocus"><cl-icon name="BellOff" /><span>LoopFocus</span></a>
          <p>Workspace</p>
          <a routerLink="/app/settings" [queryParams]="{section:'appearance'}" aria-label="LoopStudio" [attr.aria-current]="active==='studio'||active==='appearance'?'page':null" title="Appearance · LoopStudio"><cl-icon name="Settings" /><span>LoopStudio</span></a>
          <a routerLink="/app/space" [attr.aria-current]="active==='space'?'page':null" title="LoopSpace"><cl-icon name="FileText" /><span>LoopSpace</span></a>
          <p>People</p>
          <a routerLink="/app/users" [attr.aria-current]="active==='users'?'page':null" title="People"><cl-icon name="Users" /><span>People</span></a>
          <a routerLink="/app/contact" [attr.aria-current]="active==='contact'?'page':null" title="Contacts"><cl-icon name="Contact" /><span>Contacts</span></a>
          <a routerLink="/app/new-group" [attr.aria-current]="active==='create'?'page':null" title="New group/channel"><cl-icon name="Plus" /><span>New group/channel</span></a>
          <p>Account & preferences</p>
          <a routerLink="/app/settings" aria-label="Settings" [attr.aria-current]="active==='settings'?'page':null" title="Settings · LoopShield"><cl-icon name="ShieldCheck" /><span>Settings</span></a>
          <a routerLink="/app/profile" [attr.aria-current]="active==='profile'?'page':null" title="Profile"><cl-icon name="UserRound" /><span>Profile</span></a>
          <a routerLink="/app/settings" [queryParams]="{section:'notifications'}" [attr.aria-current]="active==='notifications'?'page':null" title="Notifications"><cl-icon name="Bell" /><span>Notifications</span></a>
          <a routerLink="/app/settings" [queryParams]="{section:'storage'}" [attr.aria-current]="active==='storage'?'page':null" title="Data & storage"><cl-icon name="Download" /><span>Data & storage</span></a>
          <a routerLink="/app/settings" [queryParams]="{section:'folders'}" [attr.aria-current]="active==='folders'?'page':null" title="Folders & focus"><cl-icon name="Archive" /><span>Folders & focus</span></a>
          <a routerLink="/app/about" [attr.aria-current]="active==='about'?'page':null" title="About ChatLoop"><cl-icon name="Info" /><span>About ChatLoop</span></a>
          <a routerLink="/app/faq" [attr.aria-current]="active==='faq'?'page':null" title="Help"><cl-icon name="Info" /><span>Help</span></a>
        } @else {
          <p>Conversations</p>
          <a routerLink="/demo" title="Messages" aria-label="Messages"><cl-icon name="MessagesSquare" /><span>Messages</span></a>
          <a routerLink="/demo/find" [attr.aria-current]="active==='find'?'page':null" title="LoopFind"><cl-icon name="Search" /><span>LoopFind</span></a>
          <a routerLink="/demo/focus" [attr.aria-current]="active==='focus'?'page':null" title="LoopFocus"><cl-icon name="BellOff" /><span>LoopFocus</span></a>
          <p>Workspace</p>
          <a routerLink="/demo/shield" [queryParams]="{section:'appearance'}" aria-label="LoopStudio" [attr.aria-current]="active==='studio'||active==='appearance'?'page':null" title="Appearance · LoopStudio"><cl-icon name="Settings" /><span>LoopStudio</span></a>
          <a routerLink="/demo/space" [attr.aria-current]="active==='space'?'page':null" title="LoopSpace"><cl-icon name="FileText" /><span>LoopSpace</span></a>
          <p>Account & preferences</p>
          <a routerLink="/demo/shield" aria-label="Privacy LoopShield" [attr.aria-current]="active==='settings'?'page':null" title="Privacy · LoopShield"><cl-icon name="ShieldCheck" /><span>Privacy</span></a>
          <a routerLink="/demo/shield" [queryParams]="{section:'notifications'}" [attr.aria-current]="active==='notifications'?'page':null" title="Notifications"><cl-icon name="Bell" /><span>Notifications</span></a>
          <a routerLink="/demo/shield" [queryParams]="{section:'storage'}" [attr.aria-current]="active==='storage'?'page':null" title="Data & storage"><cl-icon name="Download" /><span>Data & storage</span></a>
          <a routerLink="/demo/shield" [queryParams]="{section:'folders'}" [attr.aria-current]="active==='folders'?'page':null" title="Folders & focus"><cl-icon name="Archive" /><span>Folders & focus</span></a>
          <a routerLink="/login" (click)="exitGuest()" title="Clears guest session" aria-label="Exit guest — clears guest session"><cl-icon name="LogOut" /><span>Exit guest</span></a>
        }
      </div>
    </nav>
  `,
})
export class SettingsNavigation {
  @Input() active = '';
  @Input() review = false;
  @Input() returnLabel = 'Inbox';
  private injector = inject(Injector);
  exitGuest() { this.injector.get(GuestSessionService).reset(); }
  readonly stackId = 'settings-stack-' + ++nextSettingsStack;
  @ViewChild('menuToggle') menuToggle?: ElementRef<HTMLButtonElement>;
  expanded = false;
  @HostBinding('class.nav-collapsed') collapsed = this.loadCollapsed();
  private loadCollapsed() { try {const shared=sessionStorage.getItem('chatloop-workspace-nav');if(shared)return shared==='collapsed';const stored=localStorage.getItem('chatloop_rail_expanded');if(stored!==null)return stored==='0';} catch {} return innerWidth<1200; }
  toggleDesktop() {
    this.collapsed=!this.collapsed;
    try {sessionStorage.setItem('chatloop-workspace-nav',this.collapsed?'collapsed':'expanded');localStorage.setItem('chatloop_rail_expanded',this.collapsed?'0':'1');} catch {}
  }
  toggleMenu() { if(this.expanded) this.closeMenu(); else this.expanded = true; }
  closeMenu() {
    if (!this.expanded) return;
    this.expanded = false;
    requestAnimationFrame(() => {
      const button = this.menuToggle?.nativeElement;
      if (button?.isConnected) button.focus();
    });
  }
}
