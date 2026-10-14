import { AppShellContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useId, useMemo, useState, type ReactNode } from "react"
import { Animated, Modal, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useEnter } from "../lib/motion.ts"
import { OverlayBackdrop } from "../lib/overlay.tsx"
import { AssistantContext, ShellContext } from "../lib/shell.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"

export type AppShellProps = InputPropsOf<typeof AppShellContract> & {
  /** The top bar: a TopNav. */
  header?: ReactNode
  /** The side navigation: a Sidebar. A drawer on narrow screens. */
  sidebar?: ReactNode
  /** The screen. */
  children?: ReactNode
  /** An AssistantPanel, docked at the end of the screen; a sheet on narrow screens. */
  assistant?: ReactNode
}


/**
 * The frame an app's screens live in, as on @dna/web. beside: the sidebar runs the full height and the top bar
 * sits beside it; across: the bar spans the top. It measures itself; below the expanded size class the sidebar
 * opens as a drawer from the top bar's Menu button.
 */
export function AppShell(props: AppShellProps) {
  const p = parseProps(AppShellContract, props)
  const { tokens, color } = useTheme()
  const [width, setWidth] = useState<number | undefined>(undefined)
  const [open, setOpen] = useState(false)
  // Unmeasured counts as narrow, so a phone never flashes a sidebar it has no room for.
  const narrow = width === undefined || width < tokens.breakpoint.expanded
  const drawerOpen = open && narrow
  const enter = useEnter(drawerOpen)
  const [assistantOpen, setAssistantOpen] = useState(p.assistantOpen)
  // Starting open only holds where the panel docks; on a narrow screen it waits for the person to ask.
  const [touched, setTouched] = useState(false)
  const titleId = useId()
  const shown = assistantOpen && (touched || !narrow)
  const sheetOpen = props.assistant !== undefined && shown && narrow
  const sheetEnter = useEnter(sheetOpen)
  const assistant = useMemo(() => {
    const setOpen = (next: boolean) => {
      setTouched(true)
      setAssistantOpen(next)
    }
    return props.assistant ? { open: shown, setOpen, sheet: narrow, titleId } : null
  }, [props.assistant, shown, narrow, titleId])
  const page = useMemo(() => (props.sidebar ? { narrow, openNav: () => setOpen(true), closeNav: () => {}, inDrawer: false } : null), [props.sidebar, narrow])
  const drawer = useMemo(() => ({ narrow: false, openNav: () => {}, closeNav: () => setOpen(false), inDrawer: true }), [])
  const sidebar = props.sidebar && !narrow && <View testID="dna:AppShellSidebar">{props.sidebar}</View>
  const docked = assistant?.open && !narrow && (
    <View testID="dna:AppShellAssistant" style={{ width: tokens.panelSize.md, maxWidth: "100%", borderStartWidth: tokens.borderWidth.default, borderStartColor: color.border.default }}>
      {props.assistant}
    </View>
  )
  const body = (
    <View role="main" accessibilityLabel={p.contentLabel} style={{ flex: 1, minWidth: 0, padding: p.inset === "padded" ? tokens.space.lg : 0 }}>
      {props.children}
    </View>
  )
  const main = (
    <>
      {body}
      {docked}
    </>
  )
  return (
    <AssistantContext value={assistant}>
      <ShellContext value={page}>
        <View testID="dna:AppShell" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, minWidth: 0, backgroundColor: color.bg.canvas }}>
          {p.layout === "beside" ? (
            <View style={{ flex: 1, flexDirection: "row", minWidth: 0 }}>
              {sidebar}
              <View style={{ flex: 1, minWidth: 0 }}>
                {props.header}
                <View style={{ flex: 1, flexDirection: "row", minWidth: 0 }}>{main}</View>
              </View>
            </View>
          ) : (
            <>
              {props.header}
              <View style={{ flex: 1, flexDirection: "row", minWidth: 0 }}>
                {sidebar}
                {main}
              </View>
            </>
          )}
        </View>
      </ShellContext>
      {props.assistant && (
        <Modal testID="dna:AppShellAssistantSheet" visible={sheetOpen} transparent animationType="fade" onRequestClose={() => assistant?.setOpen(false)} statusBarTranslucent>
          <View style={{ flex: 1, flexDirection: "row", justifyContent: "flex-end" }}>
            <OverlayBackdrop testID="dna:AppShellAssistantBackdrop" label="Close assistant" onDismiss={() => assistant?.setOpen(false)} />
            <Animated.View
              aria-modal
              accessibilityViewIsModal
              style={{ width: tokens.panelSize.md, maxWidth: "100%", backgroundColor: color.bg.surface, boxShadow: tokens.shadow.overlay, ...sheetEnter }}
            >
              {props.assistant}
            </Animated.View>
          </View>
        </Modal>
      )}
      {props.sidebar && (
        <ShellContext value={drawer}>
          <Modal testID="dna:AppShellDrawer" visible={drawerOpen} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
            <View style={{ flex: 1, flexDirection: "row" }}>
              <OverlayBackdrop testID="dna:AppShellBackdrop" label="Close navigation" onDismiss={() => setOpen(false)} />
              <Animated.View
                aria-modal
                accessibilityViewIsModal
                accessibilityLabel="Navigation"
                style={{ width: tokens.sidebarSize.md, maxWidth: "100%", backgroundColor: color.bg.surface, boxShadow: tokens.shadow.overlay, ...enter }}
              >
                {props.sidebar}
                {/* The scrim closes it too; the button is for screen reader users. */}
                <View style={{ position: "absolute", top: 0, right: 0, height: tokens.barSize.md, justifyContent: "center", paddingHorizontal: tokens.space.sm }}>
                  <EnclosedContext value>
                    <Button label="Close navigation" hideLabel iconStart="x" variant="tertiary" onPress={() => setOpen(false)} />
                  </EnclosedContext>
                </View>
              </Animated.View>
            </View>
          </Modal>
        </ShellContext>
      )}
    </AssistantContext>
  )
}
