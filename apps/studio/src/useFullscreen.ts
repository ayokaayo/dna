import { useEffect, useRef, useState } from "react"
export function useFullscreen(onError: (message: string) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const [full, setFull] = useState(false)
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === ref.current)
    document.addEventListener("fullscreenchange", sync)
    return () => document.removeEventListener("fullscreenchange", sync)
  }, [])
  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (ref.current?.requestFullscreen) await ref.current.requestFullscreen()
      else onError("Fullscreen is unavailable in this browser. Collapse the sidebar and close the tools for more room.")
    } catch { onError("Fullscreen could not open. You can still use the canvas in this window.") }
  }
  return { ref, full, toggle }
}
