import { ApprovalRequestContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { useState, type ReactNode } from "react"
import { Text, View } from "react-native"
import { useBox } from "../lib/agent.tsx"
import { EnclosedContext } from "../lib/enclosure.ts"
import { useTheme } from "../theme.tsx"
import { Badge } from "./Badge.tsx"
import { Button } from "./Button.tsx"
import { Checkbox } from "./Checkbox.tsx"
import { ICONS } from "./Icon.tsx"

export type ApprovalRequestProps = InputPropsOf<typeof ApprovalRequestContract> & {
  children?: ReactNode
  onApprove?: (choice: { remember: boolean }) => void
  onDeny?: () => void
}

const RISK = {
  low: { word: "Low risk", tone: "info", icon: "shield" },
  medium: { word: "Medium risk", tone: "warning", icon: "hand" },
  high: { word: "High risk", tone: "danger", icon: "alert-triangle" },
} as const
const OUTCOME = {
  approved: { word: "Approved", icon: "check-circle", tone: "success" },
  denied: { word: "Denied", icon: "x-circle", tone: "danger" },
  expired: { word: "Expired", icon: "clock", tone: "muted" },
} as const

/** An agent asks before it acts, as on @dna/web. */
export function ApprovalRequest(props: ApprovalRequestProps) {
  const p = parseProps(ApprovalRequestContract, props)
  const { tokens, color } = useTheme()
  const [decided, setDecided] = useState<"approved" | "denied" | null>(null)
  const [remember, setRemember] = useState(false)
  const status = decided ?? p.status
  const risk = RISK[p.risk]
  const box = useBox(p.risk === "high" && status === "pending" ? color.border.danger : undefined)
  const t = (name: "heading.sm" | "body.sm" | "label.md") => ({ ...tokens.text[name], fontWeight: tokens.text[name].fontWeight as "400" })
  const Glyph = ICONS[risk.icon]
  const outcome = status === "pending" ? null : OUTCOME[status]
  const Done = outcome ? ICONS[outcome.icon] : null
  return (
    <View testID="dna:ApprovalRequest" role="group" accessibilityLabel={p.title} style={{ ...box, gap: tokens.space.md }}>
      <EnclosedContext value>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: tokens.space.sm }}>
          <View aria-hidden>
            <Glyph size={tokens.iconSize.md} color={color.fg[risk.tone]} />
          </View>
          <View style={{ flex: 1, gap: tokens.space["2xs"] }}>
            <Text role="heading" style={{ ...t("heading.sm"), color: color.fg.default }}>{p.title}</Text>
            {p.description && <Text style={{ ...t("body.sm"), color: color.fg.muted }}>{p.description}</Text>}
          </View>
          <Badge label={risk.word} tone={risk.tone} />
        </View>
        {p.details && p.details.length > 0 && (
          <View style={{ gap: tokens.space["2xs"] }}>
            {p.details.map((d) => (
              <View key={d.label} style={{ flexDirection: "row", gap: tokens.space.md }}>
                <Text style={{ ...t("body.sm"), color: color.fg.muted, minWidth: 64 }}>{d.label}</Text>
                <Text style={{ ...t("body.sm"), color: color.fg.default, flex: 1 }}>{d.value}</Text>
              </View>
            ))}
          </View>
        )}
        {props.children && <View style={{ gap: tokens.space.sm }}>{props.children}</View>}
        {outcome && Done ? (
          <View accessible accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", gap: tokens.space["2xs"] }}>
            <Done size={tokens.iconSize.sm} color={color.fg[outcome.tone]} />
            <Text style={{ ...t("label.md"), color: color.fg[outcome.tone] }}>{p.decidedBy ? `${outcome.word} by ${p.decidedBy}` : outcome.word}</Text>
          </View>
        ) : (
          <View style={{ gap: tokens.space.sm }}>
            {p.allowRemember && <Checkbox label="Don't ask again for this tool" onChange={setRemember} />}
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: tokens.space.xs }}>
              <Button
                label={p.denyLabel}
                onPress={() => {
                  setDecided("denied")
                  props.onDeny?.()
                }}
              />
              <Button
                label={p.approveLabel}
                variant={p.risk === "high" ? "danger" : "primary"}
                onPress={() => {
                  setDecided("approved")
                  props.onApprove?.({ remember })
                }}
              />
            </View>
          </View>
        )}
      </EnclosedContext>
    </View>
  )
}
