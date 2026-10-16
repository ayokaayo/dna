import { render, screen } from "@testing-library/react-native"
import { StyleSheet } from "react-native"
import { nativeTheme } from "@dna/tokens/native"
import { Stack } from "../src/index.ts"

it("bounds content to the theme's reading width while fitting a phone", async () => {
  await render(<Stack maxWidth="md" />)
  const style = StyleSheet.flatten(screen.getByTestId("dna:Stack").props.style)
  expect(style.maxWidth).toBe(nativeTheme.contentSize.md)
  expect(style.width).toBe("100%")
})
