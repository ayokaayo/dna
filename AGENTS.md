<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

# Building UI with DNA

Agents build screens as JSON specs from DNA's components, never with raw CSS values.

1. `pnpm exec dna catalog --out dna-catalog` writes `llms.txt`, `catalog.json` and one `components/<Name>.json` per contract. Read a component's file before using it, and never use a prop it doesn't list.
2. Write the spec (`{ "version": 1, "root": { "type": …, "props": …, "slots": … } }`); see `examples/screens`.
3. `pnpm exec dna validate <file> --json` returns every issue with a `code`, a JSON `path`, and often `expected` values or a `suggestion`. Fix them all and validate again until it is clean.
4. Look at what you built: `pnpm exec dna shot <file> [--mode dark] [--show web|native]` writes a PNG of the screen on web and, beside it, on a phone through the native components. Check it the way a designer would: hierarchy, spacing, truncation, both modes. `pnpm exec dna preview <file>` serves the same view live for a person, reloading on every save.
5. To make a theme, write a `<name>.theme.json` of parameters (`pnpm exec dna theme schema` describes each; `examples/themes` has one), then `pnpm exec dna theme check <file> --json` until it passes: the generator proves every text role's contrast in both modes. Look at it with `dna shot <screen> --theme <file>`, and change parameters, never tokens. `dna theme export <file>` writes theme.css, DTCG tokens and native.json.
6. Any MCP client can do all of the above through `@dna/mcp` (tools: list_components, get_component, get_tokens, validate_screen, render_screen, get_theme_schema, check_theme, export_theme). Run it over stdio with `node packages/mcp/src/bin.ts`; for Claude Code, `claude mcp add dna -- node <repo>/packages/mcp/src/bin.ts`.
7. In app code (`apps/**`), `dna/no-raw-values` fails the lint on raw colours, raw lengths and arbitrary Tailwind values: use component props that take tokens.
