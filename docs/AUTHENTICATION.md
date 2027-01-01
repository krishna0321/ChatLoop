# ChatLoop account emails and authentication

## Account flows

ChatLoop uses Firebase's configured Authentication project and official client SDK. The Angular account-action handler accepts `/auth/action` (preferred) and legacy `/action`, validates the supported mode against the server-verified action type, and never initializes a Firebase app from URL-provided credentials. It checks reset/verification/change/recovery codes before offering the corresponding explicit action. Codes remain in component memory only; the handler replaces the browser URL to remove action parameters, never logs codes, and never sends them in navigation or storage. The no-referrer policy remains active. Malformed, duplicate, cross-project, used and expired codes fail safely. Firebase does not distinguish most invalid and previously used codes. Failed network checks can retry while the link remains in memory.

Supported Firebase actions:
- `resetPassword`: choose and confirm a new password, then sign in.
- `verifyEmail`: explicitly verify the address; refresh a matching signed-in session when possible.
- `verifyAndChangeEmail`: confirm a verified new address on the same Firebase UID.
- `recoverEmail`: explicitly restore the former email address; optionally request a separate password-reset email.
- Email-link sign-in and MFA reversal are not enabled here. Unsupported modes display a safe error; no code is redeemed.

Sensitive actions wait for Firebase to restore the current Auth state and settle the matching session before showing completion. Recovery rechecks the restored address when the pre-recovery address is not supplied. An unrelated or unidentifiable session is never silently signed out; the user can explicitly sign out and continue.

The account screen allows existing password holders to change their password after reauthentication, or verified OAuth accounts to set an initial password on their **same UID** using Firebase's account password update API after reauthentication. The client reloads the same account and checks for the password provider before reporting success. This does not register another account or claim another email address. Email changes use `verifyBeforeUpdateEmail`, never an unverified direct email mutation. Google/GitHub linking proves the current identity, scopes the temporary proof to the current UID/provider and requires explicit confirmation. Passwords are kept in form memory only and cleared after submission. Twelve-character minimum and matching confirmation are client guidance; Firebase enforces its actual configured policy. A verified changed email is synchronized only to the private account email field at the next successful sign-in; other private records and public directory data remain unaffected.

Only same-origin allowlisted workspace routes can be continued after authentication. Outbound account emails use the standard inbox continuation, without private conversation IDs or tokens.

## Proposed free-tier email configuration — pending production approval

Current configuration was observed read-only: default `noreply@chatloop-e7f8e.firebaseapp.com`, no custom sender name, default Firebase-hosted handler. Do not change it until the new Angular handler is approved, deployed, and tested over HTTPS.

In Firebase Console → Authentication → Templates:
- Sender display name: **ChatLoop**. Keep the existing verified default noreply domain. Do not set up third-party SMTP, paid services or additional mail infrastructure.
- Reset password subject: **Set or reset your ChatLoop password**.
- Verification subject: **Verify your ChatLoop email**.
- Email change subject: **Your ChatLoop sign-in email changed**.
- Custom action URL (all applicable templates): `https://chat-loop.netlify.app/auth/action`. Firebase appends `mode`, `oobCode`, `apiKey`, `continueUrl` and `lang`. Confirm the production domain is in Authentication → Settings → Authorized domains before making the change. Keep the existing default handler as a rollback record.
- Reset body proposal (where the console allows HTML editing):

```html
<p>Hello,</p>
<p>We received a request to set or reset the password for your ChatLoop account (%EMAIL%).</p>
<p><a href="%LINK%">Set or reset your password</a></p>
<p>If you did not request this, you can ignore this email. Your password will remain unchanged.</p>
<p>Thanks,<br>ChatLoop Security</p>
```

Keep the required `%LINK%` and `%EMAIL%` placeholders and verify the rendered template in the console before saving. Firebase's built-in email service restricts editing the body of verification, email-change and MFA-enrollment notifications for abuse prevention. Do not promise custom HTML for those templates or change From addresses/DNS beyond the existing verified sender. An optional custom email provider/Admin SDK service would be a separate authorized project, not part of this free-tier release.

## Review and rollout boundaries

The guest preview uses fictional read-only forms without a production backend. The separately generated authenticated QA artifact allows live email/password sign-in only for the designated QA account (client-side accidental-account-use safeguard, not a replacement for backend rules), and shows clearly labelled **illustrative** registration, reset, verification and email-change screens. These forms never process real email codes, send emails, change passwords or create accounts. Sensitive credential mutation controls are disabled in QA mode. The actual workflows are tested using the demo Auth and Firestore emulators. Test email links never use a production email recipient or a real token.

Production rollback: keep the old Firebase action handler URL and prior application deploy; revert the handler URL first if needed, then restore the approved application deployment. Do not change authorization, rules, providers, data, Storage or billing merely to test email templates.

Primary references:
- https://firebase.google.com/docs/auth/custom-email-handler/
- https://firebase.google.com/docs/auth/customize-auth-emails
- https://firebase.google.com/docs/auth/web/manage-users
- https://firebase.google.com/docs/auth/web/passing-state-in-email-actions

Verification note: The local Auth emulator does not expire its stored email codes by elapsed time and does not generate a revocation email from its verify-before-change branch. Tests therefore use the emulator's genuine direct-update recovery fixture **only in local test setup** (never application code) to exercise actual code restoration; expiry UI is verified by a simulated official `EXPIRED_OOB_CODE` response. Live delivery and expiration policies remain unverified until the approved production template/handler rollout. No real codes or account credentials are included in screenshots or the repository.

### Integrated workspace navigation

The authenticated inbox and guest inbox each own a persistent Angular route outlet. Settings, profile, contacts, people, room information, LoopSpace and LoopStudio load in its contextual panel instead of replacing the inbox component. Panel navigation keeps the live conversation listener, composer and in-memory search/filter/scroll state in place. The user explicitly returns to the message canvas using **Back to messages** or Escape; browser history and old direct URLs remain supported. Selected authenticated conversations are represented by their existing membership-filtered room ID and kind in the URL; the guest workspace remains fictional and resets on reload. A hidden chat under the panel does not count as a visible chat for read receipts. No server schema, Firebase security rule, permission, data, storage or authentication-provider configuration changes are needed for this navigation update.
