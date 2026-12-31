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

LoopFind searches visible conversations and directory entries, plus text and
file names in the currently loaded conversation. It does not imply a server-side
full-history index. Results are categorized, left-aligned, keyboard navigable
and highlighted without HTML injection. Loaded message results jump to the
actual message including its attachment controls. Conversation filtering and
in-conversation search remain distinct.

Folder filtering uses one labeled selector instead of a duplicate row of chips.
Private notes, appearance controls, privacy settings and priority conversations
keep the same shared design language. Production and visual-review LoopSpace
use one template; the review environment remains isolated and read-only.

## Verification boundaries

Browser tests use fictional guest data and Firebase emulators with test accounts.
The emulator tests use actual file bytes and a controlled fake microphone
device, not a real person's microphone. Security rules and deployment guards
are unchanged. Automated accessibility checks exercise focus, contrast, reflow
and common controls; they do not constitute formal WCAG certification.
