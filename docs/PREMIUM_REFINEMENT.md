# Premium interface refinement (review candidate)

This branch starts from the published ChatLoop 4.0 application. It changes the interface, preserves the existing implementation and does not change Firebase rules, data, indexes, provider settings, dependencies, or deployment targets.

- The public page now has a distinct visual identity and an interactive fictional conversation preview, with separate examples of LoopSpace, LoopStudio, LoopFind, LoopShield and LoopFocus. These demonstrations are explicitly samples, not account data.
- The messenger uses one consolidated component stylesheet with a bounded message column, consistent text sizes, readable timestamps, a fixed flex composer and an independently scrolling list/log. Dialogs and popovers use the opaque theme panel. Mobile navigation has a labeled menu for secondary actions rather than clipped horizontal controls.
- Archive, folder and focus section changes reconcile the active conversation while retaining draft text. Opening saved/located messages resets incompatible filters.
- Login, registration, profile, contacts, people, group/channel management, private space, appearance and account/privacy settings use a consistent accessible theme, accent, focus and card system.
- The existing reduced-motion and reduced-transparency preferences remain supported. All six visible colors are tested in light and dark mode. The guest preview remains isolated from Firebase production data.

The existing automated suites cover message operations, account recovery, provider linking on local emulators, two-account messaging, private workspace, authorization and storage restrictions. Added regression coverage exercises the landing interactions, archive/folder/focus transitions, mobile navigation, theme/accent contrast, and composer bounds. Optional local screenshot capture uses fictional/emulator records only; the repository CI workflow remains unchanged and does not publish screenshot artifacts.

Review a guest-only Netlify Deploy Preview and its CI results before merging. No production publication is authorized by a preview or by passing CI.

## Guest-only visual review routes

The isolated preview additionally exposes the actual auth layout with read-only fictional details at `/login`, `/register` and `/forgot-password`. Provider buttons and form submissions report that no request was sent. `/demo/space` and `/demo/shield` show sample workspace and settings controls without authentication, Firestore, external links or persistence. `/demo/find` and `/demo/focus` use the existing guest inbox, opening the named feature directly. `/demo/studio` remains real guest appearance controls. All protected `/app/*` routes still show the safety notice.

The public browser suite also builds the actual preview configuration into a separate directory and checks these routes interactively under its generated strict preview headers, including no external requests, no real credential entry, no persistence, and protected-route isolation.
