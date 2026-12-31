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
  semantics. The review implementation cannot save production content.
- Shared real/review authentication layout with original interactive illustration
  and actual provider labels; review-only routes never send credentials.
- The messaging rail, context menu, width resizer, media affordance and
  attachment UI preserve real permissions. The guest affordance is explanatory,
  not an upload or microphone action.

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
