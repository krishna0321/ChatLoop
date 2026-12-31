# ChatLoop modern product system — component decisions

The current draft retains Angular, TypeScript, Firebase and the existing Lucide
icon package. No UI package, React runtime, paid component or copied third-party
component source was added. Reuse comes from existing Angular components and
shared native controls implemented once across product routes.

| Official source inspected | Applicable pattern / licensing decision |
|---|---|
| [Angular animations](https://angular.dev/guide/animations) and [CSS animations](https://angular.dev/guide/animations/css) | Native Angular `animate.enter`, CSS keyframes/transitions and reduced-motion queries. Implemented original animations in the landing tour, inbox, note collection and account screens. |
| [Angular Material sidenav](https://material.angular.dev/components/sidenav) ([MIT license](https://github.com/angular/components/blob/main/LICENSE)) | Collapsible navigation and overlay drawer structure. Implemented a native Angular grid rail, accessible resizer and details overlay instead of adding a new runtime. |
| [Angular Primitives](https://angularprimitives.com/) ([Apache-2.0](https://github.com/ng-primitives/ng-primitives)) | Semantic dialog/tabs/slider behavior. Native dialog, range sliders, keyboard controls and group labels follow accessible web patterns. No package installed. |
| [Spartan](https://www.spartan.ng/) ([MIT](https://github.com/spartan-ng/spartan)) | Angular-native styled-control design patterns considered. Existing Angular version and original primitives kept; no package imported. |
| [shadcn/ui login blocks](https://ui.shadcn.com/blocks/login), [sidebar](https://ui.shadcn.com/docs/components/aria/sidebar), [carousel](https://ui.shadcn.com/docs/components/base/carousel) ([MIT](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md)) | Split authentication layout, collapsible rail, resize affordance, segmented choices and carousel design inspiration; adapted original Angular/HTML, not React code. |
| [Uiverse](https://uiverse.io/elements) | Site describes user-submitted elements under MIT. Input, button and hover concepts inspected; no contributor's source or asset copied. |
| [Aceternity carousel](https://ui.aceternity.com/components/carousel), [Apple cards](https://ui.aceternity.com/components/apple-cards-carousel), [pricing/license terms](https://ui.aceternity.com/pricing) | Visual inspiration only because component redistribution terms vary. No source, Tailwind/Motion dependency or premium component used. |
| [React Bits](https://reactbits.dev/) ([MIT + Commons Clause](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md)) | Visual inspiration only; redistribution restrictions are not compatible with importing or porting protected component code into this public repository. |

## Original reusable components

- Shared `--cl-*` material, spacing, type, radius and motion tokens integrate
  the existing persisted theme preferences.
- `cl-segmented`: animated indicator and semantic pressed buttons, reused by
  the conversation filter, Studio layout/bubble controls and Space filters.
- `cl-settings-navigation`: one responsive desktop sidebar/mobile disclosure
  stack for account, preferences, privacy, Studio and Space.
- Shared production/review LoopSpace collection and editor, real native modal
  semantics. Guest edits are held only in volatile tab memory and never save production content.
- Shared real/review authentication layout with original interactive illustration
  and actual provider labels; review-only routes never send credentials.
- The messaging rail, context menu, width resizer, media affordance and
  attachment UI preserve real permissions. The guest affordance uses bundled fictional files in the local session, not a real upload or microphone action.

All written product copy, layout code and animations are original. Existing
ChatLoop branding and sample assets are reused. No third-party component code
is redistributed, so no new third-party source or attribution files are required.

## Responsive refinement

The existing shared system was extended with original CSS grid tracks for a
non-overlapping conversation details pane, a modal drawer at narrower widths
with native inert state and keyboard focus management, physically animated
authentication split panels, and compact grouped account/appearance/privacy
settings using native checkbox switches. Existing Lucide icons and Angular
routing/component patterns are reused. The guest attachment picker uses the
repository's existing fictional lake illustration and a new original fictional
one-page PDF. Both are bundled same-origin assets; sample messages exist only
in the guest session and never invoke Firebase uploads or microphone access.
The PDF contains invented itinerary text, not a company or user document.
No new third-party assets, libraries, or copied component code were added.

## Guest session continuity and frost refinement

The same original Angular architecture now retains fictional conversations,
read state, drafts, pending and sent sample files, bookmarks, folders, guest
notes and locally saved fictional preferences across SPA guest routes through
a root-provided in-memory service. The guest records reset on explicit exit
or full reload. Real authenticated state never uses these records. The
original responsive palettes use frost-white and ice-blue in light mode and
midnight materials in dark mode; the independent selected accent remains
configurable. Auth backgrounds and illustrations crossfade between actual
routes and the landing tour consolidates duplicated examples. Existing message
rows never fade out on route entry; only newly arriving records receive a
short position-only animation. All UI changes remain original code and
Angular-native patterns; no new dependency, paid component or copied source.

## Finishing pass

The compact landing hero uses the original interactive product tour, not a
second copy of its demonstrations. The welcome/authentication panels apply
native CSS lighting and motion while respecting the existing reduced-motion
preference. The final workspace uses the existing segmented control for
filtered loaded media, shared native switches for appearance and privacy,
and original CSS for message actions and depth. No external image gallery,
third-party emoji picker, network-loaded attachment thumbnail, or copied
component source is introduced. A guest sample can be forwarded locally; the
real attachment capability and Firebase model are unchanged.

## Functional finishing

Local guest contact search, room creation and assigned conversation folders use
the existing in-memory guest workspace; real account settings retain the
existing private per-conversation preference field. The guest room is empty
until a guest actually sends a message. Original bundled illustration metadata
and local download URL now agree with the Media catalogue. Image previews use
the existing validated attachment bytes or bundled local asset; PDF details
offer a real download without loosening frame/object restrictions for an
embedded document reader. The native emoji picker supports category and text
filtering from an original small literal set, without remote font/emoji
services. Existing accessible Angular components are reused. No new component
library, copied component source or license obligations were introduced.

## Mobile-first refinement

The phone-size sample uses the existing Angular template and local fictional data
with real inbox-to-thread navigation and a back action. The real workspace uses
the native Visual Viewport API, safe-area-aware CSS and existing accessible
Angular controls; settings sliders, dialogs and navigation retain the existing
component architecture. Theme palette changes are applied atomically so readable
foreground and background colors update together. No external React or component
library code was added, and no new license or remote asset dependency was introduced.
