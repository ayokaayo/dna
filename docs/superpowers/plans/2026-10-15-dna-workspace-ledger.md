# DNA workspace execution ledger

- Starting commit: eb2896e. Working branch: codex/dna-workspace.
- User explicitly approved scope including a new home/portal, local subscription-backed assistant, hosted API adapter with a later key, and publication. Delegated plan and implementation approval to Claude; no additional questions.
- Claude CLI 2.1.300 accepts `fable`; actual probe succeeded with model `claude-fable-5-1`. No fallback required.
- Plan review running read-only through actual Claude CLI, with Read/Glob/Grep and safe mode. No product implementation before review disposition.
- Ruling: use an opaque-origin iframe (`allow-scripts` only) with a classic bundled renderer, not a same-origin sandbox escape. Fixed trusted script; proposed data is independently validated in the frame.
- Ruling: reject theme overrides and non-simple font-family strings in this workspace. The existing generator's general-purpose override API is unsuitable for model-authored public previews.
- Ruling: use the complete compact contract catalog (~101KB for 65 contracts), rather than a partial schema selection that forces guessing when creating a new composition.
- Ruling: top navigation for Home/Library/Canvas/Checks, leaving width for canvas and assistant. DNA's Sidebar contract advises TopNav for five or fewer top-level sections.
- Hosting: existing Vercel Git integration, production currently prototype/milestone-1; public URL dna.miguelangelo.tech, existing folio /dna redirect. CLI not preinstalled; GitHub authentication is available. No API key supplied or requested in chat.
- Tasks: plan approval pending; workspace/state, transport, UI, connected lifecycle, review/deployment not yet implemented.

- Fable plan review received: direction/scope approved with eight concrete amendments, all accepted; reviewer explicitly permits execution after dispositions. Stored docs/reviews/2026-10-15-claude-workspace-plan.md.
- Structured output transport probe passed with tools disabled, model claude-fable-5-1.
- Executing plan natively with Claude as independent reviewer, per user delegation.

## Implementation progress

- Task 1 committed as 911ea3e: bounded validated state, fixtures, preview/apply/discard/undo and stale revisions; six focused tests passed.
- Task 2 implemented: real subscription-backed CLI, same-origin local middleware, bounded hosted API adapter, strict envelope validation and server-only credentials. Sixteen unit/integration tests passed across state, provider and hosted boundary.
- Real CLI failure diagnosed: Zod's default 2020-12 schema URI was rejected by this installed CLI. Provider schema now uses the supported structural subset; host ReplySchema retains all size limits. Anthropic structured output docs also require removing unsupported string bounds from the provider schema.
- Actual Fable Q&A succeeded (claude-fable-5-1, two turns, ~6s). Through the live local HTTP route, editorial theme proposal passed in ~18s and a two-card project screen proposal passed in ~18s. Both were independently validated; redacted artifacts are /tmp/dna-live-proposals.json and /tmp/dna-live-proposals.log.
- Tasks 3/4 implemented: Home/Library/Canvas/Checks, persistent assistant, isolated opaque iframe, selected-component context, presets/manual theme editing, import/export, apply/undo, validated browser persistence, cancellation and client revision guard. Reused the gallery's exampleNode helper by extracting it without behavior changes; the workspace inspector uses the same catalog/schema source while preserving the full legacy reference separately.
- Browser check passed: all 65 component routes, theme isolation from shell, apply/undo/import/export/reload, stale reply, successful chat proposal with no silent apply, cancellation, opaque-frame parent isolation, forged self-message rejection, responsive widths and full-height assistant dock. Axe checks page: zero WCAG A/AA violations. Desktop/phone screenshots inspected; mobile-sheet screenshot timing corrected to wait for its entrance animation before capture.
- Full repository verification and publication packaging in progress. Implementation review and deployment still pending.
