# Expressive vocabulary

Miguel approved implementation while away on 2026-10-15. The source of truth must be instructions, contracts and code references, not screenshot interpretation or generated artwork. Preserve the existing benchmark outputs and theme study. This is an additive kit capability, not a model harness.

User correction, 2026-10-15: remove all invented logo symbols, loose ornaments and avatar motifs. Identity should use typography and backgrounds; artwork should depict UI, documents or diagrams. This supersedes the initial motif proposal, including its default cover graphics.

## Outcome

Agents can compose illustrated onboarding, typographic avatars and believable document covers using validated JSON. The same instructions render on web and native, adopt Zero/Punch/Orbit, and remain usable with long content, missing images and dark mode. Screenshots are verification output only.

## Design

- `Illustration`: decorative, deterministic vector recipes `workspace`, `documents`, `growth`. Tone and bounded size are the only art-direction inputs. Shared vector geometry lives in contracts; web SVG and react-native-svg adapters resolve semantic token roles. No external asset, random layout, raw colour, path or coordinate props.
- `DocumentCover`: `typography` by default with optional `wireframe`/`chart` sketches, brand, title, optional subtitle/footer and tone. Real text stays text and wraps. Always identified as an illustrative cover, never a rendered document. Artwork does not obscure text. The cover may grow for long content.
- `Avatar`: additive ring, tone, heading/label initials, a named status indicator. Status labels join the accessible name and cannot coexist with decorative-only avatars. Preserve existing defaults and picture fallback; changing a failed image source retries it.
- `Image`: actual product media only, with named aspect ratio, fit, alt/decorative semantics and loading/error fallback. New sources reset state. No network images in the examples.
- Card and EmptyState gain one bounded `visual` slot. EmptyState suppresses its default icon when a visual is supplied. Slots accept the appropriate new visual components, not arbitrary interactive controls.
- Person/file table cells extend useful rich content through typed data. They remain sortable by their textual label, expose a meaningful accessible value and preserve native row representation. Existing text/number/badge cells remain compatible. No new action model in this increment: existing rowAction remains the route into details.
- Catalog instructions explain intent and tradeoffs. New components contain examples; human docs reference their contract and renderer source. Recipes are composed from independent components, not full-screen presets.

## Acceptance

1. Unknown recipes, raw style props, empty labels and invalid combinations fail validation with paths.
2. Every component is registered/exported by both renderers; contract examples pass existing conformance suites.
3. Tests cover hidden decoration, named status, failed-source recovery, rich-cell validation/rendering/sorting and visual-slot limits.
4. Valid examples demonstrate onboarding, file details and a distinct editorial/research brief using only contracts/code instructions.
5. Capture the shared showcase in all three themes and both modes, inspect web and native-web, and check overflow at compact widths. Real device testing is explicitly separate.
6. Run repository tests, typecheck, lint and validation; document results and remaining limitations. Preserve the earlier density/export/recording work in the handoff.

## Boundaries

No dependency additions, public publishing, merges, generated bitmap assets, unrestricted styling or document rendering engine. Fixed vector geometry is library implementation, not a new agent-facing drawing language. Theme parameters/tokens continue to own style. No claim that validation measures aesthetic quality or that a hand-authored example is an independent agent benchmark.
