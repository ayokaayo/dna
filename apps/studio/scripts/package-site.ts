import { cp, mkdir } from "node:fs/promises"
const target = new URL("../dist/library-legacy/", import.meta.url)
await mkdir(target, { recursive: true })
await cp(new URL("../../../packages/web/gallery/dist/site/index.html", import.meta.url), new URL("index.html", target))
