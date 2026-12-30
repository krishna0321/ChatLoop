# ChatLoop

[![Verify ChatLoop](https://github.com/krishna0321/ChatLoop/actions/workflows/verify.yml/badge.svg)](https://github.com/krishna0321/ChatLoop/actions/workflows/verify.yml)

A real-time messenger built with **Angular 22, TypeScript and Firebase** by [Krishna Pathak](https://github.com/krishna0321). This second edition of my BCA mini project brings direct messages, group conversations and announcement channels into one inbox.

![ChatLoop showing a fictional hiking group and an unread conversation filter](docs/inbox.png)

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

The sample uses local data. Two-user messaging and file transfers require the emulator setup below or a configured Firebase project.

## How it works

| Area | Implementation |
| --- | --- |
| Account | Email registration, password reset, Google and GitHub login. Session persistence is the default. |
| Messaging | Firestore subscriptions load the newest 50 messages. Load older messages in batches. Search covers the loaded history. |
| Ordering | A batch writes each new message alongside the conversation preview. Transactions update the latest preview on edits and deletions. |
| Privacy | The member directory contains display names and optional photos. Private profiles, contact lists, settings and conversation preferences are owner-scoped. |
| Files | The app uploads raster images and PDFs up to 5 MB to Firebase Storage. Downloads use the signed-in SDK. |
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

The default build retains the original Firebase web configuration. **Replace it before signing in to your own deployment.** Use a separate staging project and follow [the upgrade checklist](SECURITY.md).

- Put your Firebase web app configuration in `src/environments/environment.ts`. Keep `emulate` false there. Use the emulator build for local integration.
- Enable the authentication providers you intend to use and configure authorized domains. Store OAuth client secrets in the provider console.
- Provision Firestore and, for attachments, Storage. Review any billing requirements first. Text chat does not require uploads.
- Review and deploy the rules to the intended staging project before using accounts. Confirm membership checks there.
- Build with `npm run build` and serve `dist/chatloop/browser` with an HTML fallback to `index.html` for Angular routes. The GitHub workflow runs checks only.

## Code map

- [Inbox](src/app/features/chats) contains view state, filters, drafts and sample data.
- [Services](src/app/core/services) cover authentication, members, rooms, message writes and attachments.
- [Firestore rules](firestore.rules), [Storage rules](storage.rules) and [tests](tests) define and exercise the access boundaries.
