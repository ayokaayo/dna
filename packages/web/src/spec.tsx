/**
 * Renders a DNA screen spec (JSON) with the web components. The same spec
 * renders on native with @dna/native; agents produce specs, not JSX, when
 * they want output both platforms can show and a validator can check.
 */
import { catalog, type ExampleNode } from "@dna/contracts"
import { createElement, type ComponentType, type ReactNode } from "react"
import { Avatar } from "./components/Avatar.tsx"
import { Badge } from "./components/Badge.tsx"
import { Button } from "./components/Button.tsx"
import { Checkbox } from "./components/Checkbox.tsx"
import { Dialog } from "./components/Dialog.tsx"
import { DialogTrigger } from "./components/DialogTrigger.tsx"
import { Divider } from "./components/Divider.tsx"
import { Grid } from "./components/Grid.tsx"
import { Icon } from "./components/Icon.tsx"
import { Kbd } from "./components/Kbd.tsx"
import { Link } from "./components/Link.tsx"
import { RadioGroup } from "./components/RadioGroup.tsx"
import { Select } from "./components/Select.tsx"
import { Spinner } from "./components/Spinner.tsx"
import { Stack } from "./components/Stack.tsx"
import { StatusDot } from "./components/StatusDot.tsx"
import { Switch } from "./components/Switch.tsx"
import { Surface } from "./components/Surface.tsx"
import { Text } from "./components/Text.tsx"
import { TextArea } from "./components/TextArea.tsx"
import { TextField } from "./components/TextField.tsx"

export type CatalogName = keyof typeof catalog

/** Every catalog entry must have a web component; the Record type enforces it. */
export const components: Record<CatalogName, ComponentType<never>> = {
  Stack, Grid, Surface, Text, Icon, Divider, Link, Spinner, Avatar, Kbd, Badge, StatusDot, Button, TextField, TextArea, Checkbox, RadioGroup, Select, Switch, Dialog, DialogTrigger,
}

export type SpecNode = ExampleNode

function renderSlot(value: SpecNode[] | string): ReactNode {
  return typeof value === "string" ? value : value.map((n, i) => renderSpec(n, i))
}

export function renderSpec(node: SpecNode, key?: number): ReactNode {
  if (!(node.type in components)) throw new Error(`Unknown component "${node.type}" in spec`)
  const { default: children, ...named } = node.slots ?? {}
  const slotProps = Object.fromEntries(Object.entries(named).map(([k, v]) => [k, renderSlot(v)]))
  const props = { ...node.props, ...slotProps, key }
  const Component = components[node.type as CatalogName] as ComponentType<Record<string, unknown>>
  return children === undefined ? createElement(Component, props) : createElement(Component, props, renderSlot(children))
}
