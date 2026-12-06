# A richer vocabulary, enforced by code

DNA's visual expression starts with instructions, contracts and reference implementations. Agents choose from typed capabilities; they do not interpret screenshots into unbounded styling. The illustrations are vector code with no external images, model calls or random geometry.

## Choose a capability

| Need | Component | Public choices |
| --- | --- | --- |
| A welcoming illustration | Illustration | workspace/documents/growth recipe, tone, bounded size |
| A believable document placeholder | DocumentCover | brand, title, subtitle, footer, typography/wireframe/chart, tone |
| A person with character or presence | Avatar | ring, tone, initialsStyle, named status |
| Actual supplied media | Image | src, alt/decorative, named aspect ratio, fit |
| People/files in a data grid | Table | person/file columns and matching typed cells |

Card accepts one Illustration, DocumentCover or Image in `visual`, above the title. EmptyState accepts one Illustration or Image in `visual`, replacing its icon. These slots reject interactive content. JSX callers use the equivalent `visual` prop; like other DNA JSX slots, its ReactNode type is not structurally validated. Use JSON specs for full slot enforcement.

```json
{
  "type": "EmptyState",
  "props": { "title": "Your next chapter starts here", "description": "Create a project to collect ideas with your team." },
  "slots": {
    "visual": [{ "type": "Illustration", "props": { "recipe": "workspace", "tone": "accent" } }],
    "actions": [{ "type": "Button", "props": { "label": "Create project", "variant": "primary" } }]
  }
}
```

Identity comes from typography, background colours and content-relevant UI sketches or diagrams. Do not invent a logo symbol or scatter loose ornaments. Brand names stay text unless the application supplies an actual identity and requests its use. Meaningful action icons and named status indicators remain supported.

`DocumentCover` defaults to `typography`, with no illustration. `wireframe` adds a miniature UI layout; `chart` adds an illustrative bar chart. The chart has no data API and must never be presented as actual metrics. Illustration recipes contain UI cards, document layouts or chart sketches, without detached symbols.

## What is enforced

The unreleased Motif component, Illustration.motif and Avatar.decoration props have been removed. Old specs using them fail validation; remove those props/nodes and replace orbit/blocks cover variants with typography, wireframe or chart. This is enforced in the vocabulary, not just discouraged in prose.

Contracts reject unknown recipes, raw drawing/style props, invalid slot types/counts, empty cover content, meaningful images without descriptions, hidden avatar status, and mismatched person/file cells. Renderers hide decoration, preserve text semantics, apply theme tokens and own media fallbacks. Avatar status joins the accessible name. Changing a failed media source retries loading.

`Illustration` scenes are hidden from assistive technology; their abstract cards and bars are not live content or data. Put meaning in adjacent text. `DocumentCover` displays “Cover illustration” and does not claim to render an actual file. For real files the application supplies a preview URI to Image. Media loading and error labels retain the image's alt text as its accessible name.

## What remains judgement

Use one focal visual per section as a starting point, leave room for meaningful content, and omit artwork when it adds no useful context. This is guidance, not a schema rule. Validation cannot certify aesthetic quality, whether supplied alt text is accurate, or the truth of the application's content.

Themes control semantic colour, typography, strokes and corners; they do not change the selected recipe's geometry. Fixed viewBox coordinates are internal artwork implementation, not agent props. Static artwork avoids motion and needs no reduced-motion exception. A future recipe can be added as reviewed code without exposing a generic SVG drawing language.

## Source references

- [Illustration contract](../packages/contracts/src/contracts/illustration.contract.ts), [shared geometry](../packages/contracts/src/visuals.ts), [web adapter](../packages/web/src/lib/visual.tsx), [native adapter](../packages/native/src/lib/visual.tsx).
- [DocumentCover contract](../packages/contracts/src/contracts/document-cover.contract.ts), [web](../packages/web/src/components/DocumentCover.tsx), [native](../packages/native/src/components/DocumentCover.tsx).
- [Avatar contract](../packages/contracts/src/contracts/avatar.contract.ts), [Image contract](../packages/contracts/src/contracts/image.contract.ts), [Table contract](../packages/contracts/src/contracts/table.contract.ts).
- Every generated component JSON includes repository-relative `sources` and valid examples. Run `pnpm exec dna catalog --out dna-catalog`.

See [the comparison](../examples/expressive/README.md) for reproducible specs, screenshots and evidence. Existing benchmark outputs remain untouched. Native-web previews and native unit tests are not real-device validation. Table still uses its existing rowAction event; native sorting follows defaultSort and has no new sort control.
