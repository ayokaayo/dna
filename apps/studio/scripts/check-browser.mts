/** Run after `pnpm --filter @dna/studio dev`. No paid requests: transport is stubbed. */
import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { mkdir, writeFile } from "node:fs/promises"
import { initialWorkspace, themes } from "../src/fixtures.ts"
import { catalog } from "@dna/contracts"

const require = createRequire(new URL("../../../packages/preview/package.json", import.meta.url))
const webRequire = createRequire(new URL("../../../packages/web/package.json", import.meta.url))
const { chromium } = require("playwright-core")
const browser = await chromium.launch({ executablePath: process.env.DNA_CHROMIUM ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const errors: string[] = []
page.on("pageerror", (e: Error) => errors.push(e.message))
let respond: ((reply: object) => void) | undefined
await page.route("**/api/assistant", async (route: { request: () => { method: () => string }; fulfill: (r: object) => Promise<void> }) => {
  if (route.request().method() === "GET") { await route.fulfill({ json: { available: true, provider: "test", message: "Test connection" } }); return }
  const json = await new Promise<object>(resolve => { respond = resolve })
  await route.fulfill({ json })
})
const base = process.env.DNA_STUDIO_URL ?? "http://127.0.0.1:4310"
const evidence = process.env.DNA_STUDIO_EVIDENCE ?? "/tmp/dna-studio-evidence"
await mkdir(evidence, { recursive: true })
const answer = { action: "answer", message: "DNA uses component contracts.", title: "", screenJson: "", themeJson: "" }
const proposal = { ...answer, action: "propose", title: "Editorial change", themeJson: JSON.stringify({ ...themes.orbit, name: "editorial" }) }
const pending = () => page.getByRole("button", { name: "Apply changes", exact: true })
const waitRender = async () => { await page.waitForFunction(() => [...document.querySelectorAll(".studio-preview-stage")].every(e => e.getAttribute("data-rendering") === "false")); await page.frameLocator("iframe").first().locator("[data-dna]").first().waitFor() }
const select = async (label: string, option: string) => { await page.locator('[data-dna="Select"]').filter({ has: page.getByText(label, { exact: true }) }).getByRole("button").click(); await page.getByRole("option", { name: option, exact: true }).click() }
const screenshot = async (name: string) => { await page.screenshot({ path: `${evidence}/${name}.png`, fullPage: true }) }
try {
  await page.goto(`${base}/#//`); await waitRender()
  await page.getByRole("heading", { name: /A design system you can talk to.*Describe it. Build it. Ship it/ }).waitFor()
  await page.goto(base); await waitRender()
  await page.getByRole("heading", { name: /A design system you can talk to.*Describe it. Build it. Ship it/ }).waitFor()
  assert.equal(await page.locator('[data-dna="AssistantPanel"]').count(), 1, "Home starts with the assistant open")
  await screenshot("home-light")
  await page.getByRole("link", { name: "Component library", exact: true }).click()
  await page.getByRole("searchbox", { name: "Find a component" }).fill("TextField")
  await page.getByRole("main", { name: "DNA workspace" }).getByRole("link", { name: "TextField", exact: true }).click(); await waitRender()
  await page.getByRole("heading", { name: "TextField", exact: true }).waitFor()
  await screenshot("library-text-field")
  await page.getByRole("button", { name: "Try in canvas" }).click(); await waitRender()
  await pending().waitFor()
  assert.equal(await page.getByRole("textbox", { name: "Ask DNA" }).getAttribute("placeholder"), "Ask about DNA or change this canvas…")
  assert.equal(await page.evaluate(() => localStorage.getItem("dna-workspace-v1")), null)
  await page.getByRole("button", { name: "Discard preview" }).click()
  await select("Theme preset", "Punch"); await waitRender()
  const shellBg = await page.locator('[data-dna="TopNav"]').evaluate((e: Element) => getComputedStyle(e).backgroundColor)
  assert.equal(shellBg, "rgb(255, 255, 255)", "Theme must not affect studio chrome")
  await screenshot("canvas-punch-preview")
  await pending().click()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("dna-workspace-v1")!).theme.name), "punch")
  await page.getByRole("button", { name: "Undo", exact: true }).click()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("dna-workspace-v1")!).theme.name), "zero")
  await page.getByRole("button", { name: "Preview dark mode" }).click(); await waitRender()
  await page.getByRole("button", { name: "Use phone width" }).click()
  assert((await page.locator("iframe").boundingBox())!.width <= 400)
  await screenshot("canvas-phone-dark")
  const frame = page.frames().find((f: { url: () => string }) => f.url().includes("canvas.html"))!
  assert(await frame.evaluate(() => { try { void parent.document.body; return false } catch { return true } }), "Preview must not access parent DOM")
  const originalText = await frame.locator("body").innerText()
  await frame.evaluate((workspace: object) => window.postMessage({ type: "dna:render", workspace, mode: "dark", sequence: 999 }, "*"), { ...initialWorkspace, screen: { version: 1, root: { type: "Text", slots: { default: "FORGED" } } } })
  assert.equal(await frame.locator("body").innerText(), originalText)
  await page.getByRole("button", { name: "Use full width" }).click()
  await page.locator('input[type="file"]').setInputFiles({ name: "workspace.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ ...initialWorkspace, theme: themes.orbit })) }); await pending().waitFor()
  await pending().click(); await page.reload(); await waitRender()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("dna-workspace-v1")!).theme.name), "orbit")
  await page.getByRole("tab", { name: "Parameters", exact: true }).click()
  await page.getByText("Workspace files", { exact: true }).click()
  await page.getByRole("button", { name: "Export applied" }).click()
  const download = page.waitForEvent("download")
  await page.getByRole("menuitem", { name: "Workspace JSON", exact: true }).click()
  assert.equal((await download).suggestedFilename(), "dna-workspace.json")
  await page.locator('input[type="file"]').setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from('{"version":1,"screen":{}}') })
  await page.getByText("Expected version 1, screen and theme.", { exact: true }).waitFor()
  await page.getByRole("main", { name: "DNA workspace" }).getByRole("button", { name: "Dismiss", exact: true }).click()
  await page.getByRole("tab", { name: "Assistant", exact: true }).click()
  // Slow response after a manual edit must never replace the current preview.
  await page.getByRole("textbox", { name: "Ask DNA" }).fill("Make the theme editorial")
  await page.getByRole("button", { name: "Send", exact: true }).click()
  await page.getByRole("button", { name: "Stop", exact: true }).waitFor()
  await select("Theme preset", "Punch"); respond!(proposal)
  await page.getByText(/workspace changed while the assistant was working/).waitFor()
  await page.getByRole("button", { name: "Discard preview" }).click()
  // Successful chat proposal is previewed, never applied silently.
  await page.getByRole("textbox", { name: "Ask DNA" }).fill("Try editorial again")
  await page.getByRole("button", { name: "Send", exact: true }).click()
  await page.getByRole("button", { name: "Stop", exact: true }).waitFor(); respond!(proposal)
  await pending().waitFor(); await waitRender()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("dna-workspace-v1")!).theme.name), "orbit")
  await screenshot("chat-proposal")
  await page.getByRole("textbox", { name: "Ask DNA" }).fill("apply")
  await page.getByRole("button", { name: "Send", exact: true }).click(); await pending().waitFor({ state: "hidden" })
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("dna-workspace-v1")!).theme.name), "editorial")
  // Cancellation ignores late transport completion.
  await page.getByRole("textbox", { name: "Ask DNA" }).fill("Wait for this answer")
  await page.getByRole("button", { name: "Send", exact: true }).click(); await page.getByRole("button", { name: "Stop", exact: true }).click(); respond!(answer)
  await page.getByText("Request stopped. Your workspace is unchanged.", { exact: true }).waitFor()
  // Every component route must render even when its schema exceeds CodeBlock's limit.
  for (const name of Object.keys(catalog)) { await page.goto(`${base}/#/library/${name}`); await page.getByRole("heading", { name, exact: true }).waitFor() }
  await page.goto(`${base}/#/checks`); await page.getByRole("heading", { name: "Checks, with evidence." }).waitFor()
  await page.evaluate(async () => { await Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))) })
  await page.addScriptTag({ path: webRequire.resolve("axe-core/axe.min.js") })
  const axe = await page.evaluate(async () => { const a = (window as unknown as { axe: { run: (options: object) => Promise<{ violations: { id: string; impact: string }[] }> } }).axe; return a.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } }) })
  assert.deepEqual(axe.violations, [], "Axe violations on checks page")
  await page.getByRole("button", { name: "Use dark interface" }).click(); await screenshot("checks-dark")
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(`${base}/#/home`); await waitRender()
  assert.equal(await page.locator('[data-dna="AssistantPanel"]').count(), 0)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Phone page must not overflow")
  await screenshot("home-phone")
  await page.getByRole("button", { name: "Assistant", exact: true }).click(); await page.getByRole("textbox", { name: "Ask DNA" }).waitFor()
  await page.evaluate(async () => { await Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))) })
  await screenshot("assistant-phone")
  await page.getByRole("button", { name: "Close DNA assistant" }).click()
  assert.deepEqual(errors, [], "Browser runtime errors")
  await writeFile(`${evidence}/result.json`, JSON.stringify({ passed: true, componentRoutes: Object.keys(catalog).length, axe: axe.violations, errors }, null, 2))
  console.log(`Studio browser checks passed. Evidence: ${evidence}`)
} finally { await browser.close() }
