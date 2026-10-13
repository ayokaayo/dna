import { z } from "zod"
import { defineContract } from "../define.ts"
import { FgColor, IconName, IconSize } from "../tokens.ts"

export const IconContract = defineContract({
  id: "dna.icon",
  name: "Icon",
  layer: "primitive",
  status: "stable",
  since: "0.1.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Renders one icon from the DNA icon set.",
    useWhen: ["decorating text", "status indicators"],
    avoidWhen: [{ case: "a clickable icon", use: "dna.button with iconStart and hideLabel" }],
  },
  props: z.object({
    name: IconName,
    size: IconSize.default("md"),
    color: FgColor.default("default"),
    label: z.string().min(1).optional().describe("Accessible label; omit for decorative icons"),
  }),
  // Icons are known before data arrives, so they draw for real.
  ghost: () => ({ kind: "frame" }),
  a11y: { role: "img", accessibleName: "optional", notes: ["Without a label the icon is hidden from assistive technology."] },
  examples: [
    { name: "Decorative", props: { name: "folder" } },
    { name: "Meaningful", props: { name: "alert-triangle", color: "warning", label: "Warning" } },
  ],
})
