# Release notes

## 4.0.0 — Liquid Glass Experience (review candidate)

- Responsive glass-inspired public pages, messaging inbox, composer and preferences.
- Personal tools: LoopSpace, LoopStudio, LoopFind, LoopShield and LoopFocus.
- Private synchronized drafts, owner-only workspace records, folders and permanent unique usernames.
- Installable PWA shell, public-only asset caching and accessibility preferences.
- Additive Firestore access rules; existing message schema and composite indexes retained. No destructive migration.
- A guest-only Deploy Preview is isolated from the production Firebase project.

The production release is pending acceptance. The initial integration passed [28 automated tests and both dependency audits](https://github.com/krishna0321/ChatLoop/actions/runs/52935851647), using isolated emulators. Real deployed authentication and production messaging must be verified before declaring the release live. See [testing](TESTING.md) and [security notes](../SECURITY.md).

## 3.0.0 — 31 December 2026

- [Release tag](https://github.com/krishna0321/ChatLoop/tree/v3.0.0) · [Live application](https://chat-loop.netlify.app/)
- Angular 22 and Firebase real-time messages, groups, channels and guest demo.
- Reviewed Firestore rules; no production data migration or deletion. Existing composite indexes retained.
- [GitHub CI](https://github.com/krishna0321/ChatLoop/actions/runs/52907464040) passed, including 13 rules checks and browser tests.
- Real Google OAuth reached the authenticated inbox. GitHub OAuth correctly required existing account linking for a matching email; real linking was not confirmed in that release. Two isolated QA accounts exchanged messages.
- Optional Storage, cloud push notifications, calls and App Check enforcement remained disabled.
- Production at commit `1f75c3c68e6a52acf979d61a4bd46d3953d25d7b`.

## 2.0.0

Previous release: [v2.0.0](https://github.com/krishna0321/ChatLoop/tree/v2.0.0). The Git history and previous release tags remain available.
