/**
 * The React Native theme object: resolved tokens as plain numbers, strings and
 * colour groups per mode, since native has no CSS variables. Used by the build
 * for generated/native.ts and by the studio for themes made at runtime, so both
 * produce the same shape. Browser-safe.
 */
import { colorNative, type Color, type Dim, type Shadow } from "./css.ts"
import type { ResolvedToken } from "./dtcg.ts"
import type { IconWeight } from "./theme/schema.ts"

type Mode = "light" | "dark"

export function nativeTheme(shared: ResolvedToken[], modes: Record<Mode, ResolvedToken[]>, iconWeight: IconWeight) {
  const t = { shared, modes }
  const px = (x: ResolvedToken) => (x.value as Dim).value
  const pick = (prefix: string, f: (x: ResolvedToken) => unknown) =>
    Object.fromEntries(t.shared.filter((x) => x.name.startsWith(prefix)).map((x) => [x.name.slice(prefix.length), f(x)]))
  const num = (name: string) => t.shared.find((x) => x.name === name)!.value as number
  const colors = (m: Mode) => {
    const groups: Record<string, Record<string, string>> = {}
    for (const x of t.modes[m]) {
      const [, group, ...rest] = x.name.split(".")
      ;(groups[group!] ??= {})[rest.join(".")] = colorNative(x.value as Color)
    }
    return groups
  }
  return {
    iconWeight,
    space: pick("space.", px),
    radius: pick("radius.", px),
    borderWidth: pick("border.width.", px),
    controlSize: pick("size.control.", px),
    iconSize: pick("size.icon.", px),
    dialogSize: pick("size.dialog.", px),
    contentSize: pick("size.content.", px),
    haloSize: pick("size.halo.", px),
    panelSize: pick("size.panel.", px),
    sidebarSize: pick("size.sidebar.", px),
    barSize: pick("size.bar.", px),
    navSize: pick("size.nav.", px),
    blur: pick("blur.", px),
    // React Native 0.76+ takes CSS box-shadow strings.
    shadow: pick("shadow.", (x) =>
      ([] as Shadow[])
        .concat(x.value as Shadow)
        .map((l) => `${l.offsetX.value}px ${l.offsetY.value}px ${l.blur.value}px ${l.spread.value}px ${colorNative(l.color)}`)
        .join(", "),
    ),
    layer: pick("layer.", (x) => x.value),
    duration: pick("duration.", (x) => (x.value as Dim).value),
    easing: pick("easing.", (x) => x.value as [number, number, number, number]),
    motion: {
      pressScale: num("motion.press.scale"),
      enterScale: num("motion.enter.scale"),
      enterOffset: (t.shared.find((x) => x.name === "motion.enter.offset")!.value as Dim).value,
      spinPeriod: (t.shared.find((x) => x.name === "motion.spin.period")!.value as Dim).value,
    },
    breakpoint: pick("breakpoint.", px),
    text: pick("text.", (x) => {
      const v = x.value as Record<string, unknown>
      const size = (v.fontSize as Dim).value
      return {
        fontFamily: ([] as string[]).concat(v.fontFamily as string)[0],
        fontSize: size,
        fontWeight: String(v.fontWeight),
        lineHeight: Math.round(size * (v.lineHeight as number)),
        letterSpacing: (v.letterSpacing as Dim).value,
      }
    }),
    color: { light: colors("light"), dark: colors("dark") },
  }
}

