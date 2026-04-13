import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  standalone: true,
  selector: 'app-register',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css'],
})
export class RegisterComponent {
  email = '';
  phone = '';
  password = '';
  confirmPassword = '';

  loading = false;
  error = '';

  showPass = false;
  showConfirm = false;
  termsAccepted = false;

  constructor(
    private auth: AuthService,
    private userService: UserService,
    private router: Router
  ) {}

  /* ========================
     HELPERS
  ======================== */

  cleanPhone(v: string): string {
    return (v || '').replace(/\D/g, '').slice(-10);
  }

  get emailValid(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email);
  }

  get phoneValid(): boolean {
    return this.cleanPhone(this.phone).length === 10;
  }

  get passwordsMatch(): boolean {
    return (
      !!this.password &&
      !!this.confirmPassword &&
      this.password === this.confirmPassword
    );
  }

  /* ========================
     PASSWORD RULES (UI ONLY)
  ======================== */

  get hasMinLength(): boolean {
    return (this.password || '').length >= 6;
  }

  get hasNumber(): boolean {
    return /\d/.test(this.password || '');
  }

  get hasUppercase(): boolean {
    return /[A-Z]/.test(this.password || '');
  }

  get hasLowercase(): boolean {
    return /[a-z]/.test(this.password || '');
  }

  /* ========================
     PASSWORD STRENGTH
  ======================== */

  get strength(): number {
    let s = 0;
    if (this.hasMinLength) s++;
    if (this.hasNumber) s++;
    if (this.hasUppercase) s++;
    if (this.hasLowercase) s++;
    return s;
  }

  get strengthLabel(): string {
    switch (this.strength) {
      case 1: return 'Weak';
      case 2: return 'Fair';
      case 3: return 'Good';
      case 4: return 'Strong';
      default: return '';
    }
  }

  /* ========================
     FINAL VALIDATION (FIXED 🔥)
  ======================== */

  get formValid(): boolean {
    return (
      this.emailValid &&
      this.phoneValid &&
      !!this.password &&
      !!this.confirmPassword &&
      this.password === this.confirmPassword &&
      this.termsAccepted
    );
  }

  /* ========================
     REGISTER (FINAL 🔥)
  ======================== */

  async register() {
    if (this.loading) return;

    if (!this.formValid) {
      this.error = 'Please fill all fields correctly';
      return;
    }

    try {
      this.loading = true;
      this.error = '';

      const email = this.email.trim().toLowerCase();
      const pass = this.password.trim();
      const phone = this.cleanPhone(this.phone);

      console.log('🚀 Register start');

      // 🔍 check phone
      const taken = await this.userService.isPhoneTaken(phone);
      if (taken) {
        this.error = 'Phone number already registered';
        return;
      }

      // 🔐 create auth user
      const cred = await this.auth.register(email, pass);
      const uid = cred.user?.uid;

      if (!uid) throw new Error('Register failed');

      console.log('✅ Auth created:', uid);

      // 🔥 IMPORTANT FIX (auth ready)
      await this.auth.waitForAuthReady();

      // 🔐 reserve phone
      await this.userService.reservePhone(uid, phone);

      // 👤 create firestore user
      await this.userService.createUser({
        uid,
        name: email.split('@')[0],
        email,
        phone,
        bio: '',
        blocked: [],
      });

      console.log('✅ User created successfully');

      // 🚀 redirect
      this.router.navigate(['/app']);

    } catch (e: any) {
      console.error('❌ Register error:', e);
      this.error = this.auth.getErrorMessage(e);
    } finally {
      this.loading = false;
    }
  }
}