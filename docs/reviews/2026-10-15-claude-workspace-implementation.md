# Claude Fable implementation review

Actual model: claude-fable-5-1. Read-only review of the workspace implementation and evidence on 2026-10-15. Verdict: APPROVE, conditional on preview deployment verification.

**Verdict: APPROVE**, conditional on the preview deployment gate you already planned. I found no security blocker and no defect in the validated state machine. The must-fix items from the plan review are all implemented as specified. Below are the gate, four small observed defects worth fixing in the same release, and the unverified concerns.

## Gate before production

The preview deploy has to prove four things, because they cannot be proven from source:

- **Function tracing.** `api/assistant.js:2` re-exports `apps/studio/generated/hosted.mjs`, which is gitignored (`.gitignore:6`) and only produced by the studio build inside the Vercel build command. If Vercel traces the function before that build runs, the function 500s. The client degrades honestly to "offline" in that case (`useWorkspace.ts:43`), so the visual site still works, but the disabled-state GET must return the JSON from `hosted.ts:14`.
- **Tokens output is tracked.** I confirmed `packages/tokens/generated/index.ts` is in the git index despite the ignore rule, so the fresh checkout builds. Check `/library-legacy/`, `/canvas.html` and `/generated/canvas.js` on the preview.
- **Max duration.** `vercel.json:9` sets 120 seconds. Confirm the Kaayo team plan allows it.
- **Phone assistant sheet.** The current `assistant-phone.png` is captured mid-entrance (sheet translucent and offset). That is a script timing bug, not a product bug: the drawer animation runs on the Modal ancestor (`AppShell.tsx:118`), outside the dialog subtree the script awaits at `check-browser.mts:107`. The panel is opaque once settled (`AssistantPanel.tsx:25` has a surface background). Wait on `document.getAnimations()` or the Modal element, then re-inspect the rerun's screenshot.

## Observed defects, small, fix in this release

1. **Whole-app crash on a malformed hash.** `App.tsx:13-14`: a URL like `/#//` yields a route of `/`, so `section` is the empty string, and `section[0]!.toUpperCase()` throws inside an effect with no error boundary. Blank page. Use `|| "home"` instead of `??`.
2. **Local assistant can wedge permanently.** `providers.ts:40` settles only on the child's `close` event. If the CLI leaves a helper process holding stdout after SIGKILL, the promise never settles and the `busy` latch in `local.ts:24` returns 429 forever until the dev server restarts. Settle the promise from the SIGKILL timer at `providers.ts:26` as well. Local only, so not a publication blocker.
3. **Selected component sticks after leaving the library.** `Pages.tsx:48` sets the component but nothing clears it, so the composer reads "Ask about TextField or this canvas…" on Canvas and Home (visible in `canvas-punch-preview.png`), and every request sends that component as grounding context. Clear it when the route leaves `library`, or show it as a dismissible chip.
4. **Google Fonts request can fail wholesale.** `canvas-entry.tsx:34-37` requests every non-generic first family from Google. Allowlisted names like Georgia, Helvetica or Segoe UI are not Google fonts, and one unknown family makes the whole css2 response a 400, so Inter stops loading too. Restrict the request to the eleven Google-hosted names at the start of `FONT_NAMES`.

## Unverified concerns, record for key activation

- `hosted.ts:19` allows only the production origin and `VERCEL_URL`. Preview testing of hosted chat through a branch alias URL will get 403. Add `VERCEL_BRANCH_URL` when you test with a key.
- `providers.ts:62` caps output at 12000 tokens. A full screen replacement returns as an escaped JSON string, and rich screens may exceed that and surface as "too long". The CLI path has no such cap and passed. Raise it when the model is chosen.
- The `output_config.format` request shape and the schema subset match the linked docs but cannot be exercised without a key. Your mocked tests cover the handler, not the provider contract. Already disclosed in the README.
- Overlong chat messages (over 4000 characters) reach the server, and the raw Zod error JSON comes back as the user-facing text (`local.ts:33`, `hosted.ts:33`). Cosmetic. Trim client-side or map ZodError to a sentence.

## What I confirmed

