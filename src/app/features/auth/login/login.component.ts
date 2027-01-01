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
  mode = inject(ActivatedRoute).snapshot.routeConfig?.path;
  register = this.mode === 'register';
  reset = this.mode === 'forgot-password';
  auth = inject(Auth);
  flags = environment.emulate ? { google: true, github: true } : features;
  params = inject(ActivatedRoute).snapshot.queryParamMap;
  action = this.mode === 'action';
  verification = this.params.get('mode') === 'verifyEmail';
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
  async submit(method: 'email' | 'google' | 'github' = 'email') {
    if (this.busy) return;
    if (this.register && method === 'email' && this.name.trim().length < 2) {
      this.error = 'Use at least two characters in your display name.';
      return;
    }
    this.busy = true;
    this.error = '';
    try {
      if (this.action) {
        const code = this.params.get('oobCode') || '';
        if (this.verification) await applyActionCode(this.auth, code);
        else if (this.params.get('mode') === 'resetPassword')
          await confirmPasswordReset(this.auth, code, this.password);
        else throw Error();
        this.success = true;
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
      await this.router.navigateByUrl('/app/chats');
    } catch (e) {
      this.error = this.action
        ? 'This link could not be used. Request a fresh one or check the password.'
        : this.api.getErrorMessage(e);
    } finally {
      this.busy = false;
      this.view.markForCheck();
    }
  }
}
