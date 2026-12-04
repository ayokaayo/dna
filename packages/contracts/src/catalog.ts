import { AiMarkContract } from "./contracts/ai-mark.contract.ts"
import { CitationContract } from "./contracts/citation.contract.ts"
import { MarkdownContract } from "./contracts/markdown.contract.ts"
import { ThinkingIndicatorContract } from "./contracts/thinking-indicator.contract.ts"
import { CodeBlockContract } from "./contracts/code-block.contract.ts"
import { SuggestionsContract } from "./contracts/suggestions.contract.ts"
import { MessageContract } from "./contracts/message.contract.ts"
import { PromptInputContract } from "./contracts/prompt-input.contract.ts"
import { ConversationContract } from "./contracts/conversation.contract.ts"
import { AssistantPanelContract } from "./contracts/assistant-panel.contract.ts"
import { ApprovalRequestContract } from "./contracts/approval-request.contract.ts"
import { DiffReviewContract } from "./contracts/diff-review.contract.ts"
import { ContextMeterContract } from "./contracts/context-meter.contract.ts"
import { AgentRunsContract } from "./contracts/agent-runs.contract.ts"
import { AgentQuestionContract } from "./contracts/agent-question.contract.ts"
import { PlanContract } from "./contracts/plan.contract.ts"
import { ToolCallContract } from "./contracts/tool-call.contract.ts"
import { ReasoningContract } from "./contracts/reasoning.contract.ts"
import { SourcesContract } from "./contracts/sources.contract.ts"
import { AttachmentContract } from "./contracts/attachment.contract.ts"
import { BarChartContract } from "./contracts/bar-chart.contract.ts"
import { CalendarContract } from "./contracts/calendar.contract.ts"
import { CanvasNodeContract } from "./contracts/canvas-node.contract.ts"
import { DatePickerContract } from "./contracts/date-picker.contract.ts"
import { DrawerContract } from "./contracts/drawer.contract.ts"
import { RosterGridContract } from "./contracts/roster-grid.contract.ts"
import { SparklineContract } from "./contracts/sparkline.contract.ts"
import { AvatarContract } from "./contracts/avatar.contract.ts"
import { IllustrationContract } from "./contracts/illustration.contract.ts"
import { DocumentCoverContract } from "./contracts/document-cover.contract.ts"
import { ImageContract } from "./contracts/image.contract.ts"
import { BadgeContract } from "./contracts/badge.contract.ts"
import { ButtonContract } from "./contracts/button.contract.ts"
import { CheckboxContract } from "./contracts/checkbox.contract.ts"
import { CardContract } from "./contracts/card.contract.ts"
import { CounterContract } from "./contracts/counter.contract.ts"
import { DialogTriggerContract } from "./contracts/dialog-trigger.contract.ts"
import { DialogContract } from "./contracts/dialog.contract.ts"
import { DividerContract } from "./contracts/divider.contract.ts"
import { EmptyStateContract } from "./contracts/empty-state.contract.ts"
import { GridContract } from "./contracts/grid.contract.ts"
import { IconContract } from "./contracts/icon.contract.ts"
import { KbdContract } from "./contracts/kbd.contract.ts"
import { LinkContract } from "./contracts/link.contract.ts"
import { ListItemContract } from "./contracts/list-item.contract.ts"
import { ListContract } from "./contracts/list.contract.ts"
import { MenuContract } from "./contracts/menu.contract.ts"
import { MetricContract } from "./contracts/metric.contract.ts"
import { PageHeaderContract } from "./contracts/page-header.contract.ts"
import { SectionContract } from "./contracts/section.contract.ts"
import { SidebarContract } from "./contracts/sidebar.contract.ts"
import { SearchBarContract } from "./contracts/search-bar.contract.ts"
import { PopoverContract } from "./contracts/popover.contract.ts"
import { CommandPaletteContract } from "./contracts/command-palette.contract.ts"
import { TopNavContract } from "./contracts/top-nav.contract.ts"
import { AppShellContract } from "./contracts/app-shell.contract.ts"
import { TableContract } from "./contracts/table.contract.ts"
import { TabsContract } from "./contracts/tabs.contract.ts"
import { ToastContract } from "./contracts/toast.contract.ts"
import { BannerContract } from "./contracts/banner.contract.ts"
import { TooltipContract } from "./contracts/tooltip.contract.ts"
import { RadioGroupContract } from "./contracts/radio-group.contract.ts"
import { SelectContract } from "./contracts/select.contract.ts"
import { SkeletonContract } from "./contracts/skeleton.contract.ts"
import { SpinnerContract } from "./contracts/spinner.contract.ts"
import { StatusDotContract } from "./contracts/status-dot.contract.ts"
import { StackContract } from "./contracts/stack.contract.ts"
import { SurfaceContract } from "./contracts/surface.contract.ts"
import { SwitchContract } from "./contracts/switch.contract.ts"
import { TextAreaContract } from "./contracts/text-area.contract.ts"
import { TextFieldContract } from "./contracts/text-field.contract.ts"
import { TextContract } from "./contracts/text.contract.ts"

