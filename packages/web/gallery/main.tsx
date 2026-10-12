/**
 * Component gallery: every contract example rendered by the web renderer,
 * built only from DNA components. It doubles as the page visual snapshots
 * are taken from.
 */
import { catalog, type Contract, type ExampleNode } from "@dna/contracts"
import { StrictMode, useState } from "react"
import { createRoot } from "react-dom/client"
import { Button, Dialog, DialogTrigger, Stack, Surface, Text, TextField, renderSpec } from "../src/index.ts"

function exampleNode(name: string, ex: Contract["examples"][number]): ExampleNode {
  const node: ExampleNode = { type: name, props: ex.props as Record<string, unknown>, ...(ex.slots && { slots: ex.slots }) }
  // Layout examples have no content of their own; give them three labelled boxes to arrange.
  if (!ex.slots && (name === "Stack" || name === "Grid" || name === "Surface")) {
    const box = (label: string): ExampleNode => ({
      type: "Surface",
      props: { background: "sunken", padding: "sm", radius: "sm" },
      slots: { default: [{ type: "Text", props: { style: "label.md" }, slots: { default: label } }] },
    })
    node.slots = { default: name === "Surface" ? [box("Content")] : [box("One"), box("Two"), box("Three")] }
  }
  // Dialogs open from a button here, so the page stays usable.
  if (name !== "Dialog") return node
  return { type: "DialogTrigger", props: {}, slots: { default: [{ type: "Button", props: { label: `Open "${ex.name}"` } }, node] } }
}

function Entry({ name, contract }: { name: string; contract: Contract }) {
  return (
    <Surface border padding="lg" radius="md">
      <Stack gap="md">
        <Stack gap="2xs">
          <Text style="heading.md" level={2}>{name}</Text>
          <Text style="body.sm" color="muted">{`${contract.intent.purpose} ${contract.layer}, ${contract.status}.`}</Text>
        </Stack>
        {contract.examples.map((ex) => (
          <Stack key={ex.name} gap="xs">
            <Text style="label.sm" color="subtle">{ex.name}</Text>
            <div data-example={`${name}/${ex.name}`}>{renderSpec(exampleNode(name, ex))}</div>
          </Stack>
        ))}
      </Stack>
    </Surface>
  )
}

function Composed() {
  return (
    <Surface border padding="lg" radius="md" shadow="raised" background="raised">
      <Stack gap="lg">
        <Stack gap="2xs">
          <Text style="heading.md" level={2}>Composed: account settings</Text>
          <Text style="body.sm" color="muted">A small screen built only from the nine components.</Text>
        </Stack>
        <TextField label="Display name" defaultValue="Ana Costa" description="Shown on your profile" />
        <TextField label="Email" type="email" defaultValue="ana@northwind.io" isRequired />
        <Stack direction="row" gap="sm" justify="end" wrap>
          <DialogTrigger>
            <Button label="Delete account" variant="ghost" icon="trash" />
            <Dialog
              title="Delete account?"
              description="Your files are removed after 30 days. This cannot be undone."
              size="sm"
              actions={[<Button key="c" label="Cancel" />, <Button key="d" label="Delete" variant="danger" />]}
            />
          </DialogTrigger>
          <Button label="Save changes" variant="primary" />
        </Stack>
      </Stack>
    </Surface>
  )
}

function Gallery() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark")
  const toggle = () => {
    document.documentElement.dataset.theme = dark ? "light" : "dark"
    setDark(!dark)
  }
  return (
    <div className="dna-gallery">
      <Stack gap="xl">
        <Stack direction="row" justify="between" align="center" gap="md" wrap>
          <Stack gap="2xs">
            <Text style="heading.lg" level={1}>DNA components</Text>
            <Text style="body.sm" color="muted">Theme zero. Every example from every contract, rendered by @dna/web.</Text>
          </Stack>
          <Button label={dark ? "Light mode" : "Dark mode"} onPress={toggle} />
        </Stack>
        <Composed />
        {Object.entries(catalog).map(([name, contract]) => (
          <Entry key={name} name={name} contract={contract as Contract} />
        ))}
      </Stack>
    </div>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
)
