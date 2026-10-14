import { ConversationContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Children, useRef, useState, type ReactNode } from "react"
import { ScrollView, Text, View } from "react-native"
import { useTheme } from "../theme.tsx"
import { DnaSignatureMark } from "./BrandMark.tsx"
import { Button } from "./Button.tsx"

export type ConversationProps = InputPropsOf<typeof ConversationContract> & {
  children?: ReactNode
  suggestions?: ReactNode
  composer?: ReactNode
}

/** How close to the bottom, in points, still counts as reading the latest message, as on @dna/web. */
const STICK = 48

/**
 * The transcript scrolls and keeps to the newest message while the person is at the bottom; scrolled up, it stays
 * put and offers Jump to latest. The composer sits under it; the app keeps it above the keyboard
 * (KeyboardAvoidingView), since that depends on the screen around it.
 */
export function Conversation(props: ConversationProps) {
  const p = parseProps(ConversationContract, props)
  const { tokens, color } = useTheme()
  const scroller = useRef<ScrollView>(null)
  const stick = useRef(true)
  const [atBottom, setAtBottom] = useState(true)
  const empty = Children.toArray(props.children).length === 0
  const heading = tokens.text["heading.md"]
  const desc = tokens.text["body.sm"]
  return (
    <View testID="dna:Conversation" style={{ flex: 1, minHeight: 0 }}>
      <ScrollView
        ref={scroller}
        role="log"
        accessibilityLabel={p.label}
        accessibilityLiveRegion="polite"
        testID="dna:ConversationLog"
        scrollEventThrottle={64}
        onContentSizeChange={() => stick.current && scroller.current?.scrollToEnd({ animated: false })}
        onScroll={({ nativeEvent: n }) => {
          const bottom = n.contentSize.height - n.contentOffset.y - n.layoutMeasurement.height <= STICK
          stick.current = bottom
          setAtBottom(bottom)
        }}
        contentContainerStyle={{ gap: tokens.space.lg, paddingHorizontal: tokens.space.md, paddingVertical: tokens.space.lg, width: "100%", maxWidth: tokens.contentSize.md, alignSelf: "center" }}
      >
        {empty ? (
          <View style={{ alignItems: "center", gap: tokens.space.md, paddingVertical: tokens.space["2xl"] }}>
            <DnaSignatureMark />
            <View style={{ alignItems: "center", gap: tokens.space["2xs"] }}>
              <Text role="heading" aria-level={2} style={{ ...heading, fontWeight: heading.fontWeight as "600", color: color.fg.default, textAlign: "center" }}>
                {p.emptyTitle}
              </Text>
              {p.emptyDescription && <Text style={{ ...desc, fontWeight: desc.fontWeight as "400", color: color.fg.muted, textAlign: "center" }}>{p.emptyDescription}</Text>}
            </View>
            {props.suggestions}
          </View>
        ) : (
          props.children
        )}
      </ScrollView>
      {!atBottom && (
        <View style={{ height: 0, alignItems: "center", zIndex: 1 }}>
          <View style={{ position: "absolute", bottom: tokens.space.sm, backgroundColor: color.bg.canvas, borderRadius: tokens.radius.md, boxShadow: tokens.shadow.overlay }}>
            <Button
              label="Jump to latest"
              iconStart="arrow-down"
              size="sm"
              onPress={() => {
                stick.current = true
                setAtBottom(true)
                scroller.current?.scrollToEnd({ animated: true })
              }}
            />
          </View>
        </View>
      )}
      {props.composer && (
        <View style={{ width: "100%", maxWidth: tokens.contentSize.md, alignSelf: "center", paddingHorizontal: tokens.space.md, paddingBottom: tokens.space.md }}>{props.composer}</View>
      )}
    </View>
  )
}
