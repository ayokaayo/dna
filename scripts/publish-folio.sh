#!/usr/bin/env bash
# Builds the DNA library and copies it into a checkout of the folio site, where
# it is served at miguelangelo.tech/dna. Commit and push folio to deploy.
#   scripts/publish-folio.sh ../folio
set -euo pipefail
folio="${1:?usage: scripts/publish-folio.sh <path to folio checkout>}"
root="$(cd "$(dirname "$0")/.." && pwd)"
(cd "$root/packages/web" && pnpm build >/dev/null && pnpm exec tsx gallery/build.ts)
mkdir -p "$folio/public/dna"
cp "$root/packages/web/gallery/dist/site/index.html" "$folio/public/dna/index.html"
echo "copied to $folio/public/dna/index.html ($(git -C "$root" rev-parse --short HEAD))"
