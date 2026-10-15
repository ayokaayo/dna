# Three identities, one system

The same dashboard and form are rendered as:

- **Zero:** the unchanged neutral control.
- **Punch:** neo-brutalist, with Space Grotesk, orange-red accents, square corners, 3 px graphic edges and hard diagonal shadows.
- **Orbit:** a conventional SaaS direction, with Geist, indigo accents, cool surfaces, 12 px corners and soft shadows.

Orbit is an editorial interpretation of a familiar SaaS direction, informed by [shadcn's semantic theming model](https://ui.shadcn.com/docs/theming). It is not a copy of another library or a claim about measured popularity among AI tools.

## Compare

Open `generated/index.html`, or serve `generated/` on localhost. The comparison has Dashboard/Form and Light/Dark tabs. Each image opens a live web/native preview with links to switch identities while keeping the current screen and mode. The same two screen specs drive all twelve variants. Inputs, selects and toggles can be inspected; Save changes and New project are illustrative actions.

All differences come from theme parameters. There are no per-theme layouts, token overrides or component CSS patches. Shared `Surface` components request the same raised shadow in every theme: subtle in Zero, soft in Orbit, and hard in Punch.

## Rebuild

From the repository root, prepare the previews:

```sh
node --import tsx examples/themes/demo/build.mjs --prepare
```

Capture the same two screens in both modes for each theme (requires Chrome):

```sh
for theme in zero punch orbit; do
  theme_file="examples/themes/${theme}.theme.json"
  if [ "$theme" = zero ]; then
    theme_file="packages/tokens/src/themes/zero.theme.json"
  fi
  pnpm exec dna theme export "$theme_file" --out "examples/themes/demo/generated/exports/$theme"
  for screen in dashboard form; do
    for mode in light dark; do
      pnpm exec dna shot "examples/themes/demo/$screen.json" \
        --theme "$theme_file" --mode "$mode" \
        --out "examples/themes/demo/generated/$theme-$screen-$mode.png"
    done
  done
done
node --import tsx examples/themes/demo/build.mjs
python3 -m http.server 4301 --bind 127.0.0.1 --directory examples/themes/demo/generated
```

Open http://127.0.0.1:4301. Generated files are local and git-ignored; the theme parameters, fixtures and builder are versioned. Exports include CSS, native theme data, DTCG tokens and the contrast report.

## What this exercise exposed

Two optional parameters were added to the generator:

- `shape.shadowStyle: "hard"` creates opaque, zero-blur diagonal shadows. `depth` controls offset distance; zero removes the shadow. The default remains `"soft"`.
- `color.strokes: "graphic"` gives structural boxes and controls high-contrast edges in both modes. Structural borders join the existing contrast checks.

The existing soft/minimum/strong stroke styles retain their behaviour. Zero's emitted CSS and native theme values stay unchanged; its resolved parameter metadata now explicitly records the default soft shadow style.

## Verification and limits

All twelve screenshots were visually inspected on 2026-10-15. Punch's display text and metrics fit the captured phone width; the form stacks as expected. Zero's phone revenue change wraps to two lines. Project descriptions can truncate in the narrow native list, and lower content falls outside the phone's initial viewport. These previews use react-native-web, not a physical device.

Contrast checks: Zero 46, Punch 50 (including graphic structural borders), Orbit 46. New tests cover hard shadows in CSS/native, depth zero and graphic border contrast in both modes. All 11 repository test tasks passed without cache. All 10 repository typecheck tasks and targeted lint passed.

This completes the first visual identity comparison. The [follow-up study](../study/README.md) completes the controlled density comparison, exported-theme consumer and silent 60-second walkthrough, with measurements and Claude review.
