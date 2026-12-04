/**
 * Renders a DNA screen spec (JSON) with the web components. The same spec
 * renders on native with @dna/native; agents produce specs, not JSX, when
 * they want output both platforms can show and a validator can check.
 */
import { catalog, type Contract, type ExampleNode } from "@dna/contracts"
import { GhostView } from "./lib/ghost.tsx"
import { createElement, type ComponentType, type ReactNode } from "react"
import { Avatar } from "./components/Avatar.tsx"
import { Illustration } from "./components/Illustration.tsx"
import { DocumentCover } from "./components/DocumentCover.tsx"
import { Image } from "./components/Image.tsx"
import { Badge } from "./components/Badge.tsx"
import { Button } from "./components/Button.tsx"
import { Card } from "./components/Card.tsx"
import { Checkbox } from "./components/Checkbox.tsx"
import { Dialog } from "./components/Dialog.tsx"
import { Counter } from "./components/Counter.tsx"
import { DialogTrigger } from "./components/DialogTrigger.tsx"
import { Divider } from "./components/Divider.tsx"
import { EmptyState } from "./components/EmptyState.tsx"
import { Grid } from "./components/Grid.tsx"
import { Icon } from "./components/Icon.tsx"
import { Kbd } from "./components/Kbd.tsx"
import { Link } from "./components/Link.tsx"
import { List } from "./components/List.tsx"
import { ListItem } from "./components/ListItem.tsx"
import { Menu } from "./components/Menu.tsx"
import { PageHeader } from "./components/PageHeader.tsx"
import { Section } from "./components/Section.tsx"
import { Metric } from "./components/Metric.tsx"
import { Sidebar } from "./components/Sidebar.tsx"
import { SearchBar } from "./components/SearchBar.tsx"
import { Popover } from "./components/Popover.tsx"
import { CommandPalette } from "./components/CommandPalette.tsx"
import { TopNav } from "./components/TopNav.tsx"
import { AppShell } from "./components/AppShell.tsx"
import { AiMark } from "./components/AiMark.tsx"
import { Citation } from "./components/Citation.tsx"
import { Markdown } from "./components/Markdown.tsx"
import { ThinkingIndicator } from "./components/ThinkingIndicator.tsx"
import { CodeBlock } from "./components/CodeBlock.tsx"
import { Suggestions } from "./components/Suggestions.tsx"
import { Message } from "./components/Message.tsx"
import { PromptInput } from "./components/PromptInput.tsx"
import { Conversation } from "./components/Conversation.tsx"
import { AssistantPanel } from "./components/AssistantPanel.tsx"
import { ApprovalRequest } from "./components/ApprovalRequest.tsx"
import { DiffReview } from "./components/DiffReview.tsx"
import { ContextMeter } from "./components/ContextMeter.tsx"
import { AgentRuns } from "./components/AgentRuns.tsx"
import { AgentQuestion } from "./components/AgentQuestion.tsx"
import { Plan } from "./components/Plan.tsx"
import { ToolCall } from "./components/ToolCall.tsx"
import { Reasoning } from "./components/Reasoning.tsx"
import { Sources } from "./components/Sources.tsx"
import { Attachment } from "./components/Attachment.tsx"
import { RadioGroup } from "./components/RadioGroup.tsx"
import { Select } from "./components/Select.tsx"
import { Skeleton } from "./components/Skeleton.tsx"
import { Spinner } from "./components/Spinner.tsx"
import { Stack } from "./components/Stack.tsx"
import { StatusDot } from "./components/StatusDot.tsx"
import { Switch } from "./components/Switch.tsx"
import { Surface } from "./components/Surface.tsx"
import { Table } from "./components/Table.tsx"
import { Tabs } from "./components/Tabs.tsx"
import { Text } from "./components/Text.tsx"
import { TextArea } from "./components/TextArea.tsx"
import { TextField } from "./components/TextField.tsx"
import { Toast } from "./components/Toast.tsx"
import { Banner } from "./components/Banner.tsx"
import { Tooltip } from "./components/Tooltip.tsx"
import { BarChart } from "./components/BarChart.tsx"
import { Calendar } from "./components/Calendar.tsx"
import { CanvasNode } from "./components/CanvasNode.tsx"
import { DatePicker } from "./components/DatePicker.tsx"
import { Drawer } from "./components/Drawer.tsx"
import { RosterGrid } from "./components/RosterGrid.tsx"
import { Sparkline } from "./components/Sparkline.tsx"

