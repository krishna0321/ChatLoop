import { Location } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnDestroy } from '@angular/core';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Auth } from '@angular/fire/auth';
import { applyActionCode, checkActionCode, confirmPasswordReset, reload, signOut, sendPasswordResetEmail, type User } from 'firebase/auth';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { environment } from '../../../../environments/environment';
import { features } from '../../../features-config';
import { emailActionOperations, parseEmailAction, type EmailActionMode, type EmailActionLink } from '../../../core/guards/email-action';
import { defaultReturnUrl } from '../../../core/guards/return-path';
import { passwordStrength,passwordStrengthLabel,validNewPassword } from '../../../core/services/password-policy';
import { Icon } from '../../chats/icon';

const copy:Record<EmailActionMode,{title:string;intro:string;button:string;done:string;detail:string}>={
  resetPassword:{title:'Choose a new password',intro:'Create a unique password for your ChatLoop account.',button:'Save password',done:'Password updated.',detail:'Use your new password the next time you sign in.'},
  verifyEmail:{title:'Verify your email',intro:'Confirm this address belongs to you.',button:'Verify email',done:'Email verified.',detail:'Your email address is confirmed. You can return to ChatLoop.'},
  verifyAndChangeEmail:{title:'Confirm your new email',intro:'This will change the email associated with your existing account. Your conversations stay linked to the same account.',button:'Confirm email change',done:'Email address updated.',detail:'Sign in using your new email address.'},
  recoverEmail:{title:'Restore your email address',intro:'If you did not request an email change, restore the previous address on your existing account.',button:'Restore email',done:'Email address restored.',detail:'If you suspect unauthorized access, request a password reset and review connected sign-in methods.'},
};
@Component({selector:'cl-email-action',imports:[FormsModule,RouterLink,Icon],templateUrl:'./email-action.component.html'})
export class EmailActionComponent implements OnDestroy{
  private auth=inject(Auth);
  private route=inject(ActivatedRoute);
  private router=inject(Router);
  private location=inject(Location);
  private view=inject(ChangeDetectorRef);
  private link:EmailActionLink|null=null;
  private epoch=0;
  private email='';
  private previousEmail='';
  private recoveryEmail='';
  private operationBusy=false;
  mode:EmailActionMode|null=null;
  returnTo=defaultReturnUrl;
  state:'checking'|'ready'|'invalid'|'retry'|'success'='checking';
  busy=false;
  error='';
  password='';
  confirmation='';
  visible=false;
  confirmVisible=false;
  resetSent=false;
  sessionRemaining=false;
  get content(){return this.mode?copy[this.mode]:null;}
  get strength(){return passwordStrength(this.password);}
  get strengthLabel(){return passwordStrengthLabel(this.password);}
  get passwordValid(){return validNewPassword(this.password,this.confirmation);}
  get maskedEmail(){return this.mask(this.email);}
  get maskedPrevious(){return this.mask(this.previousEmail);}
  private mask(email:string):string{
    const at=email.lastIndexOf('@');
    return at>0?email.slice(0,1)+'•••'+email.slice(at):'';
  }
  constructor(){
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params=>{
      const epoch=++this.epoch;
      this.clearPasswords();
      this.mode=null;this.error='';this.busy=false;this.state='checking';this.resetSent=false;this.sessionRemaining=false;
      this.email=this.previousEmail=this.recoveryEmail='';
      this.link=features.authenticatedReview?null:parseEmailAction(params,location.origin,environment.firebase.apiKey,environment.emulate);
      // Tokens stay only in component memory after parsing. Do not replace the
      // router's logical URL or propagate a bearer code to any other link.
      this.location.replaceState(this.route.snapshot.routeConfig?.path==='auth/action'?'/auth/action':'/action','',history.state);
      if(!this.link){this.state='invalid';this.error='This link is incomplete or unsupported. Open the original ChatLoop email or request a new link.';return;}
      this.mode=this.link.mode;this.returnTo=this.link.returnTo;
      void this.check(epoch,this.link);
    });
  }
  private clearPasswords(){this.password=this.confirmation='';this.visible=this.confirmVisible=false;}
  private describe(error:unknown){
    const code=(error as {code?:string})?.code;
    if(code==='auth/expired-action-code')return 'This link has expired. Request a fresh email and try again.';
    if(code==='auth/invalid-action-code'||code==='auth/user-not-found'||code==='auth/user-disabled')return 'This link is invalid, already used, or no longer available. Request a fresh email.';
    if(code==='auth/weak-password'||code==='auth/password-does-not-meet-requirements')return 'Choose a stronger password that meets the account policy.';
    if(code==='auth/email-already-in-use')return 'The email address can no longer be used for this change. Sign in with your original method.';
    if(code==='auth/network-request-failed')return 'Could not reach ChatLoop authentication. Check your connection and retry.';
    if(code==='auth/too-many-requests')return 'Too many attempts. Wait a little before trying again.';
    return 'This account action could not be completed. Request a fresh link or try again later.';
  }
  private async check(epoch:number,link:EmailActionLink){
    this.state='checking';this.error='';
    try{
      const info=await checkActionCode(this.auth,link.code);
      if(epoch!==this.epoch)return;
      // Match the action requested in the URL to the server-verified type.
      if(info.operation!==emailActionOperations[link.mode]||!info.data.email){
        this.state='invalid';this.error='This link does not match the requested ChatLoop account action. Request a new link.';this.link=null;return;
      }
      this.email=info.data.email;this.previousEmail=info.data.previousEmail||'';
      this.state='ready';
    }catch(error){
      if(epoch!==this.epoch)return;
      this.error=this.describe(error);
      if((error as {code?:string})?.code==='auth/network-request-failed')this.state='retry';
      else{this.state='invalid';this.link=null;}
    }finally{if(epoch===this.epoch)this.view.markForCheck();}
  }
  retry(){
    if(!this.link||this.busy||this.operationBusy||this.state!=='retry')return;
    void this.check(this.epoch,this.link);
  }
  private matchesEmail(user:User|null,emails:string[]):boolean {
    const value=user?.email?.toLowerCase();
    return !!value&&emails.some(email=>email.toLowerCase()===value);
  }
  private async settleSession(current:User|null,mode:EmailActionMode,emails:string[],epoch:number){
    // An email action may be opened immediately while persisted Auth state
    // is restoring. Never act on an unrelated session or announce success
    // before the matching session has finished its transition.
    if(!current||epoch!==this.epoch||this.auth.currentUser?.uid!==current.uid)return;
    let matches=this.matchesEmail(current,emails);
    if(mode==='recoverEmail'&&!matches){
      // Recovery codes may not include the pre-recovery address (the local
      // Auth emulator is one example). Reload ONLY the captured session
      // after redemption, then identify it by the restored verified email.
      // A revoked token may also cause Auth to clear the session itself.
      try{await reload(current);}catch{/* Session may remain unrelated or unavailable. */}
      if(epoch!==this.epoch||this.auth.currentUser?.uid!==current.uid)return;
      matches=this.matchesEmail(this.auth.currentUser,emails);
    }
    if(!matches||epoch!==this.epoch||this.auth.currentUser?.uid!==current.uid)return;
    try{
      if(mode==='verifyEmail')await reload(current);
      else await signOut(this.auth);
    }catch{/* The server action has already succeeded; do not present it as invalid. */}
  }
  async submit(){
    const link=this.link,epoch=this.epoch;
    if(!link||this.state!=='ready'||this.busy||this.operationBusy)return;
    if(link.mode==='resetPassword'&&!this.passwordValid){this.error='Enter at least 12 characters and make sure both passwords match.';return;}
    this.busy=this.operationBusy=true;this.error='';
    const emails=[this.email,this.previousEmail];
    try{
      await this.auth.authStateReady();
      if(epoch!==this.epoch)return;
      const current=this.auth.currentUser;
      if(link.mode==='resetPassword')await confirmPasswordReset(this.auth,link.code,this.password);
      else await applyActionCode(this.auth,link.code);
      if(epoch!==this.epoch)return;
      this.link=null;this.clearPasswords();
      if(link.mode==='recoverEmail')this.recoveryEmail=this.email;
      await this.settleSession(current,link.mode,emails,epoch);
      if(epoch!==this.epoch)return;
      this.sessionRemaining=link.mode!=='verifyEmail'&&!!this.auth.currentUser;
      this.state='success';
    }catch(error){
      if(epoch!==this.epoch)return;
      this.error=this.describe(error);
      const code=(error as {code?:string})?.code;
      if(['auth/invalid-action-code','auth/expired-action-code','auth/user-not-found','auth/user-disabled','auth/email-already-in-use'].includes(code||'')){
        this.state='invalid';this.link=null;
      }
    }finally{
      this.operationBusy=false;
      if(epoch===this.epoch){this.busy=false;this.clearPasswords();this.view.markForCheck();}
    }
  }
  async signOutAndContinue(){
    if(this.busy||this.state!=='success'||!this.sessionRemaining)return;
    this.busy=true;this.error='';
    try{
      // An unrelated or unidentifiable session remains undisturbed unless
      // the user explicitly chooses to leave it.
      await signOut(this.auth);
      this.sessionRemaining=false;
      await this.router.navigate(['/login'],{queryParams:{returnTo:this.returnTo},replaceUrl:true});
    }catch{this.error='Could not sign out. Please try again before changing accounts.';}
    finally{this.busy=false;this.view.markForCheck();}
  }
  async requestRecoveryReset(){
    // A recovery action restores the old address only. A subsequent password
    // reset is an explicit separate user action, with generic send feedback.
    if(features.authenticatedReview||this.mode!=='recoverEmail'||this.state!=='success'||!this.recoveryEmail||this.busy||this.resetSent)return;
    this.busy=true;this.error='';
    try{
      await sendPasswordResetEmail(this.auth,this.recoveryEmail,{url:location.origin+defaultReturnUrl,handleCodeInApp:false});
      this.resetSent=true;this.recoveryEmail='';
    }catch(error){this.error=this.describe(error);}
    finally{this.busy=false;this.view.markForCheck();}
  }
  ngOnDestroy(){this.epoch++;this.link=null;this.email=this.previousEmail=this.recoveryEmail='';this.clearPasswords();}
}
