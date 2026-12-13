// Freight maths. This is deliberately plain code, not model reasoning:
// the model must never do these sums in its head.

export type Extra = {
  name: string;
  /** Rupees. `null` means "the transporter said there is a charge but not how much". */
  amount: number | null;
};

export type Quote = {
  transporter: string;
  basis: "per_kg" | "flat";
  /** ₹ per kg when basis is per_kg, ₹ total when flat. */
  rate: number;
  /** Minimum billable weight in kg (Om Logistics: 1000). */
  minChargeableKg?: number;
  /** Minimum rupee charge, if the transporter quotes one. */
  minChargeAmount?: number;
  extras?: Extra[];
  /** Quoted transit, calendar days. */
  transitDays?: { min: number; max: number };
};

export type PricedQuote = {
  transporter: string;
  chargeableKg: number | null;
  baseCost: number;
  /** Extras with a known amount. */
  knownExtras: number;
  /** Names of extras whose amount nobody has told us. */
  unknownExtras: string[];
  /** baseCost + knownExtras. If unknownExtras is non-empty this is a FLOOR, not a price. */
  knownTotal: number;
  firm: boolean;
  effectivePerKg: number;
  notes: string[];
};

export function priceQuote(q: Quote, actualKg: number): PricedQuote {
  if (actualKg <= 0) throw new Error("actualKg must be positive");
  const notes: string[] = [];
  let baseCost: number;
  let chargeableKg: number | null = null;

  if (q.basis === "per_kg") {
    chargeableKg = Math.max(actualKg, q.minChargeableKg ?? 0);
    if (chargeableKg > actualKg) {
      notes.push(
        `Minimum charge applies: billed on ${chargeableKg} kg although the load is ${actualKg} kg ` +
          `(you pay for ${chargeableKg - actualKg} kg that is not shipped).`,
      );
    }
    baseCost = chargeableKg * q.rate;
  } else {
    baseCost = q.rate;
    notes.push(`Flat rate: assumes the load is within what the flat rate was quoted for (${actualKg} kg).`);
  }

  if (q.minChargeAmount !== undefined && baseCost < q.minChargeAmount) {
    notes.push(`Rupee minimum of ₹${q.minChargeAmount} applies.`);
    baseCost = q.minChargeAmount;
  }

  let knownExtras = 0;
  const unknownExtras: string[] = [];
  for (const e of q.extras ?? []) {
    if (e.amount === null) unknownExtras.push(e.name);
    else knownExtras += e.amount;
  }
  const knownTotal = baseCost + knownExtras;
  if (unknownExtras.length) {
    notes.push(`"${unknownExtras.join('", "')}" is extra but the amount was not quoted, so ₹${knownTotal} is a minimum, not the price.`);
  }

  return {
    transporter: q.transporter,
    chargeableKg,
    baseCost: round2(baseCost),
    knownExtras: round2(knownExtras),
    unknownExtras,
    knownTotal: round2(knownTotal),
    firm: unknownExtras.length === 0,
    effectivePerKg: round2(knownTotal / actualKg),
    notes,
  };
}

export type Comparison = {
  actualKg: number;
  options: PricedQuote[];
  /** Cheapest option whose price is fully known. */
  cheapestFirm: string | null;
  /**
   * For each option with an unknown extra: the most that extra could be
   * before the option stops beating the cheapest firm price. This turns
   * "we don't know" into a concrete question for the transporter.
   */
  breakEven: { transporter: string; extraMustBeBelow: number }[];
  assumptions: string[];
};

export function compareQuotes(quotes: Quote[], actualKg: number): Comparison {
  const options = quotes.map((q) => priceQuote(q, actualKg)).sort((a, b) => a.knownTotal - b.knownTotal);
  const firm = options.filter((o) => o.firm);
  const cheapestFirm = firm.length ? firm[0].transporter : null;
  const firmPrice = firm.length ? firm[0].knownTotal : null;

  const breakEven: Comparison["breakEven"] = [];
  if (firmPrice !== null) {
    for (const o of options) {
      if (!o.firm && o.knownTotal < firmPrice) {
        breakEven.push({ transporter: o.transporter, extraMustBeBelow: round2(firmPrice - o.knownTotal) });
      }
    }
  }

  return {
    actualKg,
    options,
    cheapestFirm,
    breakEven,
    assumptions: [
      "All quotes are treated as excluding GST and loading/unloading unless stated.",
      "Transit time and damage history are NOT in these numbers; the cheapest quote is not always the best transporter.",
    ],
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
