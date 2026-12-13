import { defineTool } from "eve/tools";
import { z } from "zod";
import { today } from "../lib/dates.ts";
import { assessClaim } from "../lib/claims.ts";
import { findShipment } from "../lib/store.ts";

export default defineTool({
  description:
    "Assess a damage claim: deadline and days left, whether the remembered claim window is verified, which evidence " +
    "exists vs is missing, how strong the claim is, and what to do when the LR has no damage remark. " +
    "If the delivery date is unknown it says so instead of guessing a deadline. Any field you pass overrides the stored value " +
    "(use this when Sunita gives new facts, then also call update_shipment to save them).",
  inputSchema: z.object({
    shipmentId: z.string().describe("e.g. 'SUR-1' or 'Surat'"),
    deliveredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    windowDays: z.number().int().positive().optional(),
    windowSource: z.enum(["written_contract", "lr_terms", "old_message_or_memory", "unknown"]).optional(),
    lrHasDamageRemark: z.boolean().optional(),
    hasPhotos: z.boolean().optional(),
    hasDealerStatement: z.boolean().optional(),
    hasPackingPhotos: z.boolean().optional(),
  }),
  async execute({ shipmentId, ...o }) {
    const s = findShipment(shipmentId);
    if (!s?.claim) return { error: `No open damage claim on "${shipmentId}".` };
    const c = s.claim;
    const assessment = assessClaim({
      deliveredOn: o.deliveredOn ?? c.deliveredOn,
      windowDays: o.windowDays ?? c.windowDays,
      windowSource: o.windowSource ?? c.windowSource,
      today: today(),
      lrHasDamageRemark: o.lrHasDamageRemark ?? c.lrHasDamageRemark,
      hasPhotos: o.hasPhotos ?? c.hasPhotos,
      hasDealerStatement: o.hasDealerStatement ?? c.hasDealerStatement,
      hasPackingPhotos: o.hasPackingPhotos ?? c.hasPackingPhotos,
    });
    return { shipment: { id: s.id, destination: s.destination, transporter: s.transporter, goods: s.goods, damage: c.damage }, ...assessment };
  },
});
