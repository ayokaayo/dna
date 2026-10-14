---
name: dna
description: Build screens and themes with DNA, the agent-native design system. Use when asked to design, mock up, build or theme a screen, page or UI in a repo that has DNA (a `dna` command, `@dna/web`, `@dna/native` or `examples/screens`). Covers the spec-validate-shot loop, theme minting from parameters, and the rules that keep output on the system.
---

# DNA

DNA is a design system whose source of truth is code: Zod component contracts and DTCG tokens. The same 63 contracts render on web (`@dna/web`, React) and on phone (`@dna/native`, React Native). Agents build screens as JSON specs made only of those components, with props that take token names, never raw CSS values. Every spec is checked against the contracts before anyone sees it, and every theme is generated from about twenty parameters with its text contrast proved in light and dark.

Run every command from the repo root with `pnpm exec dna …`. The command needs no network.

## Build a screen

1. **Read the catalog.** `pnpm exec dna catalog --out dna-catalog` writes `llms.txt` (one line per component, by layer), `catalog.json`, `theme.schema.json` and `components/<Name>.json`. Read `llms.txt` to choose components, then the `components/<Name>.json` of each one you use. Never use a prop, slot or value it does not list.
2. **Write the spec**, `screens/<name>.json`:
   ```json
   { "version": 1, "title": "Team", "root": { "type": "Stack", "props": { "gap": "lg" }, "slots": { "default": [
     { "type": "PageHeader", "props": { "title": "Team", "description": "Everyone in the workspace." } },
     { "type": "Button", "props": { "label": "Invite", "variant": "primary", "iconStart": "plus" } }
   ] } } }
   ```
   Text slots take a string; node slots take a list of nodes. `examples/screens/*.json` are complete, valid screens to copy from.
3. **Validate.** `pnpm exec dna validate screens/<name>.json --json`. Each issue has a `code`, a JSON `path` into the spec, a `message`, and often `expected` values or a `suggestion`. Fix every issue by its path, then validate again until the report says `"valid": true`. Codes: `unknown-component`, `unknown-prop`, `invalid-prop`, `unknown-slot`, `missing-slot`, `slot-takes-text`, `slot-takes-nodes`, `slot-too-few`, `slot-too-many`, `slot-type`, `placement`, `composition`, `deprecated`.
4. **Look at it.** `pnpm exec dna shot screens/<name>.json --out <name>.png` draws the screen on web and, beside it, on a phone through the native components. Open the PNG and check it the way a designer would: hierarchy, spacing, truncation, empty and loading states. Then `--mode dark`. Fix the spec, not the image. `pnpm exec dna preview screens/<name>.json` serves the same view live for a person, reloading on every save.

Rules the validator enforces, so follow them from the start:
- A slot accepts only the components its contract lists, within its `min` and `max`. Layers nest downwards: an organism can hold molecules and atoms, never the reverse.
- Some components must sit inside one that draws a box (`placement`), and some slots have composition rules, such as one primary action per dialog.
- Props that take tokens (`gap`, `padding`, `tone`, `size`) take the token's name. There is no prop for a raw colour or length anywhere; if a design seems to need one, change the layout, not the system.

## Make a theme

A theme is a `<name>.theme.json` of parameters, not hand-picked tokens. `pnpm exec dna theme schema` prints each parameter and what it does; `examples/themes/harbor.theme.json` is a complete one.

1. Start from the brief's mood: a master colour (or `null` for grey), the neutral hue and chroma, fonts, base size and ratio, density, radius, depth, stroke, motion speed, icon weight.
2. `pnpm exec dna theme check <file> --json` until it passes. The generator derives every token and proves every text role's contrast in both modes; it also says which roles it moved along their scales to get there. Change parameters, never tokens.
3. See it on real screens: `pnpm exec dna shot examples/screens/dashboard.json --theme <file>` in both modes.
4. `pnpm exec dna theme export <file> --out <dir>` writes `theme.css`, DTCG tokens and `native.json` for use elsewhere.

## In app code

When a screen is written as JSX against `@dna/web` instead of a spec (`apps/**`), the same vocabulary holds: components from `@dna/web`, props that take token names, and `import "@dna/web/styles.css"` once. The lint rule `dna/no-raw-values` fails on raw colours, raw lengths and arbitrary Tailwind values, so run `pnpm lint` before finishing.

## When something is missing

If no component or prop can express what the brief asks for, say so and build the closest valid screen; do not invent a prop, add a raw value, or reach past the components. Buttons in a spec carry no behaviour: a screen spec is a layout, and an app wires actions in code.
