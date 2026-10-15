# Claude review: themes and visual vocabulary

Pinned range: `c294a23..c810987`. Requested by Miguel, 2026-10-15. Claude Code `opus`, read-only Read/Glob/Grep; no independent test execution or screenshot inspection. The density/export study added afterward is outside this review.

## Author disposition

- Thumbnail fallback and disabled-row description defects reproduced with failing tests, then fixed in this follow-up. These are bounded rendering fixes; no vocabulary expansion.
- Original consumer evidence is preserved in [the original brief](evidence/consumer-original-brief.md) and [the original output](evidence/consumer-original.json). The output matches the SHA-256 recorded in examples/expressive/results.json. The original output intentionally uses the superseded contracts; use the migrated example for current rendering.
- Gallery editor controls for graphic strokes/hard shadows remain a minor follow-up; JSON authoring and CLI export support them.
- Browser evidence covers Chromium and web axe only. Native-web is visual/unit-test evidence, not device or assistive-technology certification. No server-rendered media lifecycle claim is made. SVG rounded corners/strokes are inspected in Chromium; cross-browser verification remains open.
- Density/export checks added later establish local consumer portability with existing workspace packages; they do not establish installation outside this repository.

## Original reviewer response

I found no blocking defects in the pinned range. I found two small rendering defects and two minor gaps in evidence and tooling. I worked only from reading: I didn't run tests, builds or browsers, and I didn't open any screenshots. Every pass count below is the author's claim, not something I reproduced.

## Strengths

- **The vocabulary stays closed.** Recipes, cover variants, aspect ratios, fit and tones are all fixed lists. The shared shapes in `packages/contracts/src/visuals.ts` are internal, and props can't pass raw colour, paths or coordinates. Removing Motif and the decoration props is enforced by tests (`packages/contracts/test/visuals.test.ts:20-21,35`), not just discouraged in the docs.
- **Web and native match by construction.** Both renderers draw the same shapes and map colours from the same theme tokens; `Visual` in each `lib/visual.tsx` uses the same mapping. New components go into `Record<CatalogName, …>` on both sides, so leaving one out fails typecheck. All 65 contract ids map to existing `.contract.ts` files and existing web/native components, so the new `sources` paths in `agents.ts` are correct.
- **Image recovery is sound.** Both `Image` and `Avatar` reset when the source changes (`key={p.src}`), so a late load or error from the old image can't affect the new one. Web and native tests cover error, then a new source, then load.
- **Accessibility rules are in the schema, not left to judgement.**
  - An Image without alt text must be marked decorative.
  - An Avatar with a status can't be decorative, and the status label is added to its name.
  - Person/file cells must match their column type, and errors carry exact paths (`table.contract.ts:77-87`).
  - Sorting uses the cell's label text on both platforms.
- **The theme study is minimal and safe.** `shadowStyle` defaults to `soft`. The only change to the generated files is one metadata line in `resolved.json`, which supports the claim that Zero's output is unchanged. Graphic borders are added to the existing contrast checks rather than exempted.
- **The evidence is honestly scoped.** The docs state the limits: native previews run as React Native Web, not on a device, and the consumer test was one run that was later migrated.

## Findings (by priority)

**1. Small file thumbnails show clipped fallback text — Low-Medium**
- **Where:** `packages/web/src/components/RichCell.tsx:9` and `packages/native/src/components/RichCell.tsx:13` put an `Image` in a `control-sm` box (about 32px). Web `Image.tsx:14` and native `Image.tsx:15` always show "Loading image" or "Image unavailable" with `p-sm` padding.
- **Trigger:** any file cell with a `src`, while the image loads or after it fails.
- **Impact:** a fragment of cut-off text appears where the thumbnail should be. The image is decorative, so screen readers aren't affected. No example uses a file cell with `src`, so the 30 browser checks never hit this.
- **Smallest fix:** in `Image`, show the fallback text only when it isn't decorative. Decorative media then shows just the neutral background, which also matches "Decorative media is always hidden". Add one test per renderer.

**2. Web disabled rows keep the muted colour for file/person details — Low (platforms differ)**
- **Where:** `packages/web/src/components/RichCell.tsx:12` hard-codes `text-fg-muted` on the description. That overrides the disabled colour `.table-row[data-disabled]` sets (`styles.css:369`). Native fixed this with a `disabled` prop and has a test for it; web has neither.
- **Impact:** in a disabled row, the description ("Designer", "2 MB") still looks enabled on web.
- **Smallest fix:** mark the description with a data attribute and add one CSS rule, following the existing pattern at `styles.css:411`. Add a test like the native one.

**3. The consumer test's original input isn't clearly linked — Low (evidence)**
- **Where:** `brief.md:281` already contains the post-correction "no logos/ornaments" wording, but `brief.md:285` says the consumer used "the original text brief". `results.json:1552` records a SHA-256 for the original spec without saying where that file is.
- **Impact:** a reader can't tell what the consumer actually saw.
- **Smallest fix:** one sentence pointing to the revision that holds the original brief and spec (likely `4a13105`, which I couldn't check).

**4. The gallery theme editor can't select the new options — Low (tooling, optional)**
- **Where:** `packages/web/gallery/themes.tsx:29,34,289` limits strokes to soft/minimum/strong and has no shadow-style control.
- **Impact:** anyone using the gallery editor can't pick `graphic` or `hard`. Theme files and export are unaffected. This only matters if the gallery editor is meant to cover every theme setting; otherwise it's fine to defer.

## Readiness verdict

**Ready as an experimental capability** (every new contract is marked `experimental`). Nothing blocks owner review. Fix findings 1 and 2 before treating Image or rich table cells as stable. Both are a few lines each. The evidence claims match what the code and check scripts can support, with two caveats:
- What the handoff calls "layout checks" are only a row-height limit and a figure-margin check (`check.mjs:394-395`).
- The accessibility scan (axe) only covers the web half of each page, not the React Native Web half. The README states this correctly; `handoff.md` words it more broadly.

## What I didn't judge, and why

- **Whether tests, typecheck, lint and browser checks pass:** I had no shell and ran nothing.
- **Visual quality** (illustrations, Punch and Orbit, the dark-mode look of hard shadows): I didn't view the screenshots. Shadows are black in both modes, here and in the existing soft shadows. That's a design decision, not a defect.
- **CSS variables in SVG attributes:** web `Visual` sets `rx` and `stroke-width` through CSS variables. I'm not certain every browser accepts that. A cheap check is reading the computed `rx` of a rendered rect in `check.mjs`, or moving those two values into `style`.
- **Server-rendered pages:** an image that finishes loading before the page becomes interactive could stay stuck on "Loading image". DNA's previews render in the browser, so this isn't exercised and I didn't treat it as a defect.
- **Real-device and screen-reader behaviour,** including native `boxShadow` strings: outside the evidence available.

## Strategic assessment

It's still a coherent system that agents can use. Agents pick from a fixed set of options, theme files decide style, and code enforces the rules. Taking out Motif made the vocabulary smaller, which strengthens that. The main long-term risk is adding illustration recipes one by one. Keep each new recipe as reviewed code, as the guide says.

What to prove next, in order:
1. **Finish what's already planned:** the density comparison, an exported theme used in a separate example, and the short recording. The export test checks a claim no screenshot can: that the tokens work outside this repo.
2. **A small repeated instruction-only test:** for example, 2 briefs × 5 fresh runs, counting how many pass validation first time and whether any break the no-ornament rule. That turns the one smoke test into evidence that agents can find and use the vocabulary reliably.
3. **One real-device pass** for Image, Avatar status and hard shadows before calling the native side stable.
