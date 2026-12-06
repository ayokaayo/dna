import { Linking } from "react-native"

const hasScheme = (href: string) => /^[a-z][a-z0-9+.-]*:/i.test(href)

/** Follows an href: an app's own handler wins; an address with a scheme opens with the system. */
export function follow(href: string | undefined, onPress?: () => void) {
  if (onPress) onPress()
  else if (href && hasScheme(href)) void Linking.openURL(href)
}
