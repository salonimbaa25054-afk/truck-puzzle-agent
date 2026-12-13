import { defineTool } from "eve/tools";
import { z } from "zod";
import { auditInvoices } from "../lib/invoices.ts";

export default defineTool({
  description:
    "Check a batch of freight invoices (typed or pasted by Sunita) for duplicate LR numbers on the same transporter, " +
    "missing GST, and charges nobody confirmed (e.g. detention ₹1,500). Returns flags with what to ask the transporter. " +
    "Use agreed: null when Sunita does not remember agreeing to a charge. Do not invent invoices.",
  inputSchema: z.object({
    invoices: z.array(
      z.object({
        invoiceNo: z.string(),
        transporter: z.string(),
        lrNo: z.string(),
        amount: z.number(),
        gstShown: z.boolean(),
        charges: z
          .array(z.object({ name: z.string(), amount: z.number(), agreed: z.boolean().nullable() }))
          .optional(),
      }),
    ),
  }),
  async execute({ invoices }) {
    const flags = auditInvoices(invoices);
    return { checked: invoices.length, flagCount: flags.length, flags };
  },
});
