/**
 * What agents read: the whole catalog as one JSON document, and an llms.txt
 * that says how to build with it. Both are generated from the contracts, so
 * they can't drift from what the validator and the renderers enforce.
 */
import type { Contract, ExampleNode } from "./define.ts"
import { catalog } from "./catalog.ts"
import { ISSUE_CODES, propsJsonSchema } from "./validate.ts"
import { BgColor, BorderColor, ControlSize, FgColor, ICON_NAMES, IconSize, Radius, Shadow, Space, TextStyle, TONES } from "./tokens.ts"

export const CATALOG_FORMAT = 1

const contracts = () => Object.values(catalog) as Contract[]
const nameOf = new Map(contracts().map((c) => [c.id as string, c.name]))
const named = (id: string) => nameOf.get(id) ?? id

/** One contract as plain JSON: component names instead of ids, props as JSON Schema. */
function describe(c: Contract) {
  return {
    id: c.id,
    name: c.name,
    layer: c.layer,
    status: c.status,
    since: c.since,
    platforms: c.platforms,
    sources: {
      contract: `packages/contracts/src/contracts/${c.id.slice(4)}.contract.ts`,
      web: `packages/web/src/components/${c.name}.tsx`,
      native: `packages/native/src/components/${c.name}.tsx`,
    },
    purpose: c.intent.purpose,
    useWhen: c.intent.useWhen,
    avoidWhen: c.intent.avoidWhen.map((a) => ({ case: a.case, use: named(a.use) })),
    props: propsJsonSchema(c),
    ...(c.events && { events: c.events }),
    ...(c.slots && {
      slots: Object.fromEntries(
        Object.entries(c.slots).map(([k, s]) => [k, { ...s, accepts: Array.isArray(s.accepts) ? s.accepts.map(named) : s.accepts }]),
      ),
    }),
    ...(c.composition && { composition: c.composition.map((r) => r.description) }),
    ...(c.encloses && { encloses: true }),
    ...(c.placement && { placement: c.placement.map((r) => ({ when: r.when, rule: r.description })) }),
    a11y: c.a11y,
    examples: c.examples.map((ex) => ({
      name: ex.name,
      ...(ex.description && { description: ex.description }),
      node: { type: c.name, props: ex.props, ...(ex.slots && { slots: ex.slots }) } as ExampleNode,
    })),
    ...(c.deprecated && { deprecated: { ...c.deprecated, ...(c.deprecated.replacedBy && { replacedBy: named(c.deprecated.replacedBy) }) } }),
  }
}

/** The machine-readable catalog: every contract, the token vocabulary and the issue codes. */
export function agentCatalog() {
  return {
    format: CATALOG_FORMAT,
    spec: {
      shape: '{ "version": 1, "title"?: string, "root": Node }',
      node: '{ "type": ComponentName, "props"?: object, "slots"?: { [slot]: Node[] | string } }',
      validate: "dna validate <file> --json",
    },
    issueCodes: ISSUE_CODES,
    tokens: {
      space: Space.options,
      radius: Radius.options,
      controlSize: ControlSize.options,
      iconSize: IconSize.options,
      textStyle: TextStyle.options,
      shadow: Shadow.options,
      bgColor: BgColor.options,
      fgColor: FgColor.options,
      borderColor: BorderColor.options,
      tone: TONES,
      icon: ICON_NAMES,
    },
    components: contracts().map(describe),
  }
}

