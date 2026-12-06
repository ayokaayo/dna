// @ts-check
/**
 * DNA's lint rules for app code. Contracts already reject bad props at runtime and in specs; these rules
 * catch the way around them: raw colours, raw lengths and Tailwind arbitrary values written next to DNA
 * components. They run in the build, so they hold whichever agent or person wrote the code.
 */

/** A whole string that is a colour: hex, or a CSS colour function. */
const COLOUR = /^\s*(#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(.*\))\s*$/i
/** A length in absolute or font-relative units, alone or inside a CSS value. */
const LENGTH = /(^|[\s(,])-?\d*\.?\d+(px|rem|em|pt)\b/i
/** A Tailwind arbitrary value such as bg-[#fff], p-[13px] or [color:red]. */
const ARBITRARY = /(^|\s)(?:[\w-]+:)*-?[\w-]*\[[^\]\s]+\]/

/** @param {unknown} value */
const isRawStyleValue = (value) => {
  if (typeof value === "number") return value !== 0
  if (typeof value !== "string") return false
  if (/^\s*var\(--dna-[\w-]+\)\s*$/.test(value)) return false
  return COLOUR.test(value) || LENGTH.test(value)
}

/** @type {import("eslint").Rule.RuleModule} */
const noRawValues = {
  meta: {
    type: "problem",
    docs: { description: "Disallow raw colours, lengths and arbitrary Tailwind values in app code; use DNA components and token props" },
    messages: {
      colour: "Raw colour {{value}}. Use a component's tone or colour token prop, or var(--dna-color-…).",
      style: "Raw style value {{value}} on {{prop}}. Use a DNA component prop (gap, padding, size) that takes a token.",
      arbitrary: "Arbitrary Tailwind value {{value}}. App code uses DNA components and token props, not utility classes.",
    },
    schema: [],
  },
  create(context) {
    return {
      /** @param {any} node */
      Literal(node) {
        if (typeof node.value === "string" && COLOUR.test(node.value)) {
          context.report({ node, messageId: "colour", data: { value: JSON.stringify(node.value) } })
        }
      },
      /** @param {any} node */
      JSXAttribute(node) {
        const name = node.name?.name
        const value = node.value
        if (name === "style" && value?.type === "JSXExpressionContainer" && value.expression.type === "ObjectExpression") {
          for (const prop of value.expression.properties) {
            if (prop.type !== "Property" || prop.value.type !== "Literal") continue
            const v = prop.value.value
            if (typeof v === "string" && COLOUR.test(v)) continue // reported by Literal
            if (isRawStyleValue(v)) {
              const key = prop.key.type === "Identifier" ? prop.key.name : String(prop.key.value)
              context.report({ node: prop.value, messageId: "style", data: { value: JSON.stringify(v), prop: key } })
            }
          }
        }
        if ((name === "className" || name === "class") && value?.type === "Literal" && typeof value.value === "string") {
          const match = value.value.match(ARBITRARY)
          if (match) context.report({ node: value, messageId: "arbitrary", data: { value: match[0].trim() } })
        }
      },
    }
  },
}

const plugin = {
  meta: { name: "@dna/eslint-plugin", version: "0.1.0" },
  rules: { "no-raw-values": noRawValues },
}

/** Flat config for app code: `...dna.configs.app` in eslint.config.js. */
plugin.configs = {
  app: [{ plugins: { dna: plugin }, rules: { "dna/no-raw-values": "error" } }],
}

export default plugin
