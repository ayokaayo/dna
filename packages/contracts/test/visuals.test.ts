import { describe, expect, it } from "vitest"
import { catalog, validateScreen } from "../src/index.ts"

const issues = (type: string, props: Record<string, unknown> = {}, slots?: Record<string, unknown>) =>
  validateScreen({ version: 1, root: { type, props, ...(slots && { slots }) } })

describe("expressive vocabulary", () => {
  it("accepts coded recipes and rejects invented drawing/style parameters", () => {
    for (const recipe of ["workspace", "documents", "growth"]) expect(issues("Illustration", { recipe, tone: "accent", motif: "petals" })).toEqual([])
    expect(issues("Illustration", { recipe: "anything" })[0]?.path).toBe("$.root.props.recipe")
    expect(issues("Illustration", { recipe: "workspace", fill: "#ff0000" })[0]?.code).toBe("unknown-prop")
    expect(issues("Motif", { kind: "sparkle", size: "lg" })).toEqual([])
  })

  it("limits visual slots to one supported noninteractive visual", () => {
    const visual = { type: "Illustration", props: { recipe: "workspace" } }
    for (const type of ["Card", "EmptyState"]) {
      expect(issues(type, { title: "Start here" }, { visual: [visual] })).toEqual([])
      expect(issues(type, { title: "Start here" }, { visual: [visual, visual] }).some(i => i.code === "slot-too-many")).toBe(true)
      expect(issues(type, { title: "Start here" }, { visual: [{ type: "Button", props: { label: "Go" } }] }).some(i => i.code === "slot-type")).toBe(true)
    }
  })

  it("distinguishes avatar decoration from named status", () => {
    expect(issues("Avatar", { name: "Miguel Ferreira", ring: true, tone: "accent", initialsStyle: "heading", decoration: "sparkle" })).toEqual([])
    expect(issues("Avatar", { name: "Miguel Ferreira", status: { label: "Online", tone: "success" } })).toEqual([])
    for (const props of [
      { status: { label: "   ", tone: "success" } },
      { status: { label: "Online" }, decorative: true },
      { status: { label: "Online" }, decoration: "sparkle" },
    ]) expect(issues("Avatar", { name: "Miguel Ferreira", ...props }).length).toBeGreaterThan(0)
  })

  it("requires useful cover content and media descriptions", () => {
    expect(issues("DocumentCover", { brand: "Meridian", title: "Brand guidelines", variant: "orbit" })).toEqual([])
    expect(issues("DocumentCover", { brand: " ", title: " " }).length).toBeGreaterThan(0)
    expect(issues("Image", { src: "/preview.png", alt: "First page of the brand guidelines" })).toEqual([])
    expect(issues("Image", { src: "/preview.png", decorative: true })).toEqual([])
    for (const alt of [undefined, "", "   "]) expect(issues("Image", { src: "/preview.png", alt }).length).toBeGreaterThan(0)
    expect(issues("Image", { src: " ", decorative: true }).length).toBeGreaterThan(0)
  })

  it("accepts typed rich cells and rejects a mismatched rich column", () => {
    const columns = [{ id: "owner", header: "Owner", kind: "person" }, { id: "file", header: "File", kind: "file" }]
    const cells = { owner: { kind: "person", label: "Vinna Garciano", description: "Designer" }, file: { kind: "file", label: "Guidelines.pdf", description: "2 MB" } }
    expect(issues("Table", { label: "Files", columns, rows: [{ id: "1", cells }] })).toEqual([])
    expect(issues("Table", { label: "Files", columns, rows: [{ id: "1", cells: { owner: cells.file } }] }).some(i => i.code === "invalid-prop")).toBe(true)
    expect(issues("Table", { label: "Files", columns, rows: [{ id: "1", cells: { owner: "Vinna" } }] }).some(i => i.code === "invalid-prop")).toBe(true)
  })

  it("keeps old avatar defaults", () => {
    const p = catalog.Avatar.props.parse({ name: "Vinna Garciano" }) as Record<string, unknown>
    expect(p.ring).toBe(false)
    expect(p.decoration).toBe("none")
    expect(p.tone).toBe("neutral")
  })
})