- **Bridge isolation** (`local.ts:7-11`, `vite.config.ts:16`): exact Host with port, Origin equals scheme plus Host, Sec-Fetch-Site, JSON content type, custom header, CORS off, loopback bind. Tests cover wrong port, foreign host and missing header.
- **CLI isolation** (`providers.ts:17-20`): allowlisted environment with no nested-session variables, empty temp cwd, no shell, empty tools, strict empty MCP, project-only settings, slash commands off, safe mode, no session persistence, two turns, 180 s deadline, SIGTERM then SIGKILL, 512 KB output cap, single concurrency, abort on client disconnect. Tests run against a fake executable.
- **Revision guard** is client-owned and double-checked (`useWorkspace.ts:83-90` and `workspace.ts:74`). Apply, discard, undo, every staged change, reset and cancel bump the revision. New chat and cancel bump the generation and abort. The browser run exercised the stale reply and cancellation paths.
- **Validation boundary** (`workspace.ts`): 256 KB, 2000 nodes, depth 32, 12000 values, pollution keys, href and src at any depth through the shared `safeHref`, font allowlist, overrides rejected, weights bounded, compiled under the fixed canvas scope. I checked all contracts; href and src are the only URL-bearing keys. Theme description never reaches CSS. The "Passed" badges are truthful because the generator throws when contrast cannot be met (`generate.ts:396`, `generate.ts:437`).
- **Iframe handshake** (`Preview.tsx:14`, `canvas-entry.tsx:17`): parent checks the exact frame window and the opaque origin string; frame checks the parent window and the URL origin, which the spec defines as the URL's origin, so this is correct across browsers. Payload re-validated in the frame, anchor navigation blocked in capture phase, no forms, popups or top navigation.
- **Hosted handler** (`hosted.ts`): disabled unless all three variables exist, 503 on POST when disabled, origin and header checks before reading the body, SHA-256 plus constant-time token compare, no credential in any response, 110 s upstream timeout, bounded body.
- **Theme-only and screen-only proposals** merge with the snapshot the model saw and are validated as a whole, on both server and client (`assistant-protocol.ts:46-50`). Imports stage as previews after full validation. Only applied state persists and it is re-validated on restore with a visible notice.
- **Visuals**: text-only brand (`TopNav.tsx:41`), no decorations on Home, kaayo as the only sample brand, policy forbids invented logos. Desktop and phone screenshots show no overflow. The gallery change is the pure `exampleNode` extraction with a re-export at `library.tsx:16`.

Recap: approve for publication once the preview proves the function trace, the legacy library path and the canvas assets. Fix the one-line hash crash, the subprocess settle, the sticky component context and the font request filter alongside, and re-capture the phone sheet screenshot after correcting the wait. Record the three hosted concerns in the key-activation instructions.

## Disposition

All four observed fixes accepted. Phone screenshot wait was already corrected to document.getAnimations() and the settled sheet re-inspected. Hosted branch alias origin support and key-activation verification will be documented. Provider output remains bounded with a clear smaller-request error; increase only after testing the chosen API model. Hosted schema/live API verification remains pending the owner-supplied key.

## Final disposition review — 2026-10-16

Actual model: claude-fable-5-1.

**APPROVE** for the code corrections. All four fixes and the extra items match the prior dispositions in source.

Verified against the working tree:

- **Hash crash.** `App.tsx:13` now uses the `|| "home"` fallback, and the browser runner navigates to a malformed hash at `check-browser.mts:31`.
- **Subprocess wedge.** `providers.ts:26-32` kills, destroys all three owned pipes, clears timers and rejects from the SIGKILL timer. The late `close` handler at line 46 only re-rejects an already settled promise, which is harmless. The latch at `local.ts:34` releases in a `finally`, so the slot frees once the promise settles. The new lifecycle test mocks a child that never closes and asserts the SIGTERM then SIGKILL order and destroyed streams.
- **Sticky component.** `useWorkspace.ts:40` clears the selection whenever the route leaves a component detail path. The Library effect at `Pages.tsx:48` only sets it while mounted, so the two effects cannot fight. The runner asserts the neutral placeholder at line 46.
- **Overlong prompt.** `useWorkspace.ts:73` returns a plain sentence before any request. The server schema still enforces the same limit at `assistant-protocol.ts:6`.
- **Google Fonts.** `workspace.ts:8-14` splits the twelve Google families from the system allowlist. `canvas-entry.tsx:34-39` filters to Google families, removes the link when none apply, and posts the rendered acknowledgement on both paths.
- **Theme name cap and preset identity.** The length check at `workspace.ts:57` sits inside the `try`, so it surfaces as a validation issue rather than a crash. `Canvas.tsx:15` compares the Zod-normalized preset against a workspace theme that is itself Zod output from `workspace.ts:64`, so key order is stable and edited presets fall through to Custom.
- **Phone screenshot wait.** `check-browser.mts:110` awaits finite animations via `document.getAnimations()`.
- **Hosted origins and README.** `hosted.ts:19` accepts the branch alias host. The README records the token cap, the branch alias, and the untested live API path.

No remaining concrete code blocker.

Engineering is ready pending the existing preview deployment gate. The Vercel block on the preview is an account or integration problem outside the code, and nothing in this review changes the earlier condition that the preview must prove the function trace, the legacy library path and the canvas assets before production. The post-fix browser rerun that hit a Chrome launch timeout should be re-attempted so the full route sweep is recorded against the final tree, but the one-off checks and the test suite already cover each correction.

The post-fix browser sweep subsequently passed using the installed Playwright headless shell (`/tmp/dna-studio-browser-reviewfix2.log`). Publication remains blocked by Vercel; no production merge was made.
