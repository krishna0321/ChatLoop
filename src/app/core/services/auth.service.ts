import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  GoogleAuthProvider,
  GithubAuthProvider,
} from 'firebase/auth';
import { UserService } from './user.service';
import { features } from '../../features-config';
import { reviewAllowsUid } from '../guards/review-access';
import { defaultReturnUrl } from '../guards/return-path';

// Never put credentials, action codes or conversation IDs in outbound state.
export function emailActionSettings(){return {url:location.origin+defaultReturnUrl,handleCodeInApp:false};}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private users = inject(UserService);
  async enter(
    method: 'email' | 'google' | 'github' | 'register',
    email: string,
    password: string,
    remember: boolean,
    name = '',
  ) {
    if(features.authenticatedReview && method!=='email') throw Error('review-account');
    await setPersistence(
      this.auth,
      remember && !features.authenticatedReview ? browserLocalPersistence : browserSessionPersistence,
    );
    const result =
      method === 'email'
        ? await signInWithEmailAndPassword(this.auth, email.trim(), password)
        : method === 'register'
          ? await createUserWithEmailAndPassword(
              this.auth,
              email.trim(),
              password,
            )
          : await signInWithPopup(
              this.auth,
              method === 'google'
                ? new GoogleAuthProvider()
                : new GithubAuthProvider(),
            );
    if(features.authenticatedReview && !await reviewAllowsUid(result.user.uid)){
      await signOut(this.auth);
      throw Error('review-account');
    }
    try {
      await this.users.ensureProfile(result.user, name);
      if (method === 'register')
        await sendEmailVerification(result.user,emailActionSettings()).catch(() => {});
    } catch {
      await signOut(this.auth);
      throw new Error('profile');
    }
  }
  async forgotPassword(email: string) {
    if(features.authenticatedReview)throw Error('review-account');
    try {
      await sendPasswordResetEmail(this.auth, email.trim(),emailActionSettings());
    } catch (e: any) {
      if (e.code !== 'auth/user-not-found') throw e;
    }
  }
  getErrorMessage(e: any) {
    if(e?.message==='review-account')
      return 'This review accepts only the authorized QA test account.';
    if (e?.message === 'profile')
      return 'Your sign-in succeeded, but the profile could not load. Check Firestore setup and sign in again.';
    switch (e?.code) {
      case 'auth/account-exists-with-different-credential':
      case 'auth/credential-already-in-use':
        return 'Use your original sign-in method, then link the new provider in Settings.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
        return 'The email or password does not match. Try again or reset your password.';
      case 'auth/email-already-in-use':
        return 'Try signing in or resetting the password for this address.';
      case 'auth/popup-blocked':
        return 'Allow pop-ups for ChatLoop and try again.';
      case 'auth/password-does-not-meet-requirements':
      case 'auth/weak-password':
        return 'Choose a longer, unique password.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Try again later.';
      case 'auth/network-request-failed':
        return 'Check your connection and try again.';
      case 'auth/popup-closed-by-user':
        return 'Sign-in was cancelled.';
      case 'auth/unauthorized-domain':
      case 'auth/operation-not-allowed':
        return 'This sign-in method is unavailable on this site.';
      default:
        return 'Could not continue. Check your details or reset your password.';
    }
  }
}
