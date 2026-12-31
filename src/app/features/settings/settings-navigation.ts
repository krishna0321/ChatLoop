import { Component, Input, Injector, inject, ViewChild, ElementRef } from '@angular/core';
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
          <img width="30" alt="" src="assets/loop.svg" /><span>{{returnLabel}}</span><cl-icon name="ChevronLeft" />
        </a>
        <button #menuToggle type="button" class="menu-toggle" aria-label="Workspace menu" [attr.aria-expanded]="expanded" [attr.aria-controls]="stackId" (click)="toggleMenu()">
          <cl-icon [name]="expanded?'X':'Menu'" /><span>{{expanded?'Close':'Menu'}}</span>
        </button>
      </div>
      <div class="nav-stack" [id]="stackId" [class.expanded]="expanded" (click)="closeMenu()">
        @if (!review) {
          <p>Account & preferences</p>
          <a routerLink="/app/profile" [attr.aria-current]="active==='profile'?'page':null"><cl-icon name="UserRound" /><span>Profile</span></a>
          <a routerLink="/app/settings" [queryParams]="{section:'appearance'}" aria-label="LoopStudio" [attr.aria-current]="active==='studio'||active==='appearance'?'page':null"><cl-icon name="Settings" /><span>Appearance</span><small>LoopStudio</small></a>
          <a routerLink="/app/settings" aria-label="Settings" [attr.aria-current]="active==='settings'?'page':null"><cl-icon name="ShieldCheck" /><span>Settings</span><small>LoopShield</small></a>
          <a routerLink="/app/settings" [queryParams]="{section:'notifications'}" [attr.aria-current]="active==='notifications'?'page':null"><cl-icon name="Bell" /><span>Notifications</span></a>
          <a routerLink="/app/contact" [attr.aria-current]="active==='contact'?'page':null"><cl-icon name="Contact" /><span>Contacts</span></a>
          <a routerLink="/app/settings" [queryParams]="{section:'storage'}" [attr.aria-current]="active==='storage'?'page':null"><cl-icon name="Download" /><span>Data & storage</span></a>
          <a routerLink="/app/settings" [queryParams]="{section:'folders'}" [attr.aria-current]="active==='folders'?'page':null"><cl-icon name="Archive" /><span>Folders & focus</span></a>
          <a routerLink="/app/about" [attr.aria-current]="active==='about'?'page':null"><cl-icon name="Info" /><span>About ChatLoop</span></a>
          <p>Workspace</p>
          <a routerLink="/app/users" [attr.aria-current]="active==='users'?'page':null"><cl-icon name="Users" /><span>People</span></a>
          <a routerLink="/app/new-group" [attr.aria-current]="active==='create'?'page':null"><cl-icon name="Plus" /><span>New group/channel</span></a>
          <a routerLink="/app/chats" [queryParams]="{feature:'find'}"><cl-icon name="Search" /><span>LoopFind</span></a>
          <a routerLink="/app/chats" [queryParams]="{feature:'focus'}"><cl-icon name="BellOff" /><span>LoopFocus</span></a>
          <a routerLink="/app/space" [attr.aria-current]="active==='space'?'page':null"><cl-icon name="Bookmark" /><span>LoopSpace</span></a>
          <a routerLink="/app/faq" [attr.aria-current]="active==='faq'?'page':null"><cl-icon name="Info" /><span>Help</span></a>
        } @else {
          <p>Account & preferences</p>
            <a routerLink="/demo/shield" [queryParams]="{section:'appearance'}" aria-label="LoopStudio" [attr.aria-current]="active==='studio'||active==='appearance'?'page':null"><cl-icon name="Settings" /><span>Appearance</span><small>LoopStudio</small></a>
            <a routerLink="/demo/shield" [attr.aria-current]="active==='settings'?'page':null"><cl-icon name="ShieldCheck" /><span>Privacy</span><small>LoopShield</small></a>
            <a routerLink="/demo/shield" [queryParams]="{section:'notifications'}" [attr.aria-current]="active==='notifications'?'page':null"><cl-icon name="Bell" /><span>Notifications</span></a>
            <a routerLink="/demo/shield" [queryParams]="{section:'storage'}" [attr.aria-current]="active==='storage'?'page':null"><cl-icon name="Download" /><span>Data & storage</span></a>
            <a routerLink="/demo/shield" [queryParams]="{section:'folders'}" [attr.aria-current]="active==='folders'?'page':null"><cl-icon name="Archive" /><span>Folders & focus</span></a>
            <p>Workspace</p>
            <a routerLink="/demo/find" [attr.aria-current]="active==='find'?'page':null"><cl-icon name="Search" /><span>LoopFind</span></a>
            <a routerLink="/demo/focus" [attr.aria-current]="active==='focus'?'page':null"><cl-icon name="BellOff" /><span>LoopFocus</span></a>
            <a routerLink="/demo/space" [attr.aria-current]="active==='space'?'page':null"><cl-icon name="Bookmark" /><span>LoopSpace</span></a>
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
