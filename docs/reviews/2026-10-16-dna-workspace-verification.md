# DNA workspace verification

The portfolio workspace is implemented and reviewed. Production remains unchanged because Vercel blocked the preview deployment before build. The existing preview gate must pass before publication.

## Open it

- Local subscription-backed workspace: http://127.0.0.1:4310
- Local production-build smoke: http://127.0.0.1:4311 (hosted chat deliberately disabled)
- PR: https://github.com/ayokaayo/dna/pull/33
- Setup and API activation: [studio README](../../apps/studio/README.md)

## Verified

- Final `pnpm run ci`: build, TypeScript, lint, 1,069 tests and all six screen-spec validations passed. Of these,17 studio tests exercise workspace bounds/lifecycle, providers, hosted authentication/disabled state and subprocess settlement without a close event.
- Browser regression on the corrected tree: Home/Library/Canvas/Checks, all65component routes, malformed hash recovery, selected-component cleanup, theme isolation, preview/apply/discard/undo, import/export/reload, stale replies, cancellation, opaque iframe protection, desktop/phone dimensions and full assistant dock/sheet. Automated axe check on Checks returned no WCAG A/AA violations.
- Additional browser cases: unavailable assistant, blocked browser storage, invalid model response and late response after New conversation all preserved a usable workspace.
- Actual Claude Fable: contract Q&A, editorial theme proposal and project screen proposal. Both proposals passed the same host validators as imports. Final TextField Q&A returned HTTP200; a simultaneous second request returned429, protecting local subscription concurrency.
- Built files served locally: portal and iframe assets loaded; legacy library returned200; hosted capabilities returned honest disabled JSON; POST returned503 without a provider call.
- Two actual Fable reviews: implementation approved with four small corrections, then corrections explicitly approved with no remaining code blocker. [Review and dispositions](2026-10-15-claude-workspace-implementation.md).

## Limits and next step

The production preview is blocked: [Vercel deployment](https://vercel.com/kaayo/dna/2H8de2DMbin5iUyH5AVagoAZL98c). GitHub only exposes “Deployment was blocked.” The local commit account differs from the authenticated repository owner, so account linkage is a likely cause, not a confirmed diagnosis. This session has no Vercel login/token or connected browser to inspect the underlying account restriction. No authorship or access controls were changed to bypass it.

After access is resolved, verify the preview's `/api/assistant` disabled JSON response, `/library-legacy/`, `/canvas.html` and `/generated/canvas.js`, then merge to `prototype/milestone-1` and check the canonical site. Publication was already authorized by Miguel; no new scope approval is needed.

Hosted model calls still require the owner's API key, model and separate access code. The live API contract must be smoke-tested when those exist. Phone screenshots are responsive web previews; no physical-device or human usability certification is claimed.

Local evidence is in `/tmp/dna-studio-evidence/` and `/tmp/dna-studio-built-evidence/`; final CI log `/tmp/dna-final-ci.log`, local model/concurrency log `/tmp/dna-final-local-smoke.log`. System Chrome later stopped launching, so the final browser sweep used the already-installed Playwright headless shell successfully.
