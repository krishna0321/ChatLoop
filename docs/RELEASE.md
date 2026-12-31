# ChatLoop 3.0 release checklist

This branch is a release candidate. Never deploy the database rules automatically from a pull request. The new client and previous live rules are incompatible.

## Local verification

Use the commands in [README](../README.md) with Node 24 and Java 25. The integration suite runs against demo-chatloop only. The emulator test accounts are temporary. The guest screens in this folder contain sample data.

The browser bundle includes the original Firebase web configuration. A production build pointed at that project must only be used for the public landing and guest routes until the rollout is approved. For independent staging, select a dedicated test project in the environment file and use its own credentials and emulated or test accounts. Keep service-account files and OAuth secrets outside this repository.

## Rollout

1. Save the previous Netlify deploy ID and the exact current Firebase rules. Back up Auth, Firestore and any existing objects using an authorized administrative environment. Store backups privately, test restoration separately and confirm any export costs before starting. No automatic migration or bulk deletion runs in this application.
2. Check existing room fields and memberships against [the security notes](../SECURITY.md). Example access paths are chats/{id}/messages, rooms/{id}/messages, scoped media and signals, users/{uid}/saved, friendRequests and reports. Existing account IDs and message paths remain intact. Profiles enter the new directory at the next successful sign-in. Single-field indexes cover the current queries. Exempt the media bytes field from indexing where appropriate.
3. In an isolated Firebase project, enable Email/Password and configure password policy, enumeration protection and authorized hosts. Enable Google with a support email. For GitHub, create a dedicated OAuth app and use the callback shown in Firebase. The production callback for the default auth domain is https://chatloop-e7f8e.firebaseapp.com/__/auth/handler. Enter the secret only in the provider console. Keep one account per email. Link a second identity from Settings while signed in. Never merge identities based on an unverified email address.
4. Set only provisioned public options in src/app/features-config.ts. Google and GitHub default to hidden. Use the public reCAPTCHA Enterprise site key for appCheck when configured. Verify App Check metrics before enforcement. The optional /action route handles verifyEmail and resetPassword links. Keep the hosted Firebase action handler unless custom templates have been tested, including other recovery modes.
5. Use a draft deploy on Netlify. Confirm the HTML fallback at /demo, /register and /app/chats, CSP, session expiry, deep links, two-user chat, channel permissions, attachments, screen sizes, offline reload, sign-out and private data separation. Test provider popups in a real browser with approved accounts and an authorized staging hostname. Do not add arbitrary preview hosts to production OAuth.
6. Obtain explicit authorization before any production Firebase changes. Check the production authorized host chat-loop.netlify.app, provider callbacks and rule backups. Publish the reviewed rules and web build together during a controlled window. Stop on permission failures and restore the previous compatible pair. A rollback must preserve newly created records. Tag a final release only after production smoke tests pass.

## Optional services

- Keep storage false for the small-file path. Files use separate Firestore documents and count against quota. Validate new file types, add server-side scanning and set retention policies before broad public access. The current client checks file signatures for previews, downloads use sanitized names and server rules enforce metadata and size. Neither is a malware scan.
- Push requires a configured Firebase Messaging key and deployed cloud triggers. The code in cloud/ runs on Node 22. Run npm ci in that directory and verify its dependencies and permissions before enabling functions. Messages trigger generic notifications with no sender or message content. Only one registered browser per account is supported. Verify notifications and revoke stale tokens on shared devices. Leave vapid empty until verified.
- No subscription or billing change is part of this upgrade. Calls are excluded. Account deletion removes the sign-in and directory entry while retaining historical data. A privileged deletion workflow is still needed for full erasure.
