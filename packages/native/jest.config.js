/** pnpm nests packages under .pnpm, so the transform allowlist has to look through it. */
const transpile = [
  "(jest-)?react-native", "@react-native(-community)?", "expo(nent)?", "@expo(nent)?/.*", "phosphor-react-native", "react-native-svg",
].join("|")

module.exports = {
  // The plain React Native preset avoids Expo's runtime globals. The one Expo module DNA uses (expo-blur)
  // has no native side under jest, so test/setup.js swaps it for a plain View.
  preset: "@react-native/jest-preset",
  // The first run transforms React Native from source, which can exceed the 5 s default.
  testTimeout: 20000,
  setupFiles: ["<rootDir>/test/setup.js"],
  testMatch: ["<rootDir>/test/**/*.test.tsx"],
  transformIgnorePatterns: [`node_modules/(?!(?:\\.pnpm/[^/]+/node_modules/)?(${transpile}))`],
}
