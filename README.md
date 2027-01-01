# ChatLoop 4.0 · The Liquid Glass Experience

[![Verify ChatLoop](https://github.com/krishna0321/ChatLoop/actions/workflows/verify.yml/badge.svg)](https://github.com/krishna0321/ChatLoop/actions/workflows/verify.yml)

**A real-time messaging web application by Krishna Pathak.** ChatLoop started as my BCA final-semester mini project and has grown into an Angular and Firebase application for direct messages, groups and announcement channels. The fourth edition adds a responsive glass-inspired interface and personal productivity tools.

[Live application (current 4.0 release)](https://chat-loop.netlify.app/) · [Try the guest demo](https://chat-loop.netlify.app/demo) · [Portfolio case study](https://krishna-pathak-portfolio.netlify.app/work/chatloop/)

The premium refinement of the 4.0 release is under review before any further production publication. The screenshots below show the application using fictional demo or local test-account data.

![ChatLoop 4.0 sample messaging inbox](docs/inbox.png)

## Features

- **Messaging:** direct conversations, groups, read-only announcement channels, replies, reactions, editing, text forwarding, pins, personal bookmarks, archives, session-retained custom folder organisation and contact management.
- **LoopSpace:** private notes, multi-task checklists and HTTPS links, with searchable grid/list collections, sorting and saved-message navigation.
- **LoopStudio:** interactive desktop/mobile sample, appearance presets, light/dark/system themes, adjustable glass effects, accent colours, density, wallpapers and message bubble shapes.
- **LoopFind:** quick conversation switching, authenticated member discovery, guest search across local fictional message and file records, and opt-in recent-history search of up to five additional authorized conversations.
- **LoopShield:** provider linking, block controls, privacy preferences and export of selected account-owned records.
- **LoopFocus:** pinned conversation filter and optional hidden unread badges.
- **Mobile and PWA:** responsive inbox and conversation layouts, visual-viewport-aware mobile composer, install manifest and offline public shell. Private content requires authentication and a network connection.

![ChatLoop 4.0 landing page](docs/home.png)

| Login | Mobile |
|---|---|
| ![ChatLoop sign-in screen](docs/login.png) | ![ChatLoop mobile conversation](docs/mobile.png) |

[LoopStudio screenshot](docs/studio.png) · [LoopSpace screenshot](docs/space.png)

## Technology

| Layer | Tools |
|---|---|
| Client | Angular 22, TypeScript, HTML, CSS, RxJS |
| Authentication | Firebase Authentication (email/password, Google and GitHub when configured) |
| Data | Cloud Firestore, real-time listeners and Firebase security rules |
| Testing | Node test runner, Firebase Emulator Suite, Playwright, GitHub Actions |
| Hosting | Netlify, responsive SPA with an installable public shell |

Message writes are batched with the conversation preview. Direct and room access is enforced by Firebase rules, and notes/drafts are owner-scoped. Small file attachments use separate Firestore objects. With Storage disabled, the existing 600 KiB limit applies; oversized supported raster images can be optionally resized and re-encoded locally, with the actual file size shown before acceptance. Documents and voice files retain the existing limit. See the [security notes](SECURITY.md) for constraints and threat boundaries.

## Run locally

Requirements: Node.js 24.15 or newer in the 24.x line and npm. Java 25 is required for the full local Firebase emulator suite.

```bash
git clone https://github.com/krishna0321/ChatLoop.git
cd ChatLoop
npm ci
npm start
```

Open http://localhost:4200/demo to explore fictional conversations without an account. In the refinement candidate, guest messages, unread counts, drafts, sample attachments, saved items, folders, local notes and guest settings remain in memory while navigating the guest workspace. Explicit Exit guest or a full reload resets the fictional records. Device appearance preferences remain local to the browser; guest content is never written to Firebase. To use your own backend, replace the public web configuration with your own project from `src/environments/environment.example.ts`. Never place OAuth secrets or service account credentials in client code.

## Build and test

```bash
npm run build
npx playwright install chromium
npm run test:browser
npx ng build -c emulator
INTEGRATION=1 npx --yes firebase-tools@16.0.1 emulators:exec --project demo-chatloop --only auth,firestore,storage "npm test && npm run test:browser"
```

Use `$env:INTEGRATION = '1'` before the emulator command in PowerShell and remove the environment variable afterward. Tests create fictional users in the **local** emulator, not the live Firebase project. The initial 4.0 review completed 28 automated tests in [GitHub CI](https://github.com/krishna0321/ChatLoop/actions/runs/52935851647).

Deploy Previews use `npm run build:preview`, which deliberately allows the fictional guest experience but blocks real authentication and remote backend requests. Production uses `npm run build` and serves `dist/chatloop/browser`. Automatic Netlify builds are restricted to the maintained `chat-loop` site; change the site guard in `netlify.toml` for a separately configured fork.

## Documentation

- [Product and feature specification](docs/PRODUCT.md)
- [Testing and verification](docs/TESTING.md)
- [Release notes](docs/RELEASE.md)
- [Security and deployment considerations](SECURITY.md)

ChatLoop does not implement end-to-end encryption, server-wide private message search, full account-content erasure, calls or server-side malware scanning. Cloud Storage and notification triggers are optional integrations and are not enabled in this deployment. The application is an evolving portfolio project, not a production security guarantee.

Built by [Krishna Pathak](https://krishna-pathak-portfolio.netlify.app/) · [GitHub](https://github.com/krishna0321)
