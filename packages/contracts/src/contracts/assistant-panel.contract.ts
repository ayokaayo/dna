import { z } from "zod"
import { defineContract } from "../define.ts"

export const AssistantPanelContract = defineContract({
  id: "dna.assistant-panel",
  name: "AssistantPanel",
  layer: "organism",
  status: "experimental",
  since: "0.7.0",
  platforms: ["web", "native"],
  // A panel with its own fill: icon-only tertiary buttons read as part of it.
  encloses: true,
  intent: {
    purpose:
      "An assistant that stays one press away on every screen: a bar with its name, a few actions and Close, over a Conversation. In an AppShell it docks at the end of the screen, under the top bar, whose Assistant button opens and closes it; below the expanded size class it opens over the screen as a sheet from the end edge.",
    useWhen: ["an app where people ask an agent about whatever screen they are on", "keeping a chat open beside the work it is about"],
    avoidWhen: [
      { case: "a screen whose whole job is the chat", use: "dna.conversation" },
      { case: "one answer inside a screen", use: "dna.message" },
    ],
  },
  props: z.object({
    title: z.string().min(1).max(32).default("Assistant").describe("Shown in the panel's bar and names its landmark"),
  }),
  events: {},
  slots: {
    default: { description: "The chat, or tabs switching between a conversation and manual controls for the same workspace", accepts: ["dna.conversation", "dna.tabs"], max: 1 },
    actions: { description: "Before Close in the bar, such as New chat or a menu", accepts: ["dna.button", "dna.menu"], max: 2 },
  },
  // The bar draws for real; the conversation inside loads as its own ghosts.
  ghost: () => ({ kind: "frame" }),
  a11y: {
    role: "complementary",
    accessibleName: "required",
    notes: [
      "The panel is a complementary landmark named by its title. Docked, it leaves focus where it is when it opens; as a sheet it is a modal dialog, Escape closes it and focus returns to the Assistant button.",
    ],
  },
  examples: [
    {
      name: "Panel",
      props: { title: "Ask DNA" },
      slots: {
        actions: [{ type: "Button", props: { label: "New chat", hideLabel: true, iconStart: "plus", variant: "tertiary" } }],
        default: [
          {
            type: "Conversation",
            props: { label: "Chat with DNA" },
            slots: {
              default: [
                { type: "Message", props: { role: "user", text: "What is on this screen?" } },
                { type: "Message", props: { role: "assistant", author: "DNA", text: "A page header, four metrics and the activity list." } },
              ],
              composer: [{ type: "PromptInput", props: {} }],
            },
          },
        ],
      },
    },
  ],
})
