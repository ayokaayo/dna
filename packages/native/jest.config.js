/** pnpm nests packages under .pnpm, so the transform allowlist has to look through it. */
const transpile = [
  "(jest-)?react-native", "@react-native(-community)?", "expo(nent)?", "@expo(nent)?/.*", "phosphor-react-native", "react-native-svg",
].join("|")

module.exports = {
  // The package uses no Expo modules, so the plain React Native preset is enough and avoids Expo's runtime globals.
  preset: "@react-native/jest-preset",
  // The first run transforms React Native from source, which can exceed the 5 s default.
  testTimeout: 20000,
  testMatch: ["<rootDir>/test/**/*.test.tsx"],
  transformIgnorePatterns: [`node_modules/(?!(?:\\.pnpm/[^/]+/node_modules/)?(${transpile}))`],
}
