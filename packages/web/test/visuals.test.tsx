import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import { EmptyState, renderSpec } from "../src/index.ts"

afterEach(cleanup)
const node = (type: string, props: Record<string, unknown>) => <>{renderSpec({ type, props })}</>

it("renders coded artwork as hidden decoration and keeps document content readable", () => {
  const { container } = render(node("Illustration", { recipe: "workspace" }))
  expect(container.querySelector('[data-dna="Illustration"]')?.getAttribute("aria-hidden")).toBe("true")
  expect(container.querySelector("svg path, svg rect")).not.toBeNull()
  expect(screen.queryByRole("img")).toBeNull()
  render(node("DocumentCover", { brand: "Meridian", title: "A new perspective" }))
  expect(screen.getByText("A new perspective")).toBeTruthy()
  expect(screen.getByText("Cover illustration")).toBeTruthy()
})

it("replaces the empty-state icon with the visual slot", () => {
  const { container } = render(<>{renderSpec({ type: "EmptyState", props: { title: "Start here" }, slots: { visual: [{ type: "Illustration", props: { recipe: "growth" } }] } })}</>)
  expect(screen.getByRole("heading", { name: "Start here" })).toBeTruthy()
  expect(container.querySelector('[data-dna="Illustration"]')).not.toBeNull()
  expect(container.querySelectorAll("svg")).toHaveLength(1)
})

it("keeps the empty-state default icon when its optional visual slot is empty", () => {
  const { container } = render(<>{renderSpec({ type: "EmptyState", props: { title: "Nothing here" }, slots: { visual: [] } })}</>)
  expect(container.querySelectorAll("svg")).toHaveLength(1)
})

it("keeps the default icon when a JSX visual condition is false", () => {
  const { container } = render(<EmptyState title="Nothing here" visual={false} />)
  expect(container.querySelectorAll("svg")).toHaveLength(1)
})

it("announces avatar status once and retries a changed photo source", () => {
  const props = { name: "Miguel Ferreira", src: "/missing.png", status: { label: "Online", tone: "success" } }
  const { container, rerender } = render(node("Avatar", props))
  expect(screen.getByRole("img", { name: "Miguel Ferreira, Online" })).toBeTruthy()
  fireEvent.error(container.querySelector("img")!)
  expect(screen.getByText("MF")).toBeTruthy()
  rerender(node("Avatar", { ...props, src: "/new.png" }))
  expect(container.querySelector("img")?.getAttribute("src")).toBe("/new.png")
})

it("keeps image descriptions on failure and resets loading for a new source", () => {
  const { container, rerender } = render(node("Image", { src: "/missing.png", alt: "Project overview" }))
  expect(screen.getByRole("img", { name: "Project overview" })).toBeTruthy()
  fireEvent.error(container.querySelector("img")!)
  expect(screen.getByText("Image unavailable")).toBeTruthy()
  expect(screen.getByRole("img", { name: "Project overview" })).toBeTruthy()
  rerender(node("Image", { src: "/new.png", alt: "Project overview" }))
  expect(screen.queryByText("Image unavailable")).toBeNull()
  expect(screen.getByText("Loading image")).toBeTruthy()
  fireEvent.load(container.querySelector("img")!)
  expect(screen.queryByText("Loading image")).toBeNull()
})

it("sorts rich records by their labels and renders people and file metadata", () => {
  render(node("Table", {
    label: "Files", defaultSort: { column: "owner", direction: "ascending" },
    columns: [{ id: "owner", header: "Owner", kind: "person", allowsSorting: true }, { id: "file", header: "File", kind: "file" }],
    rows: [
      { id: "v", cells: { owner: { kind: "person", label: "Vinna Garciano" }, file: { kind: "file", label: "Guide.pdf", description: "2 MB" } } },
      { id: "m", cells: { owner: { kind: "person", label: "Miguel Ferreira" }, file: { kind: "file", label: "Brief.pdf", description: "1 MB" } } },
    ],
  }))
  const rows = screen.getAllByRole("row")
  expect(within(rows[1]!).getByText("Miguel Ferreira")).toBeTruthy()
  expect(within(rows[2]!).getByText("2 MB")).toBeTruthy()
  expect(document.querySelectorAll('[data-dna="Avatar"]')).toHaveLength(2)
})

it("uses a typography-only cover by default and offers meaningful wireframe art", () => {
  const { container, rerender } = render(node("DocumentCover", { brand: "Meridian", title: "Research journal" }))
  expect(screen.getByText("Research journal")).toBeTruthy()
  expect(container.querySelector("svg")).toBeNull()
  rerender(node("DocumentCover", { brand: "Meridian", title: "Research journal", variant: "wireframe" }))
  expect(container.querySelector("svg rect")).not.toBeNull()
})

it("keeps decorative thumbnails free of clipped fallback text while loading and after failure", () => {
  const { container } = render(node("Image", { src: "/missing.png", decorative: true }))
  expect(screen.queryByText("Loading image")).toBeNull()
  fireEvent.error(container.querySelector("img")!)
  expect(screen.queryByText("Image unavailable")).toBeNull()
  expect(container.querySelector('[data-dna="Image"]')).not.toBeNull()
})
