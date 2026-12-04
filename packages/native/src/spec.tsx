/**
 * Renders a DNA screen spec (JSON) with the native components: the same
 * input @dna/web's renderSpec takes, so one spec shows on both platforms.
 */
import { catalog, type Contract, type ExampleNode, type WebOnlyName } from "@dna/contracts"
import { View } from "react-native"
import { GhostView } from "./lib/ghost.tsx"
import { createElement, type ComponentType, type ReactNode } from "react"
import { Avatar } from "./components/Avatar.tsx"
import { Illustration } from "./components/Illustration.tsx"
import { DocumentCover } from "./components/DocumentCover.tsx"
import { Image } from "./components/Image.tsx"
import { Badge } from "./components/Badge.tsx"
import { Button } from "./components/Button.tsx"
import { Checkbox } from "./components/Checkbox.tsx"
import { Dialog } from "./components/Dialog.tsx"
import { Card } from "./components/Card.tsx"
import { Counter } from "./components/Counter.tsx"
import { EmptyState } from "./components/EmptyState.tsx"
import { List } from "./components/List.tsx"
import { ListItem } from "./components/ListItem.tsx"
import { DialogTrigger } from "./components/DialogTrigger.tsx"
import { Divider } from "./components/Divider.tsx"
import { Grid } from "./components/Grid.tsx"
import { Icon } from "./components/Icon.tsx"
import { Kbd } from "./components/Kbd.tsx"
import { Link } from "./components/Link.tsx"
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

/** Catalog names with a native renderer: every contract but the web-only ones. */
export type CatalogName = Exclude<keyof typeof catalog, WebOnlyName>

/** Every native catalog entry must have a native component; the Record type enforces it. */
export const components: Record<CatalogName, ComponentType<never>> = {
  Illustration, DocumentCover, Image,
  Stack, Grid, Surface, Text, Icon, Divider, Link, Spinner, Skeleton, Avatar, Kbd, Badge, Counter, StatusDot, Button, TextField, TextArea, Checkbox, RadioGroup, Select, Switch, ListItem, Card, Dialog, DialogTrigger, Menu, Tabs, Tooltip, Toast, Banner, List, Table, EmptyState, PageHeader, Section, Metric, Sidebar, SearchBar, Popover, CommandPalette, TopNav, AppShell,
  AiMark, Citation, Markdown, ThinkingIndicator, CodeBlock, Suggestions, Message, PromptInput, Conversation, AssistantPanel,
  ApprovalRequest, DiffReview, ContextMeter, AgentRuns, AgentQuestion, Plan, ToolCall, Reasoning, Sources, Attachment,
}

export type SpecNode = ExampleNode

export interface RenderOptions {
  /** Draw every component as its ghost (its loading shape); layout stays real. Same as @dna/web. */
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

/** Renders a spec. With { loading: true } every component draws its ghost, and the region announces "Loading" once. */
export function renderSpec(node: SpecNode, options: RenderOptions = {}): ReactNode {
  if (!options.loading) return render(node, undefined, false)
  return (
    <View testID="dna:Loading" accessible accessibilityLabel="Loading" accessibilityState={{ busy: true }} role="progressbar">
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {render(node, undefined, true)}
      </View>
    </View>
  )
}

/** One component's ghost, for a loading state outside a spec. */
export function Ghost({ type, props = {}, text }: { type: CatalogName; props?: Record<string, unknown>; text?: string }) {
  return <>{render({ type, props, ...(text !== undefined && { slots: { default: text } }) }, undefined, true)}</>
}
