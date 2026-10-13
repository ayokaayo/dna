import { AppShellContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useMemo, useState, type ReactNode } from "react"
import { Animated, Modal, ScrollView, View } from "react-native"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useEnter } from "../lib/motion.ts"
import { OverlayBackdrop } from "../lib/overlay.tsx"
import { ShellContext } from "../lib/shell.ts"
import { useTheme } from "../theme.tsx"
import { Button } from "./Button.tsx"

export type AppShellProps = InputPropsOf<typeof AppShellContract> & {
  /** The top bar: a TopNav. */
  header?: ReactNode
  /** The side navigation: a Sidebar. A drawer on narrow screens. */
  sidebar?: ReactNode
  /** The screen. */
  children?: ReactNode
}

/**
 * The frame an app's screens live in, as on @dna/web: the top bar across, the sidebar beside the screen. It
 * measures itself; below the expanded size class the sidebar opens as a drawer from the top bar's Menu button.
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
  const shell = useMemo(() => (props.sidebar ? { narrow, openNav: () => setOpen(true), closeNav: () => setOpen(false) } : null), [props.sidebar, narrow])
  return (
    <ShellContext value={shell}>
      <View testID="dna:AppShell" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, minWidth: 0, backgroundColor: color.bg.canvas }}>
        {props.header}
        <View style={{ flex: 1, flexDirection: "row", minWidth: 0 }}>
          {props.sidebar && !narrow && (
            <View testID="dna:AppShellSidebar" style={{ width: tokens.sidebarSize.md, backgroundColor: color.bg.surface, borderRightWidth: tokens.borderWidth.default, borderRightColor: color.border.default }}>
              {props.sidebar}
            </View>
          )}
          <View role="main" accessibilityLabel={p.contentLabel} style={{ flex: 1, minWidth: 0, padding: tokens.space.lg }}>
            {props.children}
          </View>
        </View>
      </View>
      {props.sidebar && (
        <Modal testID="dna:AppShellDrawer" visible={drawerOpen} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
          <View style={{ flex: 1, flexDirection: "row" }}>
            <OverlayBackdrop testID="dna:AppShellBackdrop" label="Close navigation" onDismiss={() => setOpen(false)} />
            <Animated.View
              aria-modal
              accessibilityViewIsModal
              accessibilityLabel="Navigation"
              style={{ width: tokens.sidebarSize.md, maxWidth: "100%", backgroundColor: color.bg.surface, boxShadow: tokens.shadow.overlay, ...enter }}
            >
              <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
                <View style={{ alignItems: "flex-end", paddingHorizontal: tokens.space.sm, paddingTop: tokens.space.sm }}>
                  <EnclosedContext value>
                    <Button label="Close navigation" hideLabel iconStart="x" variant="tertiary" onPress={() => setOpen(false)} />
                  </EnclosedContext>
                </View>
                {props.sidebar}
              </ScrollView>
            </Animated.View>
          </View>
        </Modal>
      )}
    </ShellContext>
  )
}
