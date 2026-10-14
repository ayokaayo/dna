// @ts-check
/**
 * Lint for the whole repo. TypeScript (strict, in each package's tsconfig) carries most of the checking;
 * this adds the recommended correctness rules on top. Generated and built files are not linted.
 */
import tseslint from "typescript-eslint"
import dna from "@dna/eslint-plugin"

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "**/generated/**", "**/.turbo/**"] },
  ...tseslint.configs.recommended,
  {
    rules: {
      // Unused names prefixed with _ are deliberate (ignored arguments, placeholders).
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    // App code builds with DNA, so raw colours, lengths and arbitrary utility values are errors there.
    files: ["apps/**/*.{ts,tsx,js,jsx}"],
    ...dna.configs.app[0],
  },
  {
    // CommonJS config files that tools load with require.
    files: ["**/*.cjs", "packages/native/babel.config.js", "packages/native/jest.config.js", "packages/native/test/setup.js"],
    languageOptions: { sourceType: "commonjs", globals: { module: "writable", require: "readonly", __dirname: "readonly" } },
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  {
    // Jest loads JSON fixtures and mocks with require.
    files: ["packages/native/test/**"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
)
