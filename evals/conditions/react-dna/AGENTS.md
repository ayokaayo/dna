# Instructions

Stack: React 19 with TypeScript and the DNA design system (`@dna/web`). Nothing else may be added.

- Write the screen in `src/Screen.tsx` as a named export `Screen`, a component that takes no props. The host renders `<Screen />` inside a DNA root with the stylesheet loaded and switches light and dark mode itself; do not import any CSS and do not write any.
- Build only from `@dna/web` components, imported by name (`import { Stack, Card, Button } from "@dna/web"`). The catalog in `dna-catalog/` is the reference: `llms.txt` lists every component by layer with one line each; `components/<Name>.json` has a component's props as JSON Schema, its slots, rules and examples. Read a component's file before using it and never use a prop it does not list. Slots in the catalog are React children or the prop of the same name.
- Props that take tokens (`gap`, `padding`, `tone`, `size`) take the token's name. Never a raw colour, raw length, `style` or `className`; if a layout seems to need one, change the layout.
- Nesting goes downwards through the layers (ecosystem, organism, compound, molecule, atom); some components must sit inside one that draws a box, and some slots limit what they take, as their file says.
- Check: `npx tsc --noEmit` must pass with no errors. A wrong prop or value is a type error.

The task itself is described in `TASK.md`; the brief is `BRIEF.md`.
