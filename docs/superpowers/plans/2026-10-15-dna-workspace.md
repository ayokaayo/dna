# DNA Workspace Implementation Plan

> **For agentic workers:** use superpowers:executing-plans to implement task by task. Miguel explicitly delegated plan approval and implementation review to Claude Fable and authorized publication.

**Goal:** One portfolio portal where people explore DNA, preview screens/themes, and use a real assistant to propose validated reversible changes.
**Architecture:** New Vite app with browser-safe workspace state and an isolated preview entry. Local Vite middleware uses a bounded tool-free Claude subprocess; production function uses a server-side Anthropic adapter. Shared validators govern both paths.
**Tech Stack:** Existing React 19, Vite 8, TypeScript 6, Zod 4, DNA web/contracts/token compiler, Vitest and repository Playwright.
**Spec:** ../specs/2026-10-15-dna-workspace.md

## Global constraints

- Contract/token-only UI; no ornamental logo marks. Generated CSS only in preview.
- Local subscription; hosted credentials server-only and pending owner supply.
- Visitor edits isolated; no arbitrary file writes, commands or source editing.
- Preview before explicit Apply; stale responses invalidated; Undo retained.
- Audit is contract/text-role contrast evidence, not accessibility certification.

## Review focus

- Invalid/cyclic/deep/oversized JSON and unsafe URLs rejected before rendering or compilation.
- Theme-only/screen-only proposals preserve the other half of the current workspace.
- A slow response after user edits, reset or cancellation cannot overwrite current state.
- iframe messages from other windows/origins ignored; inner links cannot navigate the studio.
- Missing credentials, denied local origin, process failure, storage quota and blocked storage all leave a usable UI.

## Task 1 — validated workspace and fixtures

Files: apps/studio/{package.json,tsconfig.json,index.html,canvas.html,vite.config.ts}; src/{workspace.ts,fixtures.ts}; test/workspace.test.ts.

Interfaces:
```ts
type Workspace = { version: 1; screen: ScreenSpec; theme: ThemeParamsInput }
type Proposal = { title: string; explanation: string; baseRevision: number; workspace: Workspace }
type Session = { applied: Workspace; pending: Proposal | null; history: Workspace[]; revision: number }
checkWorkspace(input: unknown): { ok: true; value: Workspace } | { ok: false; issues: string[] }
propose(session: Session, candidate: Proposal): Session
apply(session: Session): Session
undo(session: Session): Session
```
- [x] Tests first: invalid props/theme/URLs/depth/size; valid examples; stale proposal; apply/discard/undo; revalidation after import/restore.
- [x] Implement bounds, shared validation and pure immutable state transitions. Use fixed scope for compileLive; store only JSON source.
- [x] Add curated dashboard/onboarding/file examples and Zero/Punch/Orbit parameter fixtures from existing source.
- [x] Run tests/typecheck and commit.

## Task 2 — real assistant transport

Files: src/assistant-protocol.ts; server/{context.ts,providers.ts,local.ts}; api/assistant.ts; test/assistant.test.ts.

Interfaces:
```ts
type AssistantRequest = { message: string; history: { role: 'user'|'assistant'; content: string }[]; workspace: Workspace; revision: number; component?: string }
type AssistantReply = { message: string; action: 'answer'|'propose'|'audit'; title: string; screenJson: string; themeJson: string }
```
JSON-string payloads avoid unsupported recursive provider schema. Empty string means preserve existing screen/theme. Host parses, validates and stamps proposal with the request revision; model does not choose revision.

- [x] Test malformed envelope, invalid proposal, oversized prompt/output, rate/concurrency rejection, abort/timeout, provider failures, unauthorized origin and missing credentials.
- [x] Build grounding from catalog/props schemas, selection and current screen types; bound history. Explicitly describe no-ornament rule and exact schema/slots.
- [x] CLI: spawn argv without shell; tools empty, strict MCP, safe mode, temporary working directory; stdin prompt; terminate on abort/timeout and cap output. Try configured Fable; fallback only on unavailable model, not arbitrary failure.
- [x] API: fetch Messages endpoint with output schema, credentials server-only; token-gated paid use; sanitized errors. Validate output independently from provider guarantees.
- [x] Local middleware: loopback bind + Host/Origin guard, request body limit, one in-flight process, capabilities GET route. Public function never invokes CLI.
- [x] Real local smoke: ask component question and theme proposal; save redacted evidence and model identifier.
- [x] Commit.

