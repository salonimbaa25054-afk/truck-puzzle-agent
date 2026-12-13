import { defineTool } from "eve/tools";
import { z } from "zod";
import { today } from "../lib/dates.ts";
import { quoteSchema } from "../lib/schemas.ts";
import { loadShipments, saveShipments } from "../lib/store.ts";
import type { Shipment } from "../lib/seed.ts";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD");

export default defineTool({
  description:
    "Record a fact Sunita told you on a shipment (booking, LR number, promised date, delivery date, new quote, " +
    "claim evidence). Internal bookkeeping only: it sends nothing to anyone. Always add a short `logNote` saying " +
    "what was said and by whom, so there is a paper trail. Only record what was actually stated; never fill gaps.",
  inputSchema: z.object({
    shipmentId: z.string().describe("Shipment id or destination, e.g. 'HUB-1' or 'Hubballi'."),
    logNote: z.string().min(3).describe("What happened, in one line. E.g. \"Ganesh's office said 'Wednesday' on phone\"."),
    transporter: z.string().optional(),
    lrNo: z.string().optional(),
    status: z.enum(["unbooked", "planned", "in_transit", "delivered"]).optional(),
    dispatchedOn: day.optional(),
    plannedDeparture: day.optional(),
    promisedBy: day.optional(),
    needBy: day.optional(),
    transitDays: z.object({ min: z.number().int().positive(), max: z.number().int().positive() }).optional(),
    addQuote: quoteSchema.optional().describe("Add or replace a quote (matched by transporter name)."),
    claim: z
      .object({
        deliveredOn: day.nullable().optional(),
        windowDays: z.number().int().positive().optional(),
        windowSource: z.enum(["written_contract", "lr_terms", "old_message_or_memory", "unknown"]).optional(),
        lrHasDamageRemark: z.boolean().optional(),
        hasPhotos: z.boolean().optional(),
        hasDealerStatement: z.boolean().optional(),
        hasPackingPhotos: z.boolean().optional(),
      })
      .optional(),
  }),
  async execute({ shipmentId, logNote, addQuote, claim, ...fields }) {
    const all = loadShipments();
    const needle = shipmentId.trim().toLowerCase();
    const s = all.find((x) => x.id.toLowerCase() === needle || x.destination.toLowerCase() === needle);
    if (!s) return { error: `No shipment matches "${shipmentId}".` };

    for (const [k, v] of Object.entries(fields)) {
      if (v !== undefined) (s as Record<string, unknown>)[k] = v;
    }
    if (addQuote) {
      const rest = (s.quotes ?? []).filter((q) => q.transporter.toLowerCase() !== addQuote.transporter.toLowerCase());
      s.quotes = [...rest, addQuote];
    }
    if (claim && s.claim) {
      for (const [k, v] of Object.entries(claim)) {
        if (v !== undefined) (s.claim as Record<string, unknown>)[k] = v;
      }
    }
    s.log.push({ at: today(), text: logNote });
    saveShipments(all);
    const summary: Pick<Shipment, "id" | "destination" | "status" | "transporter" | "lrNo"> = {
      id: s.id,
      destination: s.destination,
      status: s.status,
      transporter: s.transporter,
      lrNo: s.lrNo,
    };
    return { saved: true, shipment: summary };
  },
});
