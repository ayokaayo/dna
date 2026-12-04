import { z } from "zod"

/** A calendar date as JSON: yyyy-mm-dd, no time or zone. Renderers turn it into their own date type. */
export const IsoDate = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "A date is yyyy-mm-dd")
  .describe("A calendar date, yyyy-mm-dd")

/** A range of days, start and end included. */
export const IsoDateRange = z
  .object({ start: IsoDate, end: IsoDate })
  .strict()
  .refine((r) => r.start <= r.end, { message: "start must not be after end", path: ["end"] })
  .describe("A range of days, start and end included")