## Task 3 — portal, library and live canvas

Files: src/{App.tsx,Home.tsx,Library.tsx,Canvas.tsx,Preview.tsx,main.tsx,canvas-entry.tsx,studio.css}; test/ui browser script.

- [x] Home: typographic hero, real UI preview, three clear entry actions and an honest local/private-workspace explanation.
- [x] AppShell/Sidebar/TopNav/AssistantPanel compose persistent navigation and chat. Desktop panel fills its dock; mobile sheet works. Home/library/canvas/audit hash routes with legacy component-hash mapping.
- [x] Search catalog; show purpose, exact contracts, examples and a Load example action. Selected component becomes assistant context.
- [x] Canvas: screen/theme selectors, mode and responsive width controls, preview/applied status, Apply/Discard/Undo, audit/export/import. Isolated iframe receives only validated data via checked postMessage; readiness handshake resends current state. Preview errors render a recovery message.
- [x] JSON import/export are files, not hidden remote writes. Persist applied state only; validate restored data and visibly report unavailable storage.
- [x] Browser tests for entry routes, theme changes isolated from chrome, dark/light, phone/wide dimensions, iframe message rejection and no page overflow; inspect screenshots.
- [x] Commit.

## Task 4 — connected chat and proposal lifecycle

Files: src/{Assistant.tsx,useWorkspace.ts,Audit.tsx}; tests and browser checker.

- [x] Chat includes useful starter questions/tasks, real connection status, pending/cancel/retry and bounded history. No canned model answers.
- [x] Provider answers render as escaped DNA messages. Proposal adds clear review actions and updates visible canvas automatically; Apply/Discard/Undo operate same workspace state.
- [x] Built-in presets use identical propose/validate/apply pathway, so public preview remains useful without API key.
- [x] Test reply after reset/edit/undo, busy/cancel, invalid response and missing API; tests verify no silent apply. End-to-end live local question/theme/screen generation plus scripted deterministic transport boundary tests.
- [x] Commit.

## Task 5 — review, publish and handoff

Files: vercel.json; api/assistant.ts; docs/deploy.md; docs/reviews/*; apps/studio/README.md.

- [x] Build studio and keep old gallery under library-legacy using a packaging script. Configure root output and function; no secret build variables.
- [x] Run full repository tests/typecheck/lint, build, browser checks. Inspect home, library, canvas and chat both modes and phone.
- [x] Claude Fable fresh implementation review with exact diff/spec and evidence; resolve important findings and have Claude review dispositions.
- [ ] Deploy preview, smoke-check assets/functions and normal public flows, then publish authorized production and check canonical URL.
- [ ] Record final limitations: API key not supplied, real physical device/human checks pending. Leave local server running and exact launch/key setup instructions; update handoff and ledger.

## Fable review amendments (binding)

- Exact own-port Host/Origin checks, same-origin Sec-Fetch-Site when present, JSON Content-Type and X-DNA-Studio header; Vite cors:false.
- CLI project-only settings in empty temp cwd; explicit empty MCP config, disabled slash commands, max two turns, safe mode (verified installed flag), stripped nested-session env; native fallback to configured default Opus.
- Bounds: 256KB JSON, 2000 nodes/objects, depth32, history/conversation20. Font allowlist includes gallery fonts, Geist and standard system families; nonempty overrides rejected.
- Revision increments on propose/import/preset/apply/discard/undo/reset/cancel; request generation prevents late responses after New chat. Client snapshot determines revision, not model output.
- Prebundle hosted handler with esbuild; small checked-in API entry imports the generated bundle; preview deployment proves function tracing before production. Constant-time access token comparison.
- Preserve noindex; deploy production by PR merge into prototype/milestone-1, preserving existing integration.
- Automated CLI tests use a fake executable. Real CLI smoke is a bounded evidence run, never part of test suites. Audit values come only from local validators.

## Release status

Engineering and both Fable reviews complete. Publication is blocked by the Vercel preview access/integration check; production has not changed. Resolve that block and smoke-test the generated function and assets before merging. The user has already authorized this release; no new scope approval is needed.
