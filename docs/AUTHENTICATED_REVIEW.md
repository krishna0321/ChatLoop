# Authenticated workspace review (local candidate)

This review is based on the deployed ChatLoop 4.0.1 source (`d6116f0`). It is a separate review branch, not a production deployment.

## What changed

- Real inbox loading distinguishes confirmed member-scoped records, cache-only data and access/network errors. A genuinely empty account has working New Message and Contacts actions rather than fictional content. The same New Message dialog uses actual public directory records, existing direct-chat and room creation services.
- Profiles show the current account's authorized data rather than replacing failed reads with editable defaults; QR generation handles the bundled CommonJS default export. Account preferences are updated by section. Private fields are never published in bulk.
- Signed-out deep links retain an allowlisted internal return destination. Existing sign-in sessions navigate to the intended workspace. LoopFind and LoopFocus synchronize their URL, close/exit removes the feature parameter, and route-to-route navigation retains active conversation, filters, drafts and scroll where the authorized conversation remains available. Explicit direct/group links identify their collection.
- Historically stored direct conversations in the `rooms` collection are labeled historical and remain readable to their own members. New direct messages go through the existing protected canonical `chats` collection; hidden legacy conversations remain archived unless the owner's private preference overrides that. Old external attachment URLs are not opened automatically.
- Short histories that fit start directly below their existing date/header, without synthetic messages; longer threads retain scroll-to-latest. The desktop empty workspace has one action set, with mobile retaining its own. Compact public/private profile layout and a shared branded, collapse-aware navigation language across authenticated workspaces. Existing settings and signature features remain functional.

## Separate backend review

The candidate Firestore rules preserve membership-scoped reads of original room-based direct histories, but prevent new posts, edits, reactions, signal writes, pins and member additions to these historical direct rooms. Existing group/channel and canonical direct-chat authorization is unchanged. The dormant Storage rule also rejects new historical direct-room uploads. This is a local test candidate; **production Firebase changes require separate approval**. The currently deployed rules cannot be described as enforcing the newly tested historical-room restriction. Storage stays disabled on the production free plan. No users, messages, accounts or attachments are migrated or merged.

Existing private user documents cannot be listed or published just to increase People results. A safe public directory entry is created when its own account signs in. If an older account's UID differs, its history stays associated with that identity; this review does not transfer or combine accounts.

## Local authenticated review

Use Node 24 and the existing pinned dependencies; Java 25 and Firebase CLI 16.0.1 are used by CI. Run only against the demo project and localhost emulators. Never substitute the production project or real credentials.

```sh
npm ci
npx ng build -c emulator
npx --yes firebase-tools@16.0.1 emulators:exec --project demo-chatloop --only auth,firestore,storage 'node tests/seed-review.mjs && INTEGRATION=1 node tests/serve.mjs'
```

On Windows PowerShell, use the same configuration with the environment variable set before the emulator command:

```powershell
npm ci
npx ng build -c emulator
$env:INTEGRATION = "1"
npx --yes firebase-tools@16.0.1 emulators:exec --project demo-chatloop --only auth,firestore,storage "node tests/seed-review.mjs && node tests/serve.mjs"
```

The seed helper generates new **fictional** accounts and records. It refuses non-local emulator hosts. It prints a temporary local-only email and password to your own terminal, not to a saved artifact. Open http://127.0.0.1:4193/login in your local browser. Stop the process with Ctrl+C. The development server binds only loopback. No Netlify build, real account authentication or Firebase production access is needed. Do not share the terminal output publicly.

## Automated checks

```sh
npm run build
npm run test:browser
npx ng build -c emulator
INTEGRATION=1 npx --yes firebase-tools@16.0.1 emulators:exec --project demo-chatloop --only auth,firestore,storage 'npm test && npm run test:browser'
```

The authenticated regression uses fresh synthetic local accounts and the actual UI to test new-account emptiness, public discovery, historical/current direct histories, archives, URL history, focus draft/filter continuity, actual room creation and desktop/mobile rendering. A test-only clear operation is explicitly confined to the localhost demo emulator. Real OAuth, real account data and physical mobile/browser cross-engine verification remain separately authorized checks.

## Local verification result

- Production-formatted and emulator builds passed. Service worker syntax and generated header/redirect files were verified. Initial production bundle approximately 1.17 MB raw / 296 KB estimated transfer (not a mobile performance score).
- 21/21 local rules and return-path unit checks passed; all five authenticated Chromium emulator scenarios passed, including two-account messaging, recovery and simulated provider linking.
- Public suite first run: 29/33 passed. Four obsolete locators/layout assumptions or variable-frame-count assertions were resolved (accessible branded inbox/Privacy labels, requested top-aligned short history plus a real overflow/scroll test, and a minimum actual frame count). Each affected case passed on targeted rerun. A fresh full exact-commit CI run is the release gate; do not represent these targeted reruns as one green initial run.
- App and cloud dependency audits reported zero known vulnerabilities at review time. Real provider login/real-account data and physical devices/browser engines remain separate verification requirements.
