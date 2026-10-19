/**
 * DNA as an MCP server. Any agent that speaks MCP gets the same loop as the dna
 * command: read the catalog, write a screen spec, validate it, look at it on web
 * and phone, and mint a theme to draw it in. Every tool is backed by the same
 * code as the CLI, so they can't disagree.
 */
import { agentCatalog, closest, llmsTxt, validateScreen } from "@dna/contracts"
import { screenshot } from "@dna/preview"
import { checkTheme, themeFiles, themeJsonSchema } from "@dna/tokens/studio"
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js"
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, isAbsolute, join } from "node:path"
import { z } from "zod"

const INSTRUCTIONS = `DNA is a design system agents build with. Screens are JSON specs made only of DNA components; props take token names, never raw CSS. Themes are about twenty parameters; the generator derives every token and proves text contrast in light and dark.

Build a screen: list_components, then get_component for each one you use (never use a prop it doesn't list). Write the spec, run validate_screen and fix every issue by its path until it is valid. Then render_screen and look at the image: hierarchy, spacing, truncation, and mode "dark" too.

Make a theme: get_theme_schema, write the parameters from the brief's mood, run check_theme until it passes, then render_screen with the theme on a real screen in both modes. Change parameters, never tokens. export_theme writes it out for use anywhere.`

const json = (data: unknown): CallToolResult => ({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] })
const fail = (message: string): CallToolResult => ({ content: [{ type: "text", text: message }], isError: true })

/** Clients differ: some pass a JSON object, some a JSON string. Both are accepted. */
const parsed = (value: unknown): unknown => {
  if (typeof value !== "string") return value
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}

const Spec = z.unknown().describe('A screen spec: { "version": 1, "root": { "type": ComponentName, "props"?: {...}, "slots"?: {...} } }')
const Theme = z.unknown().describe("Theme parameters, as described by get_theme_schema")
const Mode = z.enum(["light", "dark"]).default("light")

export function createServer(): McpServer {
  const server = new McpServer({ name: "dna", version: "0.1.0" }, { instructions: INSTRUCTIONS })
  const catalog = agentCatalog()
  const byName = new Map(catalog.components.map((c) => [c.name, c]))
  const readOnly = { readOnlyHint: true, openWorldHint: false } as const

  server.registerResource("llms.txt", "dna://llms.txt", { description: "How to build with DNA, and every component", mimeType: "text/plain" }, (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/plain", text: llmsTxt() }],
  }))

  server.registerTool(
    "list_components",
    {
      title: "List components",
      description: "Every DNA component with its layer and what it is for. Read get_component before using one.",
      inputSchema: { layer: z.string().optional().describe("Only this layer, e.g. primitive, component, pattern") },
      annotations: readOnly,
    },
    ({ layer }) =>
      json(
        catalog.components
          .filter((c) => !layer || c.layer === layer)
          .map((c) => ({ name: c.name, layer: c.layer, status: c.status, purpose: c.purpose })),
      ),
  )

  server.registerTool(
    "get_component",
    {
      title: "Get a component's contract",
      description: "One component's props (JSON Schema), slots, composition and placement rules, accessibility and examples.",
      inputSchema: { name: z.string().describe("Component name, e.g. Button") },
      annotations: readOnly,
    },
    ({ name }) => {
      const c = byName.get(name)
      if (c) return json(c)
      const guess = closest(name, [...byName.keys()])
      return fail(`No component "${name}".${guess ? ` Did you mean "${guess}"?` : ""} list_components shows them all.`)
    },
  )

  server.registerTool(
    "get_tokens",
    {
      title: "Get the token vocabulary",
      description: "The token names props take (space, radius, sizes, text styles, colours, tones, icons) and the issue codes validation returns.",
      annotations: readOnly,
    },
    () => json({ tokens: catalog.tokens, issueCodes: catalog.issueCodes, spec: catalog.spec }),
  )

  server.registerTool(
    "validate_screen",
    {
      title: "Validate a screen spec",
      description: "Checks a spec against every contract. Each issue has a code, a JSON path, and often expected values or a suggestion.",
      inputSchema: { spec: Spec },
      annotations: readOnly,
    },
    ({ spec }) => {
      const issues = validateScreen(parsed(spec))
      return json({ valid: issues.length === 0, issues })
    },
  )

  server.registerTool(
    "render_screen",
    {
      title: "Render a screen",
      description:
        "Draws a spec with the web components and, beside them, the native ones on a phone, and returns a PNG. An invalid spec or theme renders as its list of issues. Pass a theme to draw in it.",
      inputSchema: {
        spec: Spec,
        theme: Theme.optional(),
        mode: Mode,
        show: z.enum(["both", "web", "native"]).default("both"),
        width: z.number().int().min(360).max(2560).default(1440).describe("Page width in px"),
      },
      annotations: readOnly,
    },
    async ({ spec, theme, mode, show, width }) => {
      const s = parsed(spec)
      const t = theme === undefined ? undefined : parsed(theme)
      const png = await screenshot({ spec: s, file: "screen", mode, show, ...(t !== undefined && { theme: t }) }, { width })
      const themeCheck = t === undefined ? undefined : checkTheme(t)
      const issues = themeCheck && !themeCheck.ok ? themeCheck.issues.length : validateScreen(s).length
      const note = issues ? `${issues} issue${issues === 1 ? "" : "s"}; the image lists them.` : "Rendered."
      return { content: [{ type: "image", data: png.toString("base64"), mimeType: "image/png" }, { type: "text", text: note }] }
    },
  )

  server.registerTool(
    "get_theme_schema",
    {
      title: "Get the theme parameters",
      description: "The theme parameters as JSON Schema, with what each one does and its range.",
      annotations: readOnly,
    },
    () => json(themeJsonSchema()),
  )

  server.registerTool(
    "check_theme",
    {
      title: "Check a theme",
      description:
        "Makes a theme from parameters. Returns each problem by JSON path, or the contrast proof: how many text roles were checked in light and dark, and which moved off their preferred step to pass.",
      inputSchema: { theme: Theme },
      annotations: readOnly,
    },
    ({ theme }) => {
      const result = checkTheme(parsed(theme))
      if (!result.ok) return json({ valid: false, issues: result.issues })
      return json({ valid: true, name: result.theme.generated.name, contrast: result.contrast })
    },
  )

  server.registerTool(
    "export_theme",
    {
      title: "Export a theme",
      description:
        "Writes a checked theme to a folder: the parameters, theme.css scoped to data-dna-theme, DTCG token files for design tools, native.json for DnaProvider, and the contrast report.",
      inputSchema: { theme: Theme, dir: z.string().describe("Absolute path of the folder to write") },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    ({ theme, dir }) => {
      if (!isAbsolute(dir)) return fail("dir must be an absolute path")
      const result = checkTheme(parsed(theme))
      if (!result.ok) return json({ valid: false, issues: result.issues })
      const files = themeFiles(result.theme)
      for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(dir, path)), { recursive: true })
        writeFileSync(join(dir, path), text)
      }
      return json({ written: Object.keys(files).map((f) => join(dir, f)) })
    },
  )

  return server
}
