# King handover — ChatLoop 4.0

Status: READY_FOR_INTEGRATION (local source verification passed; not a deployment).
Baseline: GitHub krishna0321/ChatLoop, exact commit 1f75c3c68e6a52acf979d61a4bd46d3953d25d7b. Keep the original repository and history. No production changes have been made by this source-development task.

## What to integrate
- Copy the archive contents into a clean branch based on the baseline; review the diff against current main if it moved. Keep existing project settings and secrets outside the repository.
- Angular/TypeScript source: home, authentication and responsive messaging redesign, ThemeService, private workspace service, LoopSpace/LoopStudio routes, composer and navigation improvements, profile handles, status, folders and export. PWA manifest/icons are new.
- Rules: additions to directory and new owner-only space/drafts and immutable handle claims. Storage rules and existing composite index definitions are unchanged.
- Dependencies: package version 4.0.0, add @fontsource-variable/inter 6.x, remove Manrope. Runtime Angular 22 and Firebase SDK retained; npm lockfile updated. No new paid dependency.
- Read [CHATLOOP_4_SPECIFICATION.md](CHATLOOP_4_SPECIFICATION.md) for feature/scope boundaries and [TEST_REPORT.md](TEST_REPORT.md) for local evidence.
- Portfolio screenshots: docs/home.png, login.png, inbox.png, mobile.png, studio.png, space.png (when produced); older genuine v3 screenshots under docs/before-v3/. All new captures use a fictional guest or local emulator account.

## Firebase and environment
Existing public web config preserved in src/environments/environment.ts (public client config, not an admin/OAuth secret). A placeholder-only template is in src/environments/environment.example.ts. Emulator uses demo-chatloop, never the live project. No required environment variables or secrets in this archive. The public client feature flags are at src/app/features-config.ts: Google/GitHub true; Storage false; App Check and VAPID unset. Do not enable billed services.
- Verify target project chatloop-e7f8e and preserve Auth users/UIDs. Check Email/Password, Google, GitHub, the authorized production domain chat-loop.netlify.app and only approved staging hosts. GitHub callback must exactly match the Firebase-displayed callback (existing auth domain chatloop-e7f8e.firebaseapp.com). Never copy secrets into source or chat. Use real authorized accounts for deployed verification and linking.
- Existing direct and room message schema unchanged. No data rewrite/backfill required. New fields are optional. New paths are created lazily per user by the application. Existing directories stay compatible; once a handle is claimed it cannot be released, replaced or overwritten. Review deletion policy.
- Existing Firestore indexes unchanged; verify both existing composites. LoopSpace uses single field updatedAt ordering. Rules need to be reviewed/deployed before or together with the client so new reads/writes succeed. Check claims, private data, old messages and nonmember denial.
- Keep Storage and functions off unless independently approved and proven free. App Check is disabled until configured; review current metrics and avoid locking out users. Netlify headers retain Firebase allowlist; if using isolated test project update CSP authDomain for that staging build only.

## Integration steps for King
1. Confirm current repo revision, current Netlify deploy, Firebase rules/indexes and account status. Create private rollback backup per ROLLBACK.md; no paid export. If backup fails, do not deploy.
2. Create a review branch. Apply this source, preserving history. Inspect for unexpected changes; commit and push only through your authorized connection. No secret values in code.
3. Run Node 24.15+ and Java 25; npm ci; npm audit --audit-level=high; npm ci --prefix cloud; npm audit --prefix cloud --audit-level=high; npm run build; npx playwright install chromium; npm run test:browser; npx ng build -c emulator; INTEGRATION=1 npx --yes firebase-tools@16.0.1 emulators:exec --project demo-chatloop --only auth,firestore,storage "npm test && npm run test:browser". CI workflow already contains these checks.
4. Use approved zero-cost staging. Verify production configuration, two real approved accounts and provider popup/linking, directory/username, existing users/messages, draft, LoopSpace, export, group and channel permission, file access, mobile, public cache and CSP. Budget and quotas first. Staging must not write to real production users/messages.
5. Review and approve rule/index changes, use explicit project ID, retain backups; deploy compatible rules + client in a coordinated sequence after staging. Netlify build command npm run build; publish dist/chatloop/browser; NODE_VERSION 24. Avoid redundant Netlify publishes. Test source verification is not production verification.
6. Only after actual live smoke tests pass: tag a 4.0.0 release, then update portfolio once using real screenshots, accurate feature descriptions and links. Record results, deploy ID and commit. Use ROLLBACK.md if anything regresses.

No deployment, OAuth console work, repository upload or portfolio change was performed in this source task. No spend or data deletion. Limitations: no E2EE, server-wide full-text search, calling, large Storage, advanced notification delivery, full account-data erasure or server malware scan. Some optional requested features intentionally deferred; see specification. Obtain required operational approvals before live changes.
