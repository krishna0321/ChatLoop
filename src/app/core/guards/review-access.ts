import { features } from '../../features-config';

// This is an accidental-real-account-use safeguard in the preview UI, not
// a server security boundary. Firestore still enforces all access rules.
export async function reviewAllowsUid(uid: string): Promise<boolean> {
  if (!features.authenticatedReview) return true;
  const expected = features.reviewUidSha256;
  if (!/^[a-f0-9]{64}$/.test(expected) || !globalThis.crypto?.subtle) return false;
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(uid));
    const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    return actual === expected;
  }catch{return false;}
}
