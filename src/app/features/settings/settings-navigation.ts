import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../chats/icon';

/** Compact contextual controls inside the persistent inbox overlay. */
@Component({
  selector:'cl-settings-navigation',
  imports:[RouterLink,Icon],
  styleUrl:'./settings-navigation.css',
  template:`
    <nav aria-label="Workspace settings navigation">
      <a [routerLink]="review?'/demo':'/app/chats'" queryParamsHandling="merge" [queryParams]="{section:null}" aria-label="Messages"><cl-icon name="MessagesSquare" /><span>Messages</span></a>
      <a [routerLink]="review?'/demo/space':'/app/space'" queryParamsHandling="merge" [queryParams]="{section:null}" [attr.aria-current]="active==='space'?'page':null"><cl-icon name="FileText" />LoopSpace</a>
      <a [routerLink]="review?'/demo/shield':'/app/settings'" [queryParams]="{section:'appearance'}" queryParamsHandling="merge" aria-label="LoopStudio" [attr.aria-current]="active==='studio'||active==='appearance'?'page':null"><cl-icon name="Settings" />Appearance</a>
      <a [routerLink]="review?'/demo/shield':'/app/settings'" [queryParams]="{section:null}" queryParamsHandling="merge" [attr.aria-label]="review?'Privacy LoopShield':'Settings'" [attr.aria-current]="active==='settings'?'page':null"><cl-icon name="ShieldCheck" />{{review?'Privacy':'Settings'}}</a>
      @if(!review){
        <a routerLink="/app/profile" queryParamsHandling="merge" [queryParams]="{section:null}" [attr.aria-current]="active==='profile'?'page':null"><cl-icon name="UserRound" />Profile</a>
        <a routerLink="/app/users" queryParamsHandling="merge" [queryParams]="{section:null}" [attr.aria-current]="active==='users'?'page':null"><cl-icon name="Users" />People</a>
        <a routerLink="/app/contact" queryParamsHandling="merge" [queryParams]="{section:null}" [attr.aria-current]="active==='contact'?'page':null"><cl-icon name="Contact" />Contacts</a>
      }
      <a [routerLink]="review?'/demo/shield':'/app/settings'" [queryParams]="{section:'notifications'}" queryParamsHandling="merge" [attr.aria-current]="active==='notifications'?'page':null"><cl-icon name="Bell" />Notifications</a>
      <a [routerLink]="review?'/demo/shield':'/app/settings'" [queryParams]="{section:'storage'}" queryParamsHandling="merge" [attr.aria-current]="active==='storage'?'page':null"><cl-icon name="Download" />Data &amp; storage</a>
      <a [routerLink]="review?'/demo/shield':'/app/settings'" [queryParams]="{section:'folders'}" queryParamsHandling="merge" [attr.aria-current]="active==='folders'?'page':null"><cl-icon name="Archive" />Folders &amp; focus</a>
      <a [routerLink]="review?'/demo':'/app/chats'" [queryParams]="{section:null,feature:'find'}" queryParamsHandling="merge" title="LoopFind"><cl-icon name="Search" />LoopFind</a>
      <a [routerLink]="review?'/demo':'/app/chats'" [queryParams]="{section:null,feature:'focus'}" queryParamsHandling="merge" title="LoopFocus"><cl-icon name="BellOff" />LoopFocus</a>
      @if(!review){<a routerLink="/app/about" queryParamsHandling="merge" [queryParams]="{section:null}"><cl-icon name="Info" />About ChatLoop</a><a routerLink="/app/faq" queryParamsHandling="merge" [queryParams]="{section:null}"><cl-icon name="Info" />Help</a>}
    </nav>
  `,
})
export class SettingsNavigation {
  @Input() active='';
  @Input() review=false;
  @Input() returnLabel='Inbox';
}
