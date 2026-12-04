import { AppNavContract } from "./contracts/app-nav.contract.ts"
import { BarChartContract } from "./contracts/bar-chart.contract.ts"
import { CalendarContract } from "./contracts/calendar.contract.ts"
import { CanvasNodeContract } from "./contracts/canvas-node.contract.ts"
import { DatePickerContract } from "./contracts/date-picker.contract.ts"
import { DrawerContract } from "./contracts/drawer.contract.ts"
import { PopoverContract } from "./contracts/popover.contract.ts"
import { RosterGridContract } from "./contracts/roster-grid.contract.ts"
import { SparklineContract } from "./contracts/sparkline.contract.ts"
import { AvatarContract } from "./contracts/avatar.contract.ts"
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
import { PageHeaderContract } from "./contracts/page-header.contract.ts"
import { TableContract } from "./contracts/table.contract.ts"
import { TabsContract } from "./contracts/tabs.contract.ts"
import { ToastContract } from "./contracts/toast.contract.ts"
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
  Dialog: DialogContract,
  DialogTrigger: DialogTriggerContract,
  Menu: MenuContract,
  Tabs: TabsContract,
  Tooltip: TooltipContract,
  Toast: ToastContract,
  List: ListContract,
  Table: TableContract,
  EmptyState: EmptyStateContract,
  Card: CardContract,
  PageHeader: PageHeaderContract,
  Sparkline: SparklineContract,
  BarChart: BarChartContract,
  Calendar: CalendarContract,
  DatePicker: DatePickerContract,
  Popover: PopoverContract,
  Drawer: DrawerContract,
  RosterGrid: RosterGridContract,
  CanvasNode: CanvasNodeContract,
  AppNav: AppNavContract,
} as const

/**
 * Contracts with only a web renderer so far. The native renderer and its tests skip these names;
 * catalog.test.ts checks this list against each contract's platforms.
 */
export const WEB_ONLY = ["Sparkline", "BarChart", "Calendar", "DatePicker", "Popover", "Drawer", "RosterGrid", "CanvasNode", "AppNav"] as const satisfies ReadonlyArray<keyof typeof catalog>
export type WebOnlyName = (typeof WEB_ONLY)[number]
