import { defineTool } from "eve/tools";
import { z } from "zod";
import { compareQuotes, type Quote } from "../lib/freight.ts";
import { quoteSchema } from "../lib/schemas.ts";
import { findShipment } from "../lib/store.ts";

export default defineTool({
  description:
    "Work out the real cost of each transporter quote for a load: chargeable weight, minimum charges, flat vs per-kg, " +
    "and extras. Extras with no stated amount are reported as unknown (the total is then only a floor) together with " +
    "the break-even: how high that extra can be before the quote stops being the cheapest. ALWAYS use this instead of " +
    "doing freight sums yourself. Pass shipmentId to use stored quotes, or pass actualKg and quotes directly.",
  inputSchema: z.object({
    shipmentId: z.string().optional().describe("Shipment id, destination or LR number, e.g. 'HYD-1' or 'Hyderabad'."),
    actualKg: z.number().positive().optional(),
    quotes: z.array(quoteSchema).optional(),
  }),
  async execute({ shipmentId, actualKg, quotes }) {
    const stored = shipmentId ? findShipment(shipmentId) : undefined;
    if (shipmentId && !stored) return { error: `No shipment matches "${shipmentId}".` };
    const kg = actualKg ?? stored?.kg;
    const list = (quotes ?? stored?.quotes ?? []) as Quote[];
    if (!kg) return { error: "Need the load weight in kg." };
    if (list.length === 0) {
      return { error: "No quotes on file. Ask Sunita for at least two quotes. Do not guess rates.", actualKg: kg };
    }
    return compareQuotes(list, kg);
  },
});
