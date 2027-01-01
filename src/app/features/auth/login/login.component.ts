import { features } from '../../../features-config';
import { environment } from '../../../../environments/environment';
import {
  ChangeDetectorRef,
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { defaultReturnUrl, safeReturnUrl } from '../../../core/guards/return-path';
import { passwordStrength,passwordStrengthLabel,validNewPassword } from '../../../core/services/password-policy';
@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class LoginComponent {
  private view = inject(ChangeDetectorRef);
  private api = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  mode = this.route.snapshot.routeConfig?.path;
  register = this.mode === 'register';
  reset = this.mode === 'forgot-password';
  readonly review=features.authenticatedReview;
  flags = environment.emulate ? { google: true, github: true } : features;
  get params() { return this.route.snapshot.queryParamMap; }
  get returnPath() { return safeReturnUrl(this.params.get('returnTo')); }
  get returnQuery() { return this.returnPath ? { returnTo: this.returnPath } : {}; }
  email = '';
  password = '';
  confirmation='';
  confirmVisible=false;
  name = '';
  remember = false;
  visible = false;
  busy = false;
  get strength(){return passwordStrength(this.password);}
  get strengthLabel(){return passwordStrengthLabel(this.password);}
  error = '';
  success = false;
  async submit(method: 'email' | 'google' | 'github' = 'email') {
    if (this.busy) return;
    if (this.register && method === 'email' && this.name.trim().length < 2) {
      this.error = 'Use at least two characters in your display name.';
      return;
    }
    if(this.register&&method==='email'&&!validNewPassword(this.password,this.confirmation)){
      this.error='Enter at least 12 characters and make sure both passwords match.';return;
    }
    const destination = this.returnPath || defaultReturnUrl;
    this.busy = true;
    this.error = '';
    try {
      if (this.reset) {
        await this.api.forgotPassword(this.email);
        this.success = true;
        return;
      }
      await this.api.enter(
        this.register && method === 'email' ? 'register' : method,
        this.email,
        this.password,
        this.remember,
        this.name,
      );
      await this.router.navigateByUrl(destination, { replaceUrl: true });
    } catch (e) {
      this.error = this.api.getErrorMessage(e);
    } finally {
      this.password=this.confirmation='';
      this.visible=this.confirmVisible=false;
      this.busy = false;
      this.view.markForCheck();
    }
  }
}
