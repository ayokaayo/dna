import { useEffect, useState } from "react"

/** How long a copy button says Copied. */
const COPIED_MS = 2000

/**
 * Copies text to the clipboard and remembers that it did for a moment, so the button can say Copied. A blocked
 * clipboard (no permission, an insecure page) fails quietly; the app's own handler still runs.
 */
export function useCopy(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(t)
  }, [copied])
  return [
    copied,
    (text) => {
      try {
        void navigator.clipboard?.writeText(text).catch(() => {})
      } catch {
        // No clipboard here.
      }
      setCopied(true)
    },
  ]
}
