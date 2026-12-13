import { diffDays, label } from "./dates.ts";
import type { Shipment } from "./seed.ts";
import { checkEta } from "./transit.ts";

export type BoardRow = {
  id: string;
  destination: string;
  goods: string;
  transporter: string | null;
  status: Shipment["status"];
  flags: ("overdue" | "at_risk" | "needs_booking" | "claim_open" | "missing_info")[];
  headline: string;
  suggestedAction: string;
  /** What is not known. The agent must say so instead of filling the gap. */
  unknowns: string[];
};

export function buildBoard(all: Shipment[], today: string): BoardRow[] {
  return all.map((s) => rowFor(s, today)).sort((a, b) => weight(b) - weight(a));
}

function weight(r: BoardRow): number {
  if (r.flags.includes("overdue")) return 4;
  if (r.flags.includes("claim_open")) return 3;
  if (r.flags.includes("at_risk")) return 3;
  if (r.flags.includes("needs_booking")) return 2;
  return 1;
}

function rowFor(s: Shipment, today: string): BoardRow {
  const base = {
    id: s.id,
    destination: s.destination,
    goods: `${s.goods}, ${s.kg} kg`,
    transporter: s.transporter ?? null,
    status: s.status,
  };
  const flags: BoardRow["flags"] = [];
  const unknowns: string[] = [];
  let headline = "On track.";
  let suggestedAction = "Nothing needed today.";

  if (s.status === "in_transit" && s.promisedBy) {
    const late = diffDays(s.promisedBy, today);
    if (late > 0) {
      flags.push("overdue");
      headline = `${late} day${late === 1 ? "" : "s"} past the promise (${label(s.promisedBy)}). No delivery confirmed.`;
      suggestedAction = `Chase ${s.transporter ?? "the transporter"} with LR ${s.lrNo ?? "(no LR on file)"} and ask for the vehicle number, last location and a firm date. Update the dealer honestly.`;
      if (!s.dispatchedOn) unknowns.push("Exact dispatch date (only 'last week' is on record).");
    } else if (late === 0) {
      flags.push("at_risk");
      headline = `Promised for today (${label(s.promisedBy)}).`;
      suggestedAction = "Ask for a status this afternoon so you know before the dealer does.";
    } else {
      headline = `Due ${label(s.promisedBy)}.`;
    }
  }

  if (s.status === "planned" && s.plannedDeparture && s.transitDays && s.needBy) {
    const eta = checkEta({
      departDate: s.plannedDeparture,
      transitMin: s.transitDays.min,
      transitMax: s.transitDays.max,
      needBy: s.needBy,
    });
    if (eta.verdict !== "on_time") {
      flags.push("at_risk");
      headline = eta.explanation;
      suggestedAction =
        eta.verdict === "will_miss"
          ? "Tell the dealer now that it will not be there for the sale. Ask whether a later arrival is still useful."
          : "Do not promise the sale date. Share the range with the dealer and ask whether to still dispatch.";
    } else {
      headline = eta.explanation;
    }
  }

  if (s.status === "unbooked") {
    flags.push("needs_booking");
    if (s.quotes && s.quotes.length >= 2) {
      headline = `${s.quotes.length} quotes in, not booked.`;
      suggestedAction = "Compare the real landed cost, resolve any unknown extras, then book.";
    } else {
      headline = "No quotes yet.";
      suggestedAction = "Collect at least two quotes (a courier too for small loads) before booking.";
      unknowns.push("No rates at all. Do not guess a price.");
    }
  }

  if (s.claim) {
    flags.push("claim_open");
    headline = `Damage reported: ${s.claim.damage}.`;
    suggestedAction = "Run the claim check, collect missing evidence, and draft the claim for approval.";
    if (!s.claim.deliveredOn) {
      flags.push("missing_info");
      unknowns.push("Delivery date (needed for the claim deadline).");
    }
    if (s.claim.windowSource === "old_message_or_memory") {
      unknowns.push(`Claim window of ${s.claim.windowDays} days comes from an old message, not the transporter's current terms.`);
    }
  }

  return { ...base, flags, headline, suggestedAction, unknowns };
}

