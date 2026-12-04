# Claude Fable workspace plan review

Actual CLI review using claude-fable-5-1, read-only Read/Glob/Grep. No tests executed by reviewer.

**Verdict: REQUEST CHANGES.** The direction is right and the plan is feasible with the existing packages. Scope is approved as written: portal, library, iframe canvas, real local assistant, hosted adapter disabled until a key exists. Eight items below are under-specified in ways that would ship an unsafe bridge, a CSS injection path, or a state race. Fold them into the plan, record dispositions in a review doc, and proceed. No further approval round is needed. I ran no commands and read only files.

## Must-fix

**1. The local bridge must check the exact origin, not "localhost".** Vite 8.3.1's default CORS policy allows any `*.localhost`, loopback or IPv6-loopback origin on any port, see `node_modules/.pnpm/vite@8.3.1_.../vite/dist/node/chunks/node.js:781`. Any other dev server page on the machine could POST to the bridge and spend the subscription. Set `server.cors` to false in the studio config and, in the middleware, reject before reading the body unless all hold:

```
Host           is 127.0.0.1, localhost or [::1] with the server's own port
Origin         equals the server's own scheme+host+port exactly
Sec-Fetch-Site is "same-origin" when present
Content-Type   is application/json
X-DNA-Studio   custom header present (forces a preflight for cross-origin callers)
```

Add a test that a request with a different-port Origin gets 403. Also document that LAN phone testing, as done for the prototype on 192.168.x, gets the visual workspace but never the assistant, by design.

**2. Spell out CLI isolation with flags that exist, and strip the environment.** "Safe mode" is not a flag. The installed CLI is 2.1.300 at `~/.local/share/claude/versions/2.1.300`. I verified these flags exist in that binary:

```
-p  --output-format json  --json-schema <schema>  --tools ""  --max-turns 2
--strict-mcp-config --mcp-config '{"mcpServers":{}}'  --setting-sources project
--disable-slash-commands  --no-session-persistence  --model claude-fable-5-1
--fallback-model <model>
```

The user's `~/.claude/settings.json` enables seven plugins, sets model to opus and permission default mode to auto. Only `--setting-sources project` with an empty temp cwd keeps those out of the subprocess. Strip `CLAUDECODE` and `CLAUDE_CODE_ENTRYPOINT` from the child env exactly as `evals/src/agents.ts:115` does, or a dev server started inside a Claude Code session spawns a nested CLI. Use the CLI's native fallback-model flag for the "unavailable model only" rule rather than parsing error text. Verify in the Task 2 smoke that an empty tool set still yields `structured_output`; if not, drop the schema flag and parse the result text. Keep the text parser regardless, since the hosted path needs it.

**3. The revision guard must be client-owned and cover every mutation.** The plan says the host stamps the proposal with the request revision. Do not trust the echoed value. Capture the revision and a request generation in the send closure, as `apps/prototype/src/settings.ts:56-61` already does, and compare on arrival. List explicitly which actions bump revision: apply, discard, undo, import, example or theme selector change, reset, and cancel. Define that a new proposal replaces a pending one, that undo clears pending, and that discard never touches history. Test the matrix: reply arriving after each of reset, edit, undo and cancel must be dropped with a visible note.

**4. URL checks belong in checkWorkspace because the renderers pass URLs straight through.** `packages/web/src/components/Link.tsx:15` sets href directly and `Image.tsx:13` sets src directly. Contracts only require non-empty strings for href and src across Link, Image, Avatar, Card, TopNav brand, nav items, ListItem, PageHeader, Citation, Sources, CommandPalette and Table cells. The existing `safeHref` in `packages/contracts/src/markdown.ts:240` already implements the right policy. Apply it to every string under a key named href or src at any depth and reject on failure rather than strip. Also enforce the bounds before recursion:

| Limit | Value |
|---|---|
| JSON text | 256 KB |
| Nodes | 2000 |
| Depth | 32 |
| History / conversation | 20 each |

**5. Theme input can inject CSS into the canvas; restrict fonts and reject overrides.** `ThemeParams` accepts any string for font stacks, and `cssValue` in `packages/tokens/build/css.ts:40` emits a family without quotes when it has no space. A family like `Inter;}body{display:none}` breaks out of the declaration. In checkWorkspace, allow font families only from a fixed list, the gallery's list plus Geist and Geist Mono so the Orbit fixture renders, plus generic families. Reject non-empty `overrides` from assistant and import paths. Compile with the fixed scope name as planned, not with `checkTheme`, which scopes by the theme's own name.