/** llms.txt: how to build with DNA, and an index of every component. */
export function llmsTxt(): string {
  const byLayer = new Map<string, Contract[]>()
  for (const c of contracts()) byLayer.set(c.layer, [...(byLayer.get(c.layer) ?? []), c])
  const lines = [
    "# DNA",
    "",
    "> An agent-native design system. Screens are JSON specs built only from the components below; props take token names, never raw CSS values. Every spec is checked against the component contracts before anyone sees it.",
    "",
    "## How to build a screen",
    "",
    '1. Write a spec: `{ "version": 1, "root": { "type": "Stack", "props": { "gap": "md" }, "slots": { "default": [ ... ] } } }`.',
    "2. Read a component's props, slots and rules in `components/<Name>.json` before using it. Never use a prop that is not listed.",
    "3. Run `dna validate <file> --json`. Each issue has a `code`, a JSON `path`, and often `expected` values or a `suggestion`.",
    "4. Fix every issue and validate again until there are none.",
    "5. Look at it: `dna shot <file>` writes a PNG of the screen on web and on a phone. Check hierarchy, spacing, truncation, and `--mode dark`.",
    "",
    "## How to make a theme",
    "",
    "A theme is about twenty parameters (colour, type, space, shape, motion, icons), not hand-picked tokens; `theme.schema.json` says what each one does. The generator derives every token from them and proves every text role against the theme's minimum contrast in light and dark, so a theme that passes is readable by construction.",
    "",
    "1. Write `<name>.theme.json`. Start from the brief's mood: a master colour (or none, for grey), fonts, base size and ratio, density, radius, depth, icon weight.",
    "2. Run `dna theme check <theme> --json`. Fix each issue at its `path` until it passes.",
    "3. Look at it on real screens: `dna shot <screen> --theme <theme>`, in both modes. Adjust parameters, never tokens.",
    "4. `dna theme export <theme>` writes theme.css, DTCG token files and native.json for use anywhere.",
    "",
    "## Rules that are checked",
    "",
    "- Unknown components, props and slots are rejected, with the closest valid name suggested.",
    "- Prop values must match the contract: token names, enums and cross-prop rules.",
    "- Slots accept only the listed components, within their min and max.",
    "- Composition rules, such as at most one primary action in a dialog.",
    "- Placement rules, such as a boxless icon button only inside a component that draws a box.",
    "",
    "## Rich content and visual expression",
    "",
    "Use instructions and contracts to choose a composition; no reference image is required. Illustration provides coded workspace, documents and growth scenes. DocumentCover defaults to typography; optional wireframe and chart variants depict UI or illustrative graphics. These resolve theme tokens automatically; never supply raw colours, SVG paths or coordinates.",
    "",
    "Card and EmptyState accept one visual in their visual slot (read the accepted types). EmptyState's visual replaces its icon. Put meaning in adjacent text: Illustration scenes are hidden from assistive technology and are not actual application data. Use Avatar named status for presence. Image is for actual product media and requires alt text unless decorative. Table person/file columns take typed cells with kind, label, optional description and src; they sort by label.",
    "",
    "Express identity through typography, background colours and content-relevant UI sketches or diagrams. Do not invent logo symbols or scatter sparkles, petals, orbits or other loose ornaments. Keep brand names as text unless a real supplied identity is explicitly requested. Meaningful action icons and named status indicators serve a different purpose. Start with one focal visual per section; this is composition guidance, not a validator rule. Validation enforces the vocabulary and accessibility requirements, not taste. Inspect the rendered result in both modes and at compact widths. Each component JSON includes repository-relative contract/web/native source references. See docs/expressive-vocabulary.md and examples/expressive/ when working in this repository.",
    "",
    "## Components",
    "",
  ]
  for (const [layer, list] of byLayer) {
    lines.push(`### ${layer[0]!.toUpperCase()}${layer.slice(1)}s`, "")
    for (const c of list) lines.push(`- ${c.name}${c.status === "stable" ? "" : ` (${c.status})`}: ${c.intent.purpose}`)
    lines.push("")
  }
  lines.push(
    "## Optional",
    "",
    "- components/<Name>.json: one contract with props as JSON Schema, slots, rules, accessibility and examples.",
    "- catalog.json: every contract, the token vocabulary and the issue codes in one file.",
    "- theme.schema.json: the theme parameters as JSON Schema, with what each one does.",
    "",
  )
  return lines.join("\n")
}
