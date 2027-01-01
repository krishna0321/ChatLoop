# ChatLoop 4.0 — implementation specification

Developer: Krishna Pathak. Existing Angular 22 / TypeScript / Firebase / Netlify stack retained. Upgrade from v3.0 baseline 1f75c3c68e6a52acf979d61a4bd46d3953d25d7b. ₹0 additional budget.

## Product
- Original glass surfaces with self-hosted Inter, light/dark/system, locally persistent accent, intensity, density, wall texture, bubble radius, reduced motion/transparency and adjustable inbox width. Responsive public homepage, live fictional preview, authentication and conversation UI.
- Existing email authentication, recovery, verification, Google/GitHub provider and linking workflows remain; clearer errors and registration strength guide.
- Existing DMs, rooms and channels; editing, deletion, replies, forwarding (text), reactions, pin, bookmark, archive, badge mute, contact/friend, reporting, opt-in presence and read receipts retained.
- Composer: expanding multiline input, configurable Enter behavior, Shift+Enter, emoji insertion at cursor, attachment drag and drop, audio speeds, character count, scroll-to-bottom, drafts. Room details show file references from loaded messages.
- LoopSpace: owner-only notes, checklists, HTTPS links, and saved-message references. Newest 200 items searchable; no separate personal file storage.
- LoopStudio: working live preview and reset. LoopFind: quick switch, authenticated directory incl. usernames, all local fictional conversations in guest mode and currently loaded real thread messages/files; optional bounded recent-history read of up to five other authorized conversations (25 latest messages each). Not a server-wide message index. Ctrl/⌘+K still opens thread search, Ctrl/⌘+Shift+K opens LoopFind.
- LoopShield: account linking/privacy/reauthenticated deletion, blocked members and owner-data JSON download. Does not claim E2EE or remote device management.
- LoopFocus: pinned-thread filter and hidden unread badges; does not silence browser/OS push notifications.
- Existing PWA public asset shell plus install manifest and app icons. Real private messages require authentication/network; private responses are excluded from the cache.

## Additive Firebase schema
| Path | Fields / behavior |
|---|---|
| users/{uid}/space/{id} | kind, title, body, done, updatedAt; owner-only |
| users/{uid}/drafts/{kind_thread} | kind, thread, text, updatedAt; owner-only, membership checked on new writes |
| users/{uid}/preferences/{kind_thread} | optional folder; existing preference schema retained |
| directory/{uid} | optional username and status; signed-in directory, private fields forbidden |
| handles/{handle} | uid, permanent and non-listable claim; authenticated point lookup |
| handleOwners/{uid} | handle; owner-only non-listable immutable mapping |

No destructive migration or backfill. Existing directories without new fields remain valid. Handle claims require an atomic three-document batch. Usernames are intentionally permanent; public row deletion does not release names. Drafts are debounced and best-effort last-write-wins. No new composite indexes required.

## Deliberately deferred
Audio/video calls, GIF/sticker catalog, rich HTML, structured mentions/polls, remote URL previews, scheduled/disappearing messages, multi-account switching, personal file vault, full history/contacts search, browser push/App Check enforcement, large Storage upload and advanced moderation require additional tested infrastructure, UX or configuration. No fake controls. No server-side malware scanning; not E2EE. No claim of true delivery receipt beyond existing latest-DM read signal. Voice timeline/waveform, advanced upload progress and offline queue durability are not implemented. Account deletion removes Auth and public profile, not all database content. Guest demo does not use real accounts. Production OAuth provider configuration and account linking are verified separately.
