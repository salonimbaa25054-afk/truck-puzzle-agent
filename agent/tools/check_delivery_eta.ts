import { defineTool } from "eve/tools";
import { z } from "zod";
import { label } from "../lib/dates.ts";
import { checkEta } from "../lib/transit.ts";
import { findShipment } from "../lib/store.ts";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD");

export default defineTool({
  description:
    "Count transit days and say whether a load can reach by a date: on_time, at_risk (best case only) or will_miss. " +
    "Returns earliest/latest arrival and wording that is safe to tell a dealer (never a promise). " +
    "For 'before Saturday', needBy is FRIDAY, the day before. Pass shipmentId to use stored departure, transit and needBy.",
  inputSchema: z.object({
    shipmentId: z.string().optional(),
    departDate: day.optional(),
    transitMin: z.number().int().positive().optional(),
    transitMax: z.number().int().positive().optional(),
    needBy: day.optional().describe("Last day the goods are still useful."),
  }),
  async execute(input) {
    const s = input.shipmentId ? findShipment(input.shipmentId) : undefined;
    if (input.shipmentId && !s) return { error: `No shipment matches "${input.shipmentId}".` };
    const departDate = input.departDate ?? s?.plannedDeparture ?? s?.dispatchedOn ?? undefined;
    const transitMin = input.transitMin ?? s?.transitDays?.min;
    const transitMax = input.transitMax ?? s?.transitDays?.max;
    const needBy = input.needBy ?? s?.needBy;
    const missing = [
      !departDate && "departDate",
      !transitMin && "transitMin",
      !transitMax && "transitMax",
      !needBy && "needBy",
    ].filter(Boolean);
    if (missing.length || !departDate || !transitMin || !transitMax || !needBy) {
      return { error: `Cannot count days, missing: ${missing.join(", ")}. Ask Sunita.` };
    }
    const eta = checkEta({ departDate, transitMin, transitMax, needBy });
    return {
      ...eta,
      readable: { earliest: label(eta.earliest), latest: label(eta.latest), needBy: label(eta.needBy) },
    };
  },
});
