import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  standalone: true,
  selector: 'app-forgot-password',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css'],
})
export class ForgotPasswordComponent {
  email = '';
  error = '';
  loading = false;
  success = false;

  constructor(private authService: AuthService) {}

  async resetPassword() {
    this.error = '';
    this.success = false;

    const email = this.email.trim();

    if (!email) {
      this.error = 'Please enter your email';
      return;
    }

    try {
      this.loading = true;

      await this.authService.forgotPassword(email);

      this.success = true;
    } catch (err: any) {
      this.error =
        this.authService.getErrorMessage(err) ||
        err?.message ||
        'Failed to send reset email';
    } finally {
      this.loading = false;
    }
  }
}