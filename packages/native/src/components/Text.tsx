import { parseProps, TextContract, type InputPropsOf } from "@dna/contracts"
import type { ReactNode } from "react"
import { Text as RNText } from "react-native"
import { useTheme } from "../theme.tsx"

export type TextProps = InputPropsOf<typeof TextContract> & { children: ReactNode }

const align = { start: "left", center: "center", end: "right" } as const

export function Text(props: TextProps) {
  const p = parseProps(TextContract, props)
  const { tokens, color } = useTheme()
  const style = tokens.text[p.style]
  return (
    <RNText
      testID="dna:Text"
      {...(p.level !== undefined && { role: "heading" as const })}
      {...(p.truncate !== "none" && { numberOfLines: 1, ellipsizeMode: p.truncate === "middle" ? "middle" : "tail" })}
      style={{ ...style, fontWeight: style.fontWeight as "400", color: color.fg[p.color], textAlign: align[p.align] }}
    >
      {props.children}
    </RNText>
  )
}
