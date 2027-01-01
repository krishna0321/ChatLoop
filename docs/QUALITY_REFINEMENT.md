# ChatLoop 4.0 · product quality refinement

This candidate preserves the Angular/Firebase architecture, the production data
schema and the configured security rules. It is intended for staged review,
not automatic production publication.

## Messaging and attachments

- The guest workspace supports fictional text messages and does not pretend to
  upload or record private content. Authenticated composers show the actual
  attachment and supported microphone controls.
- Images, PDF, MP4/WebM and supported audio can be selected and previewed where
  the browser supports playback. PDFs are downloaded, not embedded in frames.
- The currently configured Spark-mode path stores validated attachments up to
  600 KiB in membership-protected Firestore media documents. It does not call
  Cloud Storage for larger files. Existing Cloud Storage file references are
  preserved and clearly marked unavailable while that integration is disabled.
- Selection, preparation and send acknowledgements have distinct states.
  Determinate percentages are used only for a provisioned Storage transfer.
  Cancellation is available before the Firestore commit starts. Failed or
  canceled sends retain the selected attachment and caption for retry or
  removal. Cleanup of a started Storage transfer is attempted on failure;
  the interface reports uncertainty rather than claiming cleanup succeeded.
- Voice-message capture uses a supported browser codec, permissioned microphone
  and a 60-second recording maximum. Actual attachment forwarding is not
  advertised; existing text forwarding remains supported.

## Search and workspace

LoopFind searches visible conversations and directory entries. Guest mode searches all
local fictional conversations, including guest-created messages and attachment names.
Authenticated search covers loaded messages and files; an explicit online action may
read the latest 25 messages in up to five other member-scoped conversations. Results
are a bounded, in-memory snapshot, not a server-side full-history index. There is no
Firestore query per keystroke. Results are categorized and highlighted without HTML
injection. Selecting a result opens its conversation and attempts to locate the message;
if it is no longer available the interface reports that limitation. Conversation filtering
and in-conversation search remain distinct.

Folder filtering uses one labeled selector instead of a duplicate row of chips.
Private notes, appearance controls, privacy settings and priority conversations
keep the same shared design language. Production and visual-review LoopSpace
use one template; the review environment remains isolated from production and supports fictional in-memory edits.

## Verification boundaries

Browser tests use fictional guest data and Firebase emulators with test accounts.
The emulator tests use actual file bytes and a controlled fake microphone
device, not a real person's microphone. Security rules and deployment guards
are unchanged. Automated accessibility checks exercise focus, contrast, reflow
and common controls; they do not constitute formal WCAG certification.

## Adaptive workspace — January 2027 review candidate

The existing Angular settings navigation, inbox, LoopSpace and LoopStudio now
share a remembered desktop collapse preference; the mobile disclosure remains
touch-friendly. A full-height desktop rail and fluid grids make use of large
screens without inventing content. Studio's control groups use two columns on
wider screens with a sticky, interactive local sample; presets update the
existing appearance preferences. On small screens the landing showcase
automatically selects the phone layout and authentication panel boundaries
prevent controls from overlapping in transition.

LoopSpace supports grid/list views, collection filtering and sorting, and
multi-task checklists using plain readable task lines in the existing item
body. Individual completion updates are supported; legacy single-item
checklists retain their original representation. The existing owner-only
permissions and storage schema are unchanged. The collection's view state is
volatile and scoped to the active account or guest session. Persistent
per-item pins, custom categories and a separate personal file store are not
implemented; saved-message navigation remains available.

Custom conversation folders can be created empty, renamed, removed and reordered
within the active tab. Existing authenticated per-conversation assignments remain
durable Firestore preferences; empty folder metadata and custom order are not
synchronized across devices or persisted after a reload. Inbox filter and
scroll state are held in memory for the active account, cleared on sign-out or
account change.

With Firebase Storage disabled, the 600 KiB attachment limit remains enforced.
For supported JPEG, PNG and WebP images over that limit, an optional on-device
optimizer accepts input up to 10 MiB and bounded pixel dimensions, re-encodes a
smaller JPEG and presents the exact output size for explicit acceptance. This
is lossy, can flatten transparency/animation, strips original metadata, and
does not upload the original. No third-party image service, added dependency,
database chunking or billing activation is used. Other file types retain their
existing limit.

No Firebase rule, index, provider, deployment configuration or dependency
change was made in this workspace pass. Review previews remain guest-only.
