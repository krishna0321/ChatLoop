import { Injectable } from '@angular/core';
import {
  Auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  GithubAuthProvider,
  signInWithPopup,
  authState,
  UserCredential,
} from '@angular/fire/auth';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  constructor(private auth: Auth) {}

  /* ========================
     AUTH READY (IMPORTANT 🔥)
  ======================== */
  async waitForAuthReady(): Promise<void> {
    await firstValueFrom(authState(this.auth));
  }

  /* ========================
     REGISTER
  ======================== */
  async register(email: string, password: string): Promise<UserCredential> {
    return createUserWithEmailAndPassword(
      this.auth,
      email.trim().toLowerCase(),
      password.trim()
    );
  }

  /* ========================
     LOGIN
  ======================== */
  async login(email: string, password: string): Promise<UserCredential> {
    return signInWithEmailAndPassword(
      this.auth,
      email.trim().toLowerCase(),
      password.trim()
    );
  }

  /* ========================
     SOCIAL LOGIN
  ======================== */
  async loginWithGoogle(): Promise<UserCredential> {
    return signInWithPopup(this.auth, new GoogleAuthProvider());
  }

  async loginWithGithub(): Promise<UserCredential> {
    return signInWithPopup(this.auth, new GithubAuthProvider());
  }

  /* ========================
     FORGOT PASSWORD
  ======================== */
  async forgotPassword(email: string): Promise<void> {
    return sendPasswordResetEmail(
      this.auth,
      email.trim().toLowerCase()
    );
  }

  /* ========================
     LOGOUT
  ======================== */
  async logout(): Promise<void> {
    return signOut(this.auth);
  }

  /* ========================
     ERROR HANDLER
  ======================== */
  getErrorMessage(err: any): string {
    const code = err?.code || '';

    if (code.includes('email-already-in-use')) return 'Email already registered';
    if (code.includes('invalid-email')) return 'Invalid email';
    if (code.includes('wrong-password')) return 'Wrong password';
    if (code.includes('user-not-found')) return 'User not found';
    if (code.includes('too-many-requests')) return 'Too many attempts';
    if (code.includes('network-request-failed')) return 'Network error';

    return err?.message || 'Something went wrong';
  }
}