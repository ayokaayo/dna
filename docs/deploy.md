# Deploying the library

The library (packages/web/gallery) deploys to **dna.miguelangelo.tech** from the Vercel project `dna` (team Kaayo).

- `vercel.json` at the repo root sets the build: `pnpm --filter @dna/web gallery:site`, output `packages/web/gallery/dist/site`.
- Production branch: `prototype/milestone-1` until it merges into `main` (set in Vercel → Settings → Environments → Production). Every other branch gets a preview URL.
- The page is marked `noindex` while DNA is a prototype (see gallery/build.ts).
- miguelangelo.tech/dna redirects here (folio `next.config.js`).
- The claude.ai artifact copy is still published from `gallery/dist/index.html` for in-chat review.