/** Every contract, keyed by component name. This is the catalog agents and spec validators read. */
export const catalog = {
  Stack: StackContract,
  Grid: GridContract,
  Surface: SurfaceContract,
  Text: TextContract,
  Icon: IconContract,
  Divider: DividerContract,
  Link: LinkContract,
  Spinner: SpinnerContract,
  Skeleton: SkeletonContract,
  Avatar: AvatarContract,
  Illustration: IllustrationContract,
  DocumentCover: DocumentCoverContract,
  Image: ImageContract,
  Kbd: KbdContract,
  Badge: BadgeContract,
  Counter: CounterContract,
  StatusDot: StatusDotContract,
  Button: ButtonContract,
  TextField: TextFieldContract,
  TextArea: TextAreaContract,
  Checkbox: CheckboxContract,
  RadioGroup: RadioGroupContract,
  Select: SelectContract,
  Switch: SwitchContract,
  ListItem: ListItemContract,
  Metric: MetricContract,
  Dialog: DialogContract,
  DialogTrigger: DialogTriggerContract,
  Menu: MenuContract,
  Tabs: TabsContract,
  Tooltip: TooltipContract,
  Toast: ToastContract,
  Banner: BannerContract,
  List: ListContract,
  Table: TableContract,
  EmptyState: EmptyStateContract,
  Card: CardContract,
  PageHeader: PageHeaderContract,
  Section: SectionContract,
  Sidebar: SidebarContract,
  SearchBar: SearchBarContract,
  Popover: PopoverContract,
  CommandPalette: CommandPaletteContract,
  TopNav: TopNavContract,
  AppShell: AppShellContract,
  // Working with agents.
  AiMark: AiMarkContract,
  Citation: CitationContract,
  Markdown: MarkdownContract,
  ThinkingIndicator: ThinkingIndicatorContract,
  CodeBlock: CodeBlockContract,
  Suggestions: SuggestionsContract,
  Message: MessageContract,
  PromptInput: PromptInputContract,
  Conversation: ConversationContract,
  AssistantPanel: AssistantPanelContract,
  ApprovalRequest: ApprovalRequestContract,
  DiffReview: DiffReviewContract,
  ContextMeter: ContextMeterContract,
  AgentRuns: AgentRunsContract,
  AgentQuestion: AgentQuestionContract,
  Plan: PlanContract,
  ToolCall: ToolCallContract,
  Reasoning: ReasoningContract,
  Sources: SourcesContract,
  Attachment: AttachmentContract,
  Sparkline: SparklineContract,
  BarChart: BarChartContract,
  Calendar: CalendarContract,
  DatePicker: DatePickerContract,
  Drawer: DrawerContract,
  RosterGrid: RosterGridContract,
  CanvasNode: CanvasNodeContract,
} as const

/**
 * Contracts with only a web renderer so far. The native renderer and its tests skip these names;
 * catalog.test.ts checks this list against each contract's platforms.
 */
export const WEB_ONLY = ["Sparkline", "BarChart", "Calendar", "DatePicker", "Drawer", "RosterGrid", "CanvasNode"] as const satisfies ReadonlyArray<keyof typeof catalog>
export type WebOnlyName = (typeof WEB_ONLY)[number]
