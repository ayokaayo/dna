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
