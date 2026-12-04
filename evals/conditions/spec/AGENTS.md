# Instructions

Build the screen as a DNA screen spec: a JSON file made only of DNA components, with props that take token names.

- Write the spec to `screen.json`: `{ "version": 1, "title": "…", "root": { "type": "Stack", "props": { "gap": "lg" }, "slots": { "default": [ … ] } } }`. Text slots take a string; node slots take a list of nodes. `examples/` holds complete, valid screens to copy from.
- The catalog in `dna-catalog/` is the reference: `llms.txt` lists every component by layer with one line each; `components/<Name>.json` has a component's props as JSON Schema, its slots, rules and examples. Read a component's file before using it and never use a prop, slot or value it does not list.
- Validate: `npx dna validate screen.json --json`. Each issue has a `code`, a JSON `path` into the spec, a `message`, and often `expected` values or a `suggestion`. Fix every issue at its path and validate again until the report says `"valid": true`.
- Look at it: `npx dna shot screen.json --out shot.png` draws the screen on web and on a phone (`--mode dark` for dark). Open the PNG and check hierarchy, spacing and truncation like a designer would; fix the spec, not the image.
- A spec is a layout: buttons carry no behaviour. Dark mode and the platform are the renderer's job, not yours.
- Check: `npx dna validate screen.json --json` must report `"valid": true`.

The task itself is described in `TASK.md`; the brief is `BRIEF.md`.