export type CatalogName = keyof typeof catalog

/** Every catalog entry must have a web component; the Record type enforces it. */
export const components: Record<CatalogName, ComponentType<never>> = {
  Illustration, DocumentCover, Image,
  Stack, Grid, Surface, Text, Icon, Divider, Link, Spinner, Skeleton, Avatar, Kbd, Badge, Counter, StatusDot, Button, TextField, TextArea, Checkbox, RadioGroup, Select, Switch, ListItem, Card, Dialog, DialogTrigger, Menu, Tabs, Tooltip, Toast, Banner, List, Table, EmptyState, PageHeader, Section, Metric, Sidebar, SearchBar, Popover, CommandPalette, TopNav, AppShell,
  AiMark, Citation, Markdown, ThinkingIndicator, CodeBlock, Suggestions, Message, PromptInput, Conversation, AssistantPanel,
  ApprovalRequest, DiffReview, ContextMeter, AgentRuns, AgentQuestion, Plan, ToolCall, Reasoning, Sources, Attachment,
  Sparkline, BarChart, Calendar, DatePicker, Drawer, RosterGrid, CanvasNode,
}

export type SpecNode = ExampleNode

export interface RenderOptions {
  /** Draw every component as its ghost (its loading shape); layout stays real. */
  loading?: boolean
}

function renderSlot(value: SpecNode[] | string, loading: boolean): ReactNode {
  return typeof value === "string" ? value : value.map((n, i) => render(n, i, loading))
}

function render(node: SpecNode, key: number | undefined, loading: boolean): ReactNode {
  if (!(node.type in components)) throw new Error(`Unknown component "${node.type}" in spec`)
  const { default: children, ...named } = node.slots ?? {}
  if (loading) {
    const contract = catalog[node.type as CatalogName] as Contract
    const props = contract.props.parse(node.props ?? {})
    const ghost = contract.ghost(props)
    if (ghost.kind !== "frame") {
      const kids = Array.isArray(children) ? children : []
      return (
        <GhostView
          key={key}
          ghost={ghost}
          frame={(g) => (g.kind === "slot" ? kids.slice(g.from ?? 0, (g.from ?? 0) + g.take).map((n, i) => render(n, i, true)) : null)}
        />
      )
    }
  }
  const slotProps = Object.fromEntries(Object.entries(named).map(([k, v]) => [k, renderSlot(v, loading)]))
  const props = { ...node.props, ...slotProps, key }
  const Component = components[node.type as CatalogName] as ComponentType<Record<string, unknown>>
  return children === undefined ? createElement(Component, props) : createElement(Component, props, renderSlot(children, loading))
}

/**
 * Renders a spec. With { loading: true } every component draws its ghost inside real layout, and the whole
 * region announces "Loading" once instead of reading each shape.
 */
export function renderSpec(node: SpecNode, options: RenderOptions = {}): ReactNode {
  if (!options.loading) return render(node, undefined, false)
  return (
    <div role="status" data-dna-loading="">
      <span className="sr-only">Loading</span>
      <div aria-hidden>{render(node, undefined, true)}</div>
    </div>
  )
}

/** One component's ghost, for a loading state outside a spec: <Ghost type="TextField" props={{ label: "Email" }} />. */
export function Ghost({ type, props = {}, text }: { type: CatalogName; props?: Record<string, unknown>; text?: string }) {
  return <span aria-hidden className="contents">{render({ type, props, ...(text !== undefined && { slots: { default: text } }) }, undefined, true)}</span>
}
