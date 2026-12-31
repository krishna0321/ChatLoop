# ChatLoop 4.0 · The Liquid Glass Experience

[![Verify ChatLoop](https://github.com/krishna0321/ChatLoop/actions/workflows/verify.yml/badge.svg)](https://github.com/krishna0321/ChatLoop/actions/workflows/verify.yml)

[Existing live application (3.0 until King integrates 4.0)](https://chat-loop.netlify.app/) · [Guest demo](https://chat-loop.netlify.app/demo) · [Portfolio case study](https://krishna-pathak-portfolio.netlify.app/work/chatloop/)

A real-time messenger built with **Angular 22, TypeScript and Firebase** by [Krishna Pathak](https://github.com/krishna0321). This fourth edition of my BCA mini project brings direct messages, group conversations and announcement channels into one inbox.

![ChatLoop showing a fictional hiking group and an unread conversation filter](docs/inbox.png)

[Integration handover](KING_HANDOVER.md) · [Test report](TEST_REPORT.md) · [Rollback](ROLLBACK.md) · [Home screen](docs/home.png)

## What changed

- Original Liquid Glass landing, product-focused login, floating inbox and responsive composer.
- LoopStudio: light/dark/system, accents, glass intensity, layout density, bubble shapes, wallpapers, motion and transparency.
- LoopSpace: owner-only notes, HTTPS links, checklists and saved-message navigation.
- LoopFind: conversations, public member names/usernames and messages/files loaded in the active thread. Ctrl/⌘+Shift+K.
- LoopFocus: pinned conversations and less visual noise. LoopShield: account methods, blocked members, privacy and personal-data export.
- Private Personal/Work/Projects folders, permanent unique usernames, public status and multiline composer with draft synchronization.
- Use message actions for reactions, replies, text forwarding, personal bookmarks, shared pins and reporting. Search the history you have loaded.
- Create groups or announcement channels. Manage private contacts, friend requests, profile QR links, blocking, archived conversations and read receipts.
- Share small files or record a voice message on supported devices. Remove or replace a recording before sending it.
- Privacy settings control active-chat presence and typing, read receipts, badges and friend requests. The app shell supports offline reopening on HTTPS. Signed-in drafts synchronize to owner-only Firestore records after a brief pause; unsynchronized text and pending sends can be lost when closing the tab.

## Try it in a minute

Use Node.js 24.15 or newer in the 24.x line and npm.

```sh
git clone https://github.com/krishna0321/ChatLoop.git
cd ChatLoop
npm ci
npm start
```

Open [the sample inbox](http://localhost:4200/demo). It uses fictional conversations held in memory. It requires no account or Firebase setup. Refresh to start over.

1. Type a draft in **Weekend Hikers**, open another chat and come back. The draft stays with the conversation.
2. Send the draft, then edit or delete it. Search for "lake" with the magnifying glass in the header.
3. Open conversation details to pin the thread or mute its unread badge. Switch to **Channels** and open **Studio updates** to see a read-only announcement channel.

The guest demo uses local fictional data. Appearance settings alone persist on the device. Two-user messaging and file transfers require the emulator setup below or a configured Firebase project.

## How it works

| Area | Implementation |
| --- | --- |
| Account | Email registration, verification, password recovery and configured Google/GitHub sign-in and linking. The session ends with the browser tab unless you select Keep me signed in. |
| Messaging | Firestore subscriptions load the newest 50 messages. Load older messages in batches. Search covers the loaded history. |
| Ordering | A batch writes each new message alongside the conversation preview. Transactions update the latest preview on edits and deletions. |
| Privacy | The member directory contains display names, optional photos, claimed usernames and optional status. Private profiles, contact lists, settings and conversation preferences are owner-scoped. |
| Files | Member-only Firestore objects for raster images, voice, video and PDF up to 600 KB. Optional Storage supports up to 10 MB. |
| Mobile | Separate inbox and thread views with a back action and touch-accessible message controls. |

[Sign-in screen](docs/login.png) · [Mobile conversation](docs/mobile.png) · [Security and upgrade notes](SECURITY.md)

## Test with two accounts

Use Java 25, Node.js 24 and Firebase CLI 16.0.1. The test configuration uses the local project ID `demo-chatloop`. No cloud credentials are required.

```sh
npm run build
npx playwright install chromium
npm run test:browser
npx ng build -c emulator
```

Run the following in a POSIX shell.

```sh
INTEGRATION=1 npx --yes firebase-tools@16.0.1 emulators:exec --project demo-chatloop --only auth,firestore,storage "npm test && npm run test:browser"
```

Or use Windows PowerShell.

```powershell
$env:INTEGRATION = '1'
npx.cmd --yes firebase-tools@16.0.1 emulators:exec --project demo-chatloop --only auth,firestore,storage "npm test && npm run test:browser"
Remove-Item Env:INTEGRATION
```

The rules suite resets only the local demo Firestore instance on port 8080. The integration test uses two isolated Chromium sessions, registers two fictional users, sends and revises messages, creates a group and transfers a test image. The public UI tests also cover mobile layout, route protection, literal rendering of HTML-like input and demo reset.

## Connect your own Firebase project

The default build retains the original Firebase web configuration. **Replace it before signing in to your own deployment.** Use a separate staging project where possible within the free quota, or use the local emulators. Follow [the upgrade checklist](SECURITY.md).

- Put your Firebase web app configuration in `src/environments/environment.ts`. Keep `emulate` false there. Use the emulator build for local integration.
- Enable the authentication providers you intend to use and configure authorized domains. Store OAuth client secrets in the provider console.
- Provision Firestore. Larger files and cloud notification triggers are optional and may require billing.
- Review and deploy the rules to the intended staging project before using accounts. Confirm membership checks there.
- Build with `npm run build` and serve `dist/chatloop/browser` with an HTML fallback to `index.html` for Angular routes. The GitHub workflow runs checks only. This source archive was not published or deployed.

## Code map

- [Inbox](src/app/features/chats) contains view state, filters, drafts and sample data.
- [Services](src/app/core/services) cover authentication, members, rooms, message writes and attachments.
- [Firestore rules](firestore.rules), [Storage rules](storage.rules) and [tests](tests) define and exercise the access boundaries.

## Review deployment (4.0 integration)

The Netlify Deploy Preview build uses `npm run build:preview`. That build is deliberately guest-only: it includes a fictional demo configuration, routes login and private pages to an explanatory notice, blocks external network connections in its Content Security Policy, and is excluded from indexing. It must never connect to the existing live Firebase project. For authenticated development and two-user QA, use the local emulators described above. The regular production build continues to use the existing project unchanged; it must be published only after owner approval and a coordinated Firebase rules review.
