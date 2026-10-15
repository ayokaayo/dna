import { fireEvent, render, screen } from "@testing-library/react-native"
import { EmptyState, renderSpec } from "../src/index.ts"
import { nativeTheme } from "@dna/tokens/native"

const node = (type: string, props: Record<string, unknown>) => <>{renderSpec({ type, props })}</>

it("hides coded artwork and renders readable document content", async () => {
  await render(node("Illustration", { recipe: "workspace" }))
  expect(screen.getByTestId("dna:Illustration", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true)
  expect(screen.queryByRole("img")).toBeNull()
  await render(node("DocumentCover", { brand: "Meridian", title: "A new perspective" }))
  expect(screen.getByText("A new perspective")).toBeTruthy()
  expect(screen.getByText("Cover illustration")).toBeTruthy()
})

it("renders a visual slot in an empty state", async () => {
  await render(<>{renderSpec({ type: "EmptyState", props: { title: "Start here" }, slots: { visual: [{ type: "Illustration", props: { recipe: "growth" } }] } })}</>)
  expect(screen.getByRole("heading", { name: "Start here" })).toBeTruthy()
  expect(screen.getByTestId("dna:Illustration", { includeHiddenElements: true })).toBeTruthy()
})

it("keeps the default icon when the optional visual slot is empty", async () => {
  await render(node("EmptyState", { title: "Nothing here" }))
  const defaultAppearance = screen.toJSON()
  await screen.rerender(<>{renderSpec({ type: "EmptyState", props: { title: "Nothing here" }, slots: { visual: [] } })}</>)
  expect(screen.toJSON()).toEqual(defaultAppearance)
  await screen.rerender(<EmptyState title="Nothing here" visual={false} />)
  expect(screen.toJSON()).toEqual(defaultAppearance)
})

it("uses disabled text for rich header and secondary cells", async () => {
  await render(node("Table", {
    label: "People", columns: [{ id: "owner", header: "Owner", kind: "person" }, { id: "file", header: "File", kind: "file" }],
    rows: [{ id: "v", isDisabled: true, cells: { owner: { kind: "person", label: "Vinna Garciano", description: "Designer" }, file: { kind: "file", label: "Guide.pdf", description: "2 MB" } } }],
  }))
  for (const text of ["Vinna Garciano", "Designer", "Guide.pdf", "2 MB"]) expect(screen.getByText(text)).toHaveStyle({ color: nativeTheme.color.light.fg.disabled })
})

it("announces avatar status and retries a changed source", async () => {
  const props = { name: "Miguel Ferreira", src: "/missing.png", status: { label: "Online", tone: "success" } }
  await render(node("Avatar", props))
  expect(screen.getByRole("img", { name: "Miguel Ferreira, Online" })).toBeTruthy()
  await fireEvent(screen.getByTestId("dna:AvatarImage", { includeHiddenElements: true }), "error")
  expect(screen.getByText("MF")).toBeTruthy()
  await screen.rerender(node("Avatar", { ...props, src: "/new.png" }))
  expect(screen.getByTestId("dna:AvatarImage", { includeHiddenElements: true }).props.source.uri).toBe("/new.png")
})

it("retains media descriptions after errors and retries a new source", async () => {
  await render(node("Image", { src: "/missing.png", alt: "Project overview" }))
  await fireEvent(screen.getByTestId("dna:ImageContent", { includeHiddenElements: true }), "error")
  expect(screen.getByText("Image unavailable", { includeHiddenElements: true })).toBeTruthy()
  expect(screen.getByRole("img", { name: "Project overview" })).toBeTruthy()
  await screen.rerender(node("Image", { src: "/new.png", alt: "Project overview" }))
  expect(screen.queryByText("Image unavailable", { includeHiddenElements: true })).toBeNull()
  await fireEvent(screen.getByTestId("dna:ImageContent", { includeHiddenElements: true }), "load")
  expect(screen.queryByText("Loading image", { includeHiddenElements: true })).toBeNull()
})

it("sorts and speaks rich cell labels and metadata", async () => {
  await render(node("Table", {
    label: "People", defaultSort: { column: "owner", direction: "ascending" },
    columns: [{ id: "owner", header: "Owner", kind: "person", allowsSorting: true }],
    rows: [{ id: "v", cells: { owner: { kind: "person", label: "Vinna Garciano", description: "Designer" } } }, { id: "m", cells: { owner: { kind: "person", label: "Miguel Ferreira", description: "Owner" } } }],
  }))
  const rows = screen.getAllByRole("listitem")
  expect(rows[0]!.props.accessibilityLabel).toBe("Miguel Ferreira, Owner")
  expect(rows[1]!.props.accessibilityLabel).toBe("Vinna Garciano, Designer")
  expect(screen.getAllByTestId("dna:Avatar", { includeHiddenElements: true })).toHaveLength(2)
})

it("keeps decorative thumbnails free of clipped fallback text while loading and after failure", async () => {
  await render(node("Image", { src: "/missing.png", decorative: true }))
  expect(screen.queryByText("Loading image", { includeHiddenElements: true })).toBeNull()
  await fireEvent(screen.getByTestId("dna:ImageContent", { includeHiddenElements: true }), "error")
  expect(screen.queryByText("Image unavailable", { includeHiddenElements: true })).toBeNull()
  expect(screen.getByTestId("dna:Image", { includeHiddenElements: true })).toBeTruthy()
})
