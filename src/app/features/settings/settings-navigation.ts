import { Component, ElementRef, HostListener, Input, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../chats/icon';

/** Contextual settings destinations; inbox controls stay in the inbox. */
@Component({
  selector:'cl-settings-navigation',
  imports:[RouterLink,Icon],
  styleUrl:'./settings-navigation.css',
  template:`
    <nav aria-label="Workspace settings navigation">
      <div class="section-tabs">
        <a [routerLink]="review?'/demo/shield':'/app/settings'" [queryParams]="{section:'appearance'}" queryParamsHandling="merge" aria-label="LoopStudio" [attr.aria-current]="active==='studio'||active==='appearance'?'page':null"><cl-icon name="Settings" />Appearance</a>
        <a [routerLink]="review?'/demo/shield':'/app/settings'" [queryParams]="{section:null}" queryParamsHandling="merge" [attr.aria-label]="review?'Privacy LoopShield':'Settings'" [attr.aria-current]="active==='settings'?'page':null"><cl-icon name="ShieldCheck" />{{review?'Privacy':'Settings'}}</a>
        <a [routerLink]="review?'/demo/shield':'/app/settings'" [queryParams]="{section:'notifications'}" queryParamsHandling="merge" [attr.aria-current]="active==='notifications'?'page':null"><cl-icon name="Bell" />Notifications</a>
        <a [routerLink]="review?'/demo/shield':'/app/settings'" [queryParams]="{section:'storage'}" queryParamsHandling="merge" aria-label="Data & storage" [attr.aria-current]="active==='storage'?'page':null"><cl-icon name="Download" />Storage</a>
        <a [routerLink]="review?'/demo/shield':'/app/settings'" [queryParams]="{section:'folders'}" queryParamsHandling="merge" aria-label="Folders & focus" [attr.aria-current]="active==='folders'?'page':null"><cl-icon name="Archive" />Folders</a>
      </div>
      <details #more class="more-sections" (keydown.escape)="closeMore($event)">
        <summary aria-label="More workspace sections"><cl-icon name="Menu" /><span>More</span><cl-icon name="ChevronDown" /></summary>
        <div class="section-menu" (click)="closeMore()">
          <p>Workspace</p>
          <a [routerLink]="review?'/demo/space':'/app/space'" queryParamsHandling="merge" [queryParams]="{section:null}" [attr.aria-current]="active==='space'?'page':null"><cl-icon name="FileText" />LoopSpace</a>
          @if(!review){
            <a routerLink="/app/profile" queryParamsHandling="merge" [queryParams]="{section:null}" [attr.aria-current]="active==='profile'?'page':null"><cl-icon name="UserRound" />Profile</a>
            <a routerLink="/app/users" queryParamsHandling="merge" [queryParams]="{section:null}" [attr.aria-current]="active==='users'?'page':null"><cl-icon name="Users" />People</a>
            <a routerLink="/app/contact" queryParamsHandling="merge" [queryParams]="{section:null}" [attr.aria-current]="active==='contact'?'page':null"><cl-icon name="Contact" />Contacts</a>
            <p>Information</p>
            <a routerLink="/app/about" queryParamsHandling="merge" [queryParams]="{section:null}" [attr.aria-current]="active==='about'?'page':null"><cl-icon name="Info" />About ChatLoop</a>
            <a routerLink="/app/faq" queryParamsHandling="merge" [queryParams]="{section:null}" [attr.aria-current]="active==='faq'?'page':null"><cl-icon name="Info" />Help</a>
          }
        </div>
      </details>
    </nav>
  `,
})
export class SettingsNavigation {
  @Input() active='';
  @Input() review=false;
  @ViewChild('more') more?:ElementRef<HTMLDetailsElement>;
  closeMore(event?:Event){
    const details=this.more?.nativeElement;
    if(!details?.open)return;
    details.open=false;
    if(event){ event.preventDefault();event.stopPropagation();details.querySelector('summary')?.focus(); }
  }
  @HostListener('document:pointerdown',['$event']) closeOutside(event:PointerEvent){
    const details=this.more?.nativeElement;
    if(details?.open && event.target instanceof Node && !details.contains(event.target))this.closeMore();
  }
}
