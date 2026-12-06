# Deploying DNA

The DNA workspace deploys to **https://dna.miguelangelo.tech** from the Vercel project `dna` (team Kaayo). The portfolio's `miguelangelo.tech/dna` redirect already points here.

- `vercel.json` builds the reference library, then the studio and its hosted function, and copies the library under `/library-legacy/`.
- Static output: `apps/studio/dist`. Server function entry: `api/assistant.js`, importing the prebundled `apps/studio/generated/hosted.mjs`.
- Production branch remains **`prototype/milestone-1`** until the project intentionally switches to `main`. Other branch pushes create preview deployments.
- Root page and response headers preserve `noindex` while DNA is a prototype.
- The earlier standalone artifact remains available from `packages/web/gallery/dist/index.html` after `gallery:site`.

## Release checks

Run the repository build, typecheck, lint, tests and validation. Run the studio browser check against a running local server. Deploy a preview first and confirm the portal, iframe assets, `/library-legacy/` and `/api/assistant` capabilities route. Prove the function is traced from its generated bundle before merging to the production branch.

Miguel explicitly authorized this workspace release through publication on 2026-10-15, with Claude delegated to review the plan and implementation. This is authorization for this release, not a standing release policy.

### Release and preview identity (2026-10-16)

PR33 was merged by `ayokaayo` as `6671acd`, and Vercel production deployment `2E8wAJGw7QwUbhMxRTBjFjhghD8V` is Ready. The live site serves the studio, extended search and Elements tabs. The existing portfolio `/dna` redirect reaches it.

The earlier preview block was a local Git identity mismatch: this checkout inherited a global commit email associated with `AkoKaayo`, while Vercel's existing GitHub connection is `ayokaayo`. Browser inspection confirmed that connection and the successful merge author. Repository-local `user.name` and `user.email` now match the authenticated owner's successful merge identity. Global Git settings and old commits are unchanged; no Vercel membership, security settings, repository visibility or paid plan changes were needed. When using another checkout, ensure new commits use the authenticated owner's verified Git identity.

## Assistant configuration

Local chat uses the authenticated Claude Code subscription on the developer's machine. The public site never receives or invokes that subscription.

Hosted chat is disabled until all three server-side environment variables are set: `ANTHROPIC_API_KEY`, `DNA_API_MODEL` and `DNA_ASSISTANT_ACCESS_TOKEN`. Set them in Vercel, then redeploy; do not commit keys or use `VITE_` variables. The last variable is a separate access code entered by authorized visitors under Connection. It protects paid calls; it is not the provider API key.

Without these variables the public library, canvas, presets, checks, import/export and local apply/undo remain available, and the assistant clearly reports that it is not connected. See [studio setup and security boundary](../apps/studio/README.md).
