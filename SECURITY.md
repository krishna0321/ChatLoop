# ChatLoop security and upgrade notes

## Deployment boundary

Committing rules to GitHub does not change an existing Firebase project. ChatLoop 4 requires a coordinated app and rules rollout. Keep the existing client and production database unchanged until staging passes. Never include a service account, OAuth secret or admin credential in an Angular build.

## Before upgrading an existing installation

1. Export the current data and save the current Firestore and Storage rules. Review anonymized copies in a separate staging project. Preserve the previous client for rollback.
2. Check that existing direct conversations use `chats/{id}.users` and rooms use `rooms/{id}.members`. Inspect owner and admin assignments. Legacy clients wrote some metadata separately and cannot be expected to work with the new rules.
3. Deploy the reviewed rules to staging. Use the explicit project ID. Verify the target before running any deployment command. These files replace rules for the selected services, so merge unrelated application rules first if the project is shared.
4. Test with two ordinary accounts and one nonmember. Check blocked direct sends, message updates, group membership, channel posting and attachment access. Test password resets and OAuth on the actual authorized domain.
5. Validate Firebase password policy, email enumeration protection, API restrictions, abuse monitoring and budgets. Consider App Check with metrics before enforcement. Configure CORS for trusted web origins if the Storage bucket requires it.
6. Review the previous unsigned Cloudinary upload preset and disable it when unused. Removing the old client code does not revoke the preset or old public links. Audit those links separately.
7. Release the reviewed rules and client together. Keep a maintenance window and restore the compatible pair if verification fails.

## What changes for users

- The app no longer looks up members by phone. Existing private records stay under `users/{uid}`. On a new sign-in the client creates or updates a separate directory row. Older contacts may display a fallback label until the person signs in again. Check display names for sensitive information before rollout.
- A block prevents new direct messages in both directions. Existing history and shared groups remain visible. Channel posting is limited to the owner or admins.
- New messages are stored as text or attachment references. Legacy public file URLs are not opened automatically. Review access and migrate legacy objects separately.
- A message deletion replaces its contents with a tombstone. Closing a room removes membership and reserves the room ID. Neither operation guarantees removal from backups. Deleting a Firebase Auth login does not purge database records. Arrange trusted server-side cleanup for data erasure requests.
- Authenticated drafts are stored only under the owner’s private drafts collection; new writes also require current thread membership. No private message/draft is placed in the service-worker cache or localStorage. The guest demo stores drafts in memory. Sync is best-effort and last-write-wins.
- Public unique handles are reserved atomically with a matching owner record and directory row. Handles remain reserved even if a profile is deleted; this avoids reassignment and impersonation. The owner mapping is not listable.
- LoopSpace records are owner-scoped with strict type, length and field checks. HTTPS links are not fetched or previewed automatically. The export is intentionally limited to own profile, settings, contacts, saved references, folders, notes and drafts. Keep downloaded data private.

## Access model

Each message creation requires an atomic preview, sequence increment and per-sender send window. Consecutive send timestamps must be at least 500 ms apart. This is a narrow throttle. It cannot stop coordinated spam or account creation abuse. Reactions can only change the authenticated member’s key. Personal bookmarks store references, so the original conversation still controls access. A report stores the reporting user, message reference and reason. Review reports with a privileged tool. There is no moderation queue in the client.

Presence and typing are opt-in. Each open conversation uses a temporary signal, with a short freshness check for abandoned tabs. Read indicators are best effort for the latest direct message. The app shell caches a fixed list of public files only. Do not enable shared-device persistence of message content without a separate clear-on-logout design.

## Limits and reporting

This app does not implement end-to-end encryption. Firestore and Storage rules are the authorization boundary for clients. Privileged server access requires separate controls. File type and size checks do not scan upload contents for malware. Configure server-side scanning, retention and rate limits before accepting untrusted public uploads. Treat any prior attachment URLs as potentially shareable.

Report a security concern privately to the maintainer through [the portfolio contact page](https://krishna-pathak-portfolio.netlify.app/). Keep message contents, access tokens and account details out of public issues.

## Refinement release hardening under review

The candidate requires latest-message edits and tombstones to update the parent preview atomically. Earlier messages retain author-only editing; legacy threads lacking a last-message ID retain the existing behavior. The current v4 client already performs the coordinated update. Apply reviewed candidate rules only after an emulator pass and separate production authorization.

The dormant Cloud Storage read rule additionally requires a matching, non-deleted, non-embedded message with the same sender and file ID. Staged uploads can be created and cleaned up by the sender, but are not readable until the matching message exists. Cloud Storage remains disabled in the free-plan production configuration; this does not establish that historical external attachments were private or that a Storage bucket has been enabled. Firestore embedded files continue to use the separately protected media path.

Adding a sign-in provider now requires a fresh current-provider/password confirmation in the UI, scoped to the current account and selected provider, expiring after two minutes. This is client-side defense in depth, not a server-enforced reauthentication policy for a token holder calling Firebase APIs outside the app. Do not store credentials or proof across routes, sessions or tabs.

The existing private Firestore document backup is not an Auth-account export or an external object backup. Maintain the compatible previous client and additive rules; never roll back by deleting users, messages, media, handles, or private workspace records. Investigate old public attachment URLs, API restrictions and production OAuth configuration through authorized consoles before broad public rollout. The baseline 500 ms per-sender throttle is not a distributed abuse defense. App Check, malware scanning, moderation, long-lived account recovery and backup-restore validation remain separate controls.

### Bounded LoopFind history search

Guest search consumes only fictional records in the current tab. For real accounts,
an explicit online action may query at most five other conversations selected from
the authenticated user's membership-scoped list, reading up to 25 recent message
documents per conversation. This is at most 125 returned message documents per
action, not a promise of exact billed reads (rule-dependent reads, minimum query
cost and existing listeners are separate). Search strings are matched locally;
they are not interpolated into collection paths or passed to a global index.
The Firestore rules enforce membership even if a caller bypasses the UI.
No attachment bytes, account credentials or search index are fetched or persisted
by this feature. The extra results are a one-shot snapshot, not live exhaustive
history, and are cleared when the search session ends; deleted or unavailable
results may no longer resolve on selection. Do not widen authorization for search.
