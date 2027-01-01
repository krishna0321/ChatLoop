import { features } from '../../../features-config';
import { environment } from '../../../../environments/environment';
import { Auth } from '@angular/fire/auth';
import { confirmPasswordReset, applyActionCode } from 'firebase/auth';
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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
  auth = inject(Auth);
  readonly review=features.authenticatedReview;
  flags = environment.emulate ? { google: true, github: true } : features;
  get params() { return this.route.snapshot.queryParamMap; }
  get returnPath() { return safeReturnUrl(this.params.get('returnTo')); }
  get returnQuery() { return this.returnPath ? { returnTo: this.returnPath } : {}; }
  action = this.mode === 'action';
  get verification() { return this.params.get('mode') === 'verifyEmail'; }
  email = '';
  password = '';
  name = '';
  remember = false;
  visible = false;
  busy = false;
  get strength() {
    const p = this.password;
    // Length is mandatory; complexity hints are an estimate, never a guarantee.
    if (p.length < 12) return 0;
    return (
      Number(p.length >= 12) +
      Number(/[A-Z]/.test(p) && /[a-z]/.test(p)) +
      Number(/[0-9]/.test(p)) +
      Number(/[^a-zA-Z0-9]/.test(p))
    );
  }
  get strengthLabel() {
    return ['Too short', 'Fair', 'Good', 'Strong', 'Very strong'][
      this.strength
    ];
  }
  error = '';
  success = false;
  constructor() {
    if (this.action) this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(() => {
      this.password = '';
      this.visible = false;
      this.error = '';
      this.success = false;
    });
  }
  async submit(method: 'email' | 'google' | 'github' = 'email') {
    if (this.busy) return;
    if (this.register && method === 'email' && this.name.trim().length < 2) {
      this.error = 'Use at least two characters in your display name.';
      return;
    }
    const destination = this.returnPath || defaultReturnUrl;
    const actionParams = this.params;
    this.busy = true;
    this.error = '';
    try {
      if (this.action) {
        const code = actionParams.get('oobCode') || '';
        if (actionParams.get('mode') === 'verifyEmail') await applyActionCode(this.auth, code);
        else if (actionParams.get('mode') === 'resetPassword')
          await confirmPasswordReset(this.auth, code, this.password);
        else throw Error();
        if (this.params.get('mode') === actionParams.get('mode') && this.params.get('oobCode') === actionParams.get('oobCode')) this.success = true;
        return;
      }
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
      if (this.action && (this.params.get('mode') !== actionParams.get('mode') || this.params.get('oobCode') !== actionParams.get('oobCode'))) return;
      this.error = this.action
        ? 'This link could not be used. Request a fresh one or check the password.'
        : this.api.getErrorMessage(e);
    } finally {
      this.busy = false;
      this.view.markForCheck();
    }
  }
}
