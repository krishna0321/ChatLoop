import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../chats/icon';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'cl-settings-navigation',
  imports: [RouterLink, Icon],
  styleUrl: './settings-navigation.css',
  template: `
    <nav aria-label="Workspace settings navigation">
      <div class="nav-head">
        <a class="nav-return" [routerLink]="review ? '/demo' : '/app/chats'" [attr.aria-label]="returnLabel">
          <img width="30" alt="" src="assets/loop.svg" /><span>{{returnLabel}}</span><cl-icon name="ChevronLeft" />
        </a>
        <button type="button" class="menu-toggle" aria-label="Workspace menu" [attr.aria-expanded]="expanded" (click)="expanded=!expanded">
          <cl-icon [name]="expanded?'X':'Menu'" /><span>{{expanded?'Close':'Menu'}}</span>
        </button>
      </div>
      <div class="nav-stack" [class.expanded]="expanded" (click)="expanded=false">
        @if (!review) {
          <p>Workspace</p>
          <a routerLink="/app/users" [attr.aria-current]="active==='users'?'page':null"><cl-icon name="Users" />People</a>
          <a routerLink="/app/contact" [attr.aria-current]="active==='contact'?'page':null"><cl-icon name="Contact" />Contacts</a>
          <a routerLink="/app/new-group" [attr.aria-current]="active==='create'?'page':null"><cl-icon name="Plus" />New group/channel</a>
          <a routerLink="/app/space" [attr.aria-current]="active==='space'?'page':null"><cl-icon name="Bookmark" />LoopSpace</a>
          <p>Your preferences</p>
          <a routerLink="/app/profile" [attr.aria-current]="active==='profile'?'page':null"><cl-icon name="UserRound" />Profile</a>
          <a routerLink="/app/studio" [attr.aria-current]="active==='studio'?'page':null"><cl-icon name="Settings" />LoopStudio</a>
          <a routerLink="/app/settings" aria-label="Settings" [attr.aria-current]="active==='settings'?'page':null"><cl-icon name="ShieldCheck" /><span>Settings</span><small>LoopShield</small></a>
          <a routerLink="/app/settings" [queryParams]="{section:'notifications'}" [attr.aria-current]="active==='notifications'?'page':null"><cl-icon name="Bell" />Notifications</a>
          <a routerLink="/app/settings" [queryParams]="{section:'storage'}" [attr.aria-current]="active==='storage'?'page':null"><cl-icon name="Download" />Data & storage</a>
          <a routerLink="/app/settings" [queryParams]="{section:'folders'}" [attr.aria-current]="active==='folders'?'page':null"><cl-icon name="Archive" />Folders & focus</a>
          <a routerLink="/app/about" [attr.aria-current]="active==='about'?'page':null"><cl-icon name="Info" />About ChatLoop</a>
          <a routerLink="/app/faq" [attr.aria-current]="active==='faq'?'page':null"><cl-icon name="Info" />Help</a>
        } @else {
          <p>Explore the guest workspace</p>
          @if(isolatedReview){<a routerLink="/demo/find" [attr.aria-current]="active==='find'?'page':null"><cl-icon name="Search" />LoopFind</a>
          <a routerLink="/demo/focus" [attr.aria-current]="active==='focus'?'page':null"><cl-icon name="BellOff" />LoopFocus</a>
          <a routerLink="/demo/space" [attr.aria-current]="active==='space'?'page':null"><cl-icon name="Bookmark" />LoopSpace</a>}
          <a routerLink="/demo/studio" [attr.aria-current]="active==='studio'?'page':null"><cl-icon name="Settings" />LoopStudio</a>
          @if(isolatedReview){<a routerLink="/demo/shield" [attr.aria-current]="active==='settings'?'page':null"><cl-icon name="ShieldCheck" />LoopShield</a>}@else{<a routerLink="/login"><cl-icon name="UserRound" />Sign in for private workspace</a>}
        }
      </div>
    </nav>
  `,
})
export class SettingsNavigation {
  @Input() active = '';
  @Input() review = false;
  @Input() returnLabel = 'Inbox';
  readonly isolatedReview = environment.firebase.projectId === 'demo-chatloop-preview';
  expanded = false;
}
