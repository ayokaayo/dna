import { CitationContract, parseProps, type InputPropsOf } from "@dna/contracts"
import { Linking, Text } from "react-native"
import { useTheme } from "../theme.tsx"

export type CitationProps = InputPropsOf<typeof CitationContract> & { onPress?: () => void }

const hasScheme = (href: string) => /^[a-z][a-z0-9+.-]*:/i.test(href)

/**
 * A small numbered mark after a claim, as on @dna/web. It is Text, so it sits inside a line of Markdown; with an
 * href it is a link named by its source's title.
 */
export function Citation(props: CitationProps) {
  const p = parseProps(CitationContract, props)
  const { tokens, color } = useTheme()
  const label = tokens.text["label.sm"]
  const name = p.title ?? `Source ${p.n}`
  const href = p.href
  const style = {
    ...label,
    fontWeight: label.fontWeight as "400",
    fontVariant: ["tabular-nums" as const],
    color: color.fg.muted,
    backgroundColor: color.bg.neutral,
    borderRadius: tokens.radius.sm,
    // Standing alone in a column, a Text stretches to the column's width; nested in text this has no effect.
    alignSelf: "flex-start" as const,
  }
  // Thin spaces pad the number inside its fill, since nested Text takes no padding.
  const face = ` ${p.n} `
  if (!href) {
    return (
      <Text testID="dna:Citation" accessibilityLabel={name} style={style}>
        {face}
      </Text>
    )
  }
  return (
    <Text
      testID="dna:Citation"
      role="link"
      accessibilityLabel={name}
      onPress={() => {
        if (props.onPress) props.onPress()
        else if (hasScheme(href)) void Linking.openURL(href)
      }}
      style={style}
    >
      {face}
    </Text>
  )
}
