# Density and export study

This completes the density/export/recording portion of the three-theme study. Open [the local report](http://127.0.0.1:4303/study/generated/) after serving `examples/themes` on port 4303.

## Reproduce

From the repository root:

```sh
pnpm --filter @dna/web build
node --import tsx examples/themes/study/build.mjs
node --import tsx examples/themes/study/check.mjs
node --import tsx examples/themes/study/report.mjs
python3 -m http.server 4303 --bind 127.0.0.1 --directory examples/themes
# In a second terminal, with the earlier identity comparison generated:
node --import tsx examples/themes/study/record.mjs
```

Chrome is required for checks/captures. The optional recording uses Playwright's installed ffmpeg helper and system `ffmpeg` to also produce MP4. It is a silent approximately 60-second walkthrough, not a narrated presentation. Generated files are ignored by Git. The identity comparison remains in `../demo/`; rebuild it first if absent. Fonts are application-loaded Google Fonts with fallback stacks.

`build.mjs` creates 12 Orbit previews: density 0.75/1/1.25 × dashboard/form × light/dark. Only `space.density` changes; all other theme parameters, source specs and viewport sizes stay fixed. It also runs `dna theme export` and bundles `consumer.tsx`, a separate React entry point that consumes the exported CSS/native JSON. The bundle manifest rejects studio/compiler and preview-page imports. The same account-settings spec renders on web and native-web. The consumer supplies the icon weight and root colour-mode scope as well as tokens. This is local artifact portability with workspace dependencies, not a clean external installation or a published package test.

`check.mjs` measures component content heights, control heights, unchanged heading size, horizontal pane overflow and visible list items; runs web axe WCAG 2.0/2.1 A/AA; captures paired and full-height native images. It verifies the consumer's exact exported light/dark button colours and 36px height on both renderers, mode switching, editing and opening/cancelling a dialog. It waits for the dialog's exit animation before checking closure. `--consumer` refreshes consumer evidence while retaining previously measured density cases.

## Findings

| Density | Controls | Web dashboard | Web form | Phone form content |
| --- | --- | --- | --- | --- |
| 0.75 | 27px | 572px | 504px | 898px |
| 1.0 | 36px | 652px | 603px | 1077px |
| 1.25 | 45px | 748px | 702px | 1239px |

Both modes produced the same dimensions. Headings stayed 24px. Compact reduces web form height by 16.4% relative to default, but controls shrink too. Density currently couples spacing and control sizes. Leave the default unchanged; evaluate a phone control-size floor in the real-device workflow. All three phone forms still need scrolling; this study does not imply that compact fits everything on one screen. All three density levels kept the same three measured project list items visible in the dashboard's initial phone frame, so no additional visible-item benefit was observed for that list.

All 12 density cases had no horizontal pane overflow, browser errors or axe violations for the checked web rules. Native-web screenshots and native unit tests are not a real-device or assistive-technology audit. The meaningful font/spacing differences were visually inspected in representative screenshots.

## Review

[Claude's review and dispositions](../../../docs/reviews/2026-10-15-claude-theme-vocabulary.md) cover the pinned theme/vocabulary range `c294a23..c810987`, before this study. Claude found no blocking architecture/design defects. Two rendering defects were reproduced and fixed: decorative thumbnail fallbacks no longer paint clipped text, and disabled web rich-row descriptions now use disabled colour. The gallery editor's lack of graphic/hard controls is a deferred minor; JSON/CLI already support both. Original consumer-brief/output provenance is now linked explicitly.

The review did not independently run tests or inspect images. The newer density/export implementation is verified by the author and browser checks, not included in Claude's pinned verdict. The next product milestone is one full working flow including failure/recovery and a real-phone check; a repeated instruction-only composition study can establish consistency later.

Final repository verification: `pnpm test` 11/11 tasks executed and passed (web 487, native 431, preview 11); `pnpm typecheck` 10/10 passed (2 cached); `pnpm lint` passed. All 50 report resources returned HTTP 200. Walkthrough verified as H.264, 1440×900, 59.68 seconds.