**6. Prove the hosted function bundles, in Task 2 rather than Task 5.** `api/assistant.ts` would import workspace packages that export raw TypeScript with `.ts` extension imports and JSON import attributes, and the root package does not depend on them. Vercel's function bundler will not resolve that. Have the packaging script pre-bundle the function with esbuild into a self-contained JavaScript file in `api/`, set an explicit `maxDuration` in vercel.json, and run a preview deploy once Task 2 lands. Compare the access token with a constant-time comparison, keep it in sessionStorage only, and never put it in a URL.

**7. State the deployment path.** `docs/deploy.md` says production deploys from `prototype/milestone-1`, and the current branch is a codex feature branch. The plan must say the work merges into that branch for production rather than silently changing Vercel's production branch. Keep the existing noindex meta until Miguel decides otherwise and record that as an open decision.

**8. Tests must not spend the subscription.** The handoff records a quota outage mid-batch. The provider suite should run against a fake `claude` executable on PATH that replays canned envelopes, including malformed, oversized and slow ones. Run the real CLI exactly once for the smoke evidence and store the redacted transcript and model identifier.

## Simplifications

- **Reuse the gallery instead of rebuilding the library.** `packages/web/gallery/library.tsx` already has the search sidebar, the contract inspector built from the props JSON schema, example rendering with `exampleNode`, organism pages and hash routing. Import the inspector and example helpers rather than reimplementing. Legacy mapping is then a table: `#c-Name-sub` to the library route, `#o-id` to the canvas with that example, `#mutations` and `#themes` to the canvas, `#elements` and `#foundations` to the legacy site.
- **Audit is local only.** The model's audit action just triggers `validateScreen` plus `checkTheme` on the client. Never show model text as audit output.
- **No automatic repair loop.** On an invalid proposal, show the coded issues and offer a starter message that includes them. One round-trip, no retry architecture.
- **Canvas iframe details.** Set both `data-theme` and the fixed `data-dna-theme` on the iframe's root element so the OS preference never leaks in. The theme CSS in `css.ts:94-96` applies dark via media query only when no data-theme attribute exists. Sandbox with scripts and same-origin only, no popups, no top navigation, and a capture-phase click handler that prevents anchor navigation so relative hrefs in specs stay inert.
- **Grounding.** Send the component index from `llmsTxt`, full contracts only for the selected component, every type in the current screen, and a fixed composition set. Cap the prompt and tell the model unknown names are rejected with issue codes.
- **Markdown replies are already safe.** `Markdown.tsx` never emits HTML and drops unsafe schemes. Leave links as they are.
- **Keep `apps/prototype` untouched.** Borrow the generation-guard pattern from its settings store; share no code with it.

Recap: the plan is approved in direction and scope, with changes required before implementation is considered reviewed. The eight must-fix items are the bridge origin policy, exact CLI isolation flags and environment stripping, a client-owned revision guard, URL validation in the shared validator, font and override hardening against CSS injection, early proof of the hosted function bundle, an explicit deployment branch path, and quota-free provider tests. Next step for the implementer: fold these into the plan, write dispositions to a review doc under docs/reviews, then execute the tasks and request the implementation review with the diff and smoke evidence.

## Dispositions

All eight must-fix requirements accepted. Exact origin/own-port guard and cors:false; isolated temporary cwd, project-only settings, disabled slash commands, empty tools/MCP, stripped nested-session environment; client-owned revision/generation guard on every mutation; bounded URL validation at all depths; font allowlist/no overrides/fixed CSS scope; prebundled hosted function proved in preview; merge into existing production branch rather than reconfigure it; fake CLI for automated cases. Public noindex retained.

Clarifications backed by direct evidence: --safe-mode *does* appear in installed CLI help and both successful probes used it; retain it in addition to explicit isolation flags. Tool-free --json-schema yielded structured_output with Fable; keep text-envelope parser too. Opaque-origin iframe with classic script bundle is stricter than same-origin sandbox; verify handshake and rendering in browser. Complete compact catalog is 101KB, within the bounded prompt budget, so it avoids guessed props when building a new composition. API activation remains key/model/access-token configuration pending owner input.

Reviewer explicitly authorizes proceeding after dispositions, without another plan review round.
