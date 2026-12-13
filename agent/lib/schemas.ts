import { z } from "zod";

export const quoteSchema = z.object({
  transporter: z.string(),
  basis: z.enum(["per_kg", "flat"]).describe("per_kg: rate is ₹ per kg. flat: rate is the total in ₹."),
  rate: z.number().positive(),
  minChargeableKg: z.number().positive().optional().describe("Minimum billable weight, e.g. 1000 for a '1 tonne minimum'."),
  minChargeAmount: z.number().positive().optional(),
  extras: z
    .array(
      z.object({
        name: z.string().describe("e.g. 'door delivery', 'loading', 'detention'"),
        amount: z.number().nonnegative().nullable().describe("₹ amount, or null when the transporter said 'extra' without a number."),
      }),
    )
    .optional(),
  transitDays: z.object({ min: z.number().int().positive(), max: z.number().int().positive() }).optional(),
});
