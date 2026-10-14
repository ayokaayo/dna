import { z } from "zod"
import { defineContract } from "../define.ts"

export const AppShellContract = defineContract({
  id: "dna.app-shell",
  name: "AppShell",
  layer: "ecosystem",
  status: "experimental",
  since: "0.5.0",
  platforms: ["web", "native"],
  intent: {
    purpose:
      "The frame every screen of an app lives in. Beside (Cloudflare's arrangement): the sidebar runs the full height and the top bar sits beside it, their lines meeting; collapsing the sidebar slides the top bar and the screen with it. Across: the top bar spans the top and the sidebar sits under it. Below the expanded size class the sidebar leaves the page and opens as a drawer from a Menu button in the top bar. The shell fills its parent's height; the screen scrolls on its own.",
    useWhen: ["the outermost layout of an app", "showing a screen as it sits in the product"],
    avoidWhen: [{ case: "a page inside the content area", use: "dna.page-header" }],
  },
  props: z.object({
    contentLabel: z.string().min(1).max(40).default("Content").describe("Names the main landmark for screen readers"),
    layout: z.enum(["beside", "across"]).default("beside").describe("beside: the sidebar runs the full height and the top bar sits beside it. across: the top bar spans the top"),
    inset: z
      .enum(["padded", "none"])
      .default("padded")
      .describe("padded: the screen sits in a margin (space.lg). none: the screen runs to the edges, for a screen that scrolls and pads itself, like a Conversation"),
    assistantOpen: z.boolean().default(false).describe("Whether the assistant panel starts open beside the screen. Narrow screens start it closed, since there it would cover the screen; the top bar's Assistant button opens and closes it"),
  }),
  slots: {
    header: { description: "The top bar", accepts: ["dna.top-nav"], max: 1 },
    sidebar: { description: "The side navigation; a drawer on narrow screens", accepts: ["dna.sidebar"], max: 1 },
    default: { description: "The screen", accepts: "any" },
    assistant: { description: "Docked at the end of the screen, under the top bar; a sheet on narrow screens", accepts: ["dna.assistant-panel"], max: 1 },
  },
  // The frame is structure; only the screen inside it loads.
  ghost: () => ({ kind: "frame" }),
  a11y: {
    role: "main",
    accessibleName: "none",
    notes: [
      "The screen sits in the main landmark. On narrow screens the drawer is a modal dialog named Navigation; Escape closes it and focus returns to the Menu button.",
      "With an assistant, the top bar gains an Assistant toggle button; pressed means the panel is open.",
    ],
  },
  examples: [
    {
      name: "Shell",
      props: {},
      slots: {
        header: [{ type: "TopNav", props: { brand: { name: "Northwind", href: "#home" } }, slots: { actions: [{ type: "Avatar", props: { name: "Miguel Ferreira", size: "sm" } }] } }],
        sidebar: [
          {
            type: "Sidebar",
            props: {
              current: "home",
              groups: [{ items: [{ id: "home", label: "Home", icon: "home", href: "#home" }, { id: "projects", label: "Projects", icon: "folder", href: "#projects" }] }],
            },
          },
        ],
        default: [{ type: "Text", props: {}, slots: { default: "The screen goes here." } }],
      },
    },
    {
      name: "Edge to edge",
      props: { inset: "none" },
      slots: {
        header: [{ type: "TopNav", props: { title: "Assistant" } }],
        default: [{ type: "Conversation", props: { label: "Conversation" } }],
      },
    },
  ],
})
