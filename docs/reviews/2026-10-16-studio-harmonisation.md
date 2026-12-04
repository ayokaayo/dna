# Studio harmonisation review

Plan companion: actual Claude Fable (`claude-fable-5-1`), read-only CLI, 2026-10-16. Raw output: `/tmp/dna-harmonisation-plan-review.json`.

Fable approved the direction with corrections required, no second planning round requested. Dispositions:

- Sidebar capacity: addressed with a documented contract extension to 32 child links. The user subsequently explicitly required collapsible taxonomy groups. Using the shared Sidebar preserves its accessible expansion, drawer and keyboard behavior; a second hand-built navigation would duplicate them. All categories start closed except the selected component's group. Catalog/Elements/Mutations/Reactions remain visible.
- Uncontrolled manual fields: maintain a last-emitted theme signature; remount only for external changes. Valid typing keeps focus. Invalid/incomplete numeric and hex inputs do not stage. Apply is disabled while a manual input is incomplete; Reset fields recovers the last valid preview without destroying another proposal.
- Panel contract: expanded AssistantPanel's slot to accept Tabs explicitly, because the user requires enforceable component contracts. Untyped React children are not permission to bypass them. Added opt-in Tabs.keepMounted, implemented on web and native, to preserve conversation drafts and manual fields while inactive panels stay hidden/inert.
- Manual preview uses draft(), which does not navigate. Explicit example selection and assistant proposals continue using stage(). Pending changes remain session-local; reload restores applied state only.
- Fit preview measures the exact opaque frame, checks origin/source/sequence, bounds height and scales inside the viewport. Actual size remains available. Browser fullscreen events drive restore; no sandbox permissions added.
- Phone editing uses AppShell's existing modal tools sheet. Resizing from desktop to phone closes an automatically opened tools dock. Desktop previews can be switched to phone width.
- No duplicate header navigation. The existing reference content for Elements and Reactions is reused; Mutations compares the three current themes on the same workspace with access to the full parameter contract.

Implementation review: completed; findings and fixes below.

Implementation review completed (actual Fable): two medium findings and four low findings, no security or data-integrity issue. All six addressed:

1. Sidebar now opens the selected group on current changes on web and native; the app no longer remounts navigation by route. Keyboard focus and expanded groups survive navigation.
2. Preview retains its measured height and its rendered content during updates. The loading label is first-load-only; a separate data-rendering status supports deterministic checks. Intrinsic content measurement allows a shorter screen to shrink after a taller one without falling back to a temporary default height.
3. Canvas automatically opens the tools only on its first visit.
4. Responsive sidebar collapse happens only on entering/leaving the compact layout, respecting manual expansion within that layout and restoring the sidebar when leaving Canvas.
5. Manual drafts equal to the complete applied workspace discard a pending change instead of adding duplicate history. Comparing the whole workspace preserves a distinct screen proposal.
6. Mutation preview workspaces are memoized, so unrelated connection/chat state does not rerender all frames.

Additional verification covers keyboard focus, no loading flash while typing, no-op edits, closed tools on return, manual workspace axe checks, fullscreen, and built-file layouts. Final focused companion review: **APPROVE** from actual `claude-fable-5-1` (`/tmp/dna-harmonisation-fix-review.json`). All six fixes confirmed; no actionable issue remained. The reviewer saw CI while it was still running; it subsequently completed through all tests and six screen validations successfully.

Final evidence:
- `/tmp/dna-reviewfix-ci.log`: repository build, typecheck, lint, all tests, 6/6 screen specs passed.
- `/tmp/dna-layout-reviewfix.log`: focus, no flashing, no-op changes, closed-tool preference, responsive layout, fullscreen and manual-workspace axe checks passed.
- `/tmp/dna-browser-final-built.log`: packaged-site workspace regression passed, including all 65 component routes and existing assistant race/isolation flows.
- `/tmp/dna-layout-final-built.log`: packaged-site layout and manual editing checks passed.
- Screenshots: `/tmp/dna-studio-layout-built/` and `/tmp/dna-studio-built-evidence/`.
- Local connection endpoint confirms the Claude subscription is available. No additional paid generation was needed for these layout changes.

The only remaining release limitation is the pre-existing Vercel preview access block. Hosted API activation still needs the owner's server-side key and access-code setup.
