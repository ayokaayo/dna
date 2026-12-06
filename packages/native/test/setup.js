/** expo-blur needs Expo's native runtime; under jest a View with the same props stands in. */
jest.mock("expo-blur", () => {
  const { createElement } = require("react")
  const { View } = require("react-native")
  return { BlurView: (props) => createElement(View, props) }
})
