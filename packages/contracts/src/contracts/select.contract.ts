import { z } from "zod"
import { defineContract } from "../define.ts"
import { fieldGhost } from "../ghost.ts"
import { ControlSize, FieldMessage, Tone } from "../tokens.ts"

const Option = z
  .object({
    value: z.string().min(1),
    label: z.string().min(1).max(40),
    tone: Tone.optional().describe("Shows a status dot in this tone before the label, in the list and on the trigger"),
  })
  .strict()

export const SelectContract = defineContract({
  id: "dna.select",
  name: "Select",
  layer: "molecule",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Picks one value from a list. A field-style box that opens a list under it on web and a sheet from the bottom on mobile, on the overlay preset.",
    useWhen: ["choosing one of about 5 to 15 known options", "a compact filter or status picker in a toolbar"],
    avoidWhen: [
      { case: "free text", use: "dna.text-field" },
      { case: "two to six options that should all stay visible", use: "dna.radio-group" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(40).describe("Always required; it is the accessible name"),
      hideLabel: z.boolean().default(false).describe("Hide the visible label, as in a toolbar chip; it stays the accessible name"),
      options: z.array(Option).min(1).max(50),
      defaultValue: z.string().optional(),
      placeholder: z.string().max(40).default("Select"),
      description: z.string().optional().describe("Help text under the field"),
      message: FieldMessage.optional(),
      name: z.string().optional(),
      size: ControlSize.extract(["sm", "md"]).default("md"),
      isRequired: z.boolean().default(false),
      isDisabled: z.boolean().default(false),
    })
    .refine((p) => p.defaultValue === undefined || p.options.some((o) => o.value === p.defaultValue), {
      message: "defaultValue must be one of the option values",
      path: ["defaultValue"],
    })
    .refine((p) => new Set(p.options.map((o) => o.value)).size === p.options.length, {
      message: "Option values must be unique",
      path: ["options"],
    })
    .refine((p) => !(p.hideLabel && (p.description || p.message)), {
      message: "A hidden label leaves help text and messages without context; show the label or drop them",
      path: ["hideLabel"],
    }),
  events: { change: { description: "The user picked an option", payload: "string (the option value)" } },
  ghost: (p) => fieldGhost({ label: !p.hideLabel, height: { control: p.size } }),
  a11y: {
    role: "button",
    accessibleName: "required",
    keyboard: { "Enter/Space/ArrowDown": "open", "Arrow keys": "move", Enter: "pick", Escape: "close" },
    notes: ["The trigger announces the label and the current value. Tone dots are decorative: the option label carries the meaning."],
  },
  examples: [
    {
      name: "Field",
      props: {
        label: "Region",
        defaultValue: "eu",
        description: "Where your data is stored",
        options: [
          { value: "eu", label: "Europe" },
          { value: "us", label: "United States" },
          { value: "ap", label: "Asia Pacific" },
        ],
      },
    },
    {
      name: "Placeholder",
      props: {
        label: "Assignee",
        placeholder: "Choose someone",
        options: [
          { value: "vinna", label: "Vinna Garciano" },
          { value: "miguel", label: "Miguel Ferreira" },
          { value: "bruno", label: "Bruno Costa" },
          { value: "horatiu", label: "Horatiu Caprar" },
          { value: "oviviu", label: "Oviviu Stan" },
          { value: "mihai-c", label: "Mihai Craciunescu" },
          { value: "raul", label: "Raul Ianosiga" },
          { value: "mihai-j", label: "Mihai Jurumoni" },
          { value: "robert", label: "Robert Simofi" },
        ],
      },
    },
    {
      name: "Invalid",
      props: {
        label: "Plan",
        isRequired: true,
        message: { tone: "error", text: "Choose a plan to continue" },
        options: [
          { value: "free", label: "Free" },
          { value: "team", label: "Team" },
        ],
      },
    },
    {
      name: "Toolbar chip with status",
      description: "The CI picker from the PR bar: no visible label, small, and each option carries a status tone.",
      props: {
        label: "CI",
        hideLabel: true,
        size: "sm",
        defaultValue: "ci",
        options: [
          { value: "ci", label: "CI", tone: "warning" },
          { value: "lint", label: "Lint", tone: "success" },
          { value: "e2e", label: "E2E", tone: "danger" },
        ],
      },
    },
  ],
})
