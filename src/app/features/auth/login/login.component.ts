import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
  private api = inject(AuthService);
  private router = inject(Router);
  mode = inject(ActivatedRoute).snapshot.routeConfig?.path;
  register = this.mode === 'register';
  reset = this.mode === 'forgot-password';
  email = '';
  password = '';
  name = '';
  remember = false;
  visible = false;
  busy = false;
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
      this.error = this.api.getErrorMessage(e);
    } finally {
      this.busy = false;
    }
  }
}
