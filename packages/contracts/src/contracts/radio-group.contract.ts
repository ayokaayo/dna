import { z } from "zod"
import { defineContract } from "../define.ts"

const RadioOption = z
  .object({
    value: z.string().min(1).describe("Submitted and reported when this option is chosen"),
    label: z.string().min(1).max(80),
    description: z.string().optional().describe("Help text under this option"),
    isDisabled: z.boolean().default(false),
  })
  .strict()

export const RadioGroupContract = defineContract({
  id: "dna.radio-group",
  name: "RadioGroup",
  layer: "component",
  status: "experimental",
  since: "0.2.0",
  platforms: ["web", "native"],
  intent: {
    purpose: "Exactly one choice from a short list where every option should be visible at once. Radios are round on purpose: the shape is how people tell them from checkboxes.",
    useWhen: ["two to about six options the user should compare", "a choice with a sensible default"],
    avoidWhen: [
      { case: "any number of choices", use: "dna.checkbox" },
      { case: "a long list of options", use: "a select (not yet in DNA)" },
      { case: "a single on/off setting", use: "dna.switch" },
    ],
  },
  props: z
    .object({
      label: z.string().min(1).max(60).describe("The question the options answer; it names the group"),
      options: z.array(RadioOption).min(2).max(8),
      defaultValue: z.string().optional().describe("The value chosen at first. Leave unset only when no answer is a fair default"),
      orientation: z.enum(["vertical", "horizontal"]).default("vertical").describe("Horizontal only for two or three short options"),
      description: z.string().optional().describe("Help text under the group label"),
      errorMessage: z.string().optional().describe("Shown and announced when set; marks the group invalid"),
      name: z.string().optional(),
      isRequired: z.boolean().default(false),
      isDisabled: z.boolean().default(false),
    })
    .refine((p) => new Set(p.options.map((o) => o.value)).size === p.options.length, {
      message: "Option values must be unique",
      path: ["options"],
    })
    .refine((p) => p.defaultValue === undefined || p.options.some((o) => o.value === p.defaultValue), {
      message: "defaultValue must be one of the option values",
      path: ["defaultValue"],
    }),
  events: { change: { description: "Another option was chosen", payload: "string (the option's value)" } },
  a11y: {
    role: "radiogroup",
    accessibleName: "required",
    keyboard: { "Arrow keys": "move to and choose the next or previous option", Tab: "enter or leave the group" },
    notes: ["The group is one tab stop; arrows move the choice inside it."],
  },
  examples: [
    {
      name: "Visibility",
      props: {
        label: "Repository visibility",
        defaultValue: "private",
        options: [
          { value: "public", label: "Public", description: "Anyone on the internet can see it" },
          { value: "private", label: "Private", description: "Only people you invite" },
        ],
      },
    },
    {
      name: "Horizontal",
      props: {
        label: "Density",
        orientation: "horizontal",
        defaultValue: "comfortable",
        options: [
          { value: "compact", label: "Compact" },
          { value: "comfortable", label: "Comfortable" },
          { value: "spacious", label: "Spacious" },
        ],
      },
    },
    {
      name: "Invalid",
      props: {
        label: "Plan",
        isRequired: true,
        errorMessage: "Choose a plan to continue",
        options: [
          { value: "free", label: "Free" },
          { value: "team", label: "Team" },
          { value: "enterprise", label: "Enterprise", isDisabled: true },
        ],
      },
    },
  ],
})
