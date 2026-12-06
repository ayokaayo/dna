import { render, screen } from "@testing-library/react-native"
import { Text } from "react-native"
import { nativeTheme, type NativeTheme } from "@dna/tokens/native"
import { DnaProvider, useTheme } from "../src/index.ts"

function Probe() {
  const { tokens, color } = useTheme()
  return <Text testID="probe">{`${tokens.space.md} ${color.bg.canvas}`}</Text>
}

describe("DnaProvider", () => {
  it("takes a theme by name", async () => {
    await render(<DnaProvider theme="zero" mode="light"><Probe /></DnaProvider>)
    expect(screen.getByTestId("probe")).toHaveTextContent(`${nativeTheme.space.md} ${nativeTheme.color.light.bg.canvas}`)
  })

  it("takes a theme made at runtime", async () => {
    const minted: NativeTheme = {
      ...nativeTheme,
      space: { ...nativeTheme.space, md: 18 },
      color: { ...nativeTheme.color, dark: { ...nativeTheme.color.dark, bg: { ...nativeTheme.color.dark.bg, canvas: "#0b1f1d" } } },
    }
    await render(<DnaProvider theme={minted} mode="dark"><Probe /></DnaProvider>)
    expect(screen.getByTestId("probe")).toHaveTextContent("18 #0b1f1d")
  })
})
