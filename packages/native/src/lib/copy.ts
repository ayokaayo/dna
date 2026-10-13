import { useEffect, useState } from "react"

/** How long a copy button says Copied, as on @dna/web. */
const COPIED_MS = 2000

/**
 * Remembers a copy for a moment, so the button can say Copied. React Native has no clipboard of its own, so the
 * app writes it in the component's onCopy (such as with expo-clipboard).
 */
export function useCopied(): [boolean, () => void] {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(t)
  }, [copied])
  return [copied, () => setCopied(true)]
}
