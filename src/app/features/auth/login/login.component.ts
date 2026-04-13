import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  email = '';
  password = '';

  error = '';
  loading = false;

  showPassword = false;
  remember = true;

  constructor(private authService: AuthService, private router: Router) {}

  toggleShowPassword() {
    this.showPassword = !this.showPassword;
  }

  async login() {
    if (!this.email || !this.password) {
      this.error = 'Enter email & password';
      return;
    }

    this.loading = true;
    this.error = '';

    try {
      await this.authService.waitForAuthReady();

      await this.authService.login(this.email, this.password);

      this.router.navigate(['/app']);
    } catch (err: any) {
      this.error = this.authService.getErrorMessage(err);
    } finally {
      this.loading = false;
    }
  }

  async loginGoogle() {
    try {
      await this.authService.loginWithGoogle();
      this.router.navigate(['/app']);
    } catch (err: any) {
      this.error = this.authService.getErrorMessage(err);
    }
  }

  async loginGithub() {
    try {
      await this.authService.loginWithGithub();
      this.router.navigate(['/app']);
    } catch (err: any) {
      this.error = this.authService.getErrorMessage(err);
    }
  }
}