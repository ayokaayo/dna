import { RuleTester } from "eslint"
import tseslint from "typescript-eslint"
import { afterAll, describe, it } from "vitest"
import plugin from "../index.js"

RuleTester.afterAll = afterAll
RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
})

tester.run("no-raw-values", plugin.rules["no-raw-values"], {
  valid: [
    `<Button label="Save" variant="primary" />`,
    `<Stack gap="md" />`,
    `<div style={{ height: "100%", flex: 1 === 1 ? 1 : 0, background: "var(--dna-color-bg-canvas)" }} />`,
    `<div style={{ margin: 0, display: "grid" }} />`,
    `<div className="dna-shell" />`,
    `const notes = "Fixed in #412 and #415"`,
    `const id = "#root"`,
  ],
  invalid: [
    { code: `const c = "#ff0000"`, errors: [{ messageId: "colour" }] },
    { code: `<Text color="rgb(0, 0, 0)" />`, errors: [{ messageId: "colour" }] },
    { code: `<div style={{ color: "oklch(60% 0.1 250)" }} />`, errors: [{ messageId: "colour" }] },
    { code: `<div style={{ padding: 13 }} />`, errors: [{ messageId: "style" }] },
    { code: `<div style={{ marginTop: "12px" }} />`, errors: [{ messageId: "style" }] },
    { code: `<div style={{ border: "1px solid var(--dna-color-border-default)" }} />`, errors: [{ messageId: "style" }] },
    { code: `<div className="flex bg-[#fafafa]" />`, errors: [{ messageId: "arbitrary" }] },
    { code: `<div className="p-[13px]" />`, errors: [{ messageId: "arbitrary" }] },
  ],
})
