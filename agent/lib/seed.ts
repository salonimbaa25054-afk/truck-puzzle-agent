import type { Quote } from "./freight.ts";

export type Shipment = {
  id: string;
  goods: string;
  kg: number;
  destination: string;
  dealer: string;
  status: "unbooked" | "planned" | "in_transit" | "delivered";
  transporter?: string;
  lrNo?: string;
  dispatchedOn?: string | null;
  plannedDeparture?: string;
  /** Last day the transporter promised delivery by. */
  promisedBy?: string;
  transitDays?: { min: number; max: number };
  /** Last useful day for the dealer. */
  needBy?: string;
  quotes?: Quote[];
  claim?: {
    deliveredOn: string | null;
    windowDays: number;
    windowSource: "written_contract" | "lr_terms" | "old_message_or_memory" | "unknown";
    lrHasDamageRemark: boolean;
    hasPhotos: boolean;
    hasDealerStatement: boolean;
    hasPackingPhotos: boolean;
    damage: string;
  };
  notes: string[];
  log: { at: string; text: string }[];
};

/** The brief's dispatch board. All names and numbers are fictional. "Today" is Monday 14 Dec 2026. */
export const DEMO_TODAY = "2026-12-14";

export const SEED: Shipment[] = [
  {
    id: "HUB-1",
    goods: "18 pumps",
    kg: 640,
    destination: "Hubballi",
    dealer: "Hubballi dealer",
    status: "in_transit",
    transporter: "Ganesh Roadlines",
    lrNo: "GR-4471",
    dispatchedOn: null, // brief says "booked last week", exact day unknown
    promisedBy: "2026-12-10", // "Thursday tak pahunch jayega"
    notes: ["Driver's phone is switched off.", "Dealer has already called to complain."],
    log: [{ at: "2026-12-14", text: "Dealer reported goods not received. Promised 'Thursday tak' (Thu 10 Dec)." }],
  },
  {
    id: "SUR-1",
    goods: "6 motors",
    kg: 210,
    destination: "Surat",
    dealer: "Surat dealer",
    status: "delivered",
    transporter: "Vijay Transport",
    notes: ["Dealer wants a replacement."],
    claim: {
      deliveredOn: null, // not in the brief: the agent must ask
      windowDays: 7,
      windowSource: "old_message_or_memory", // "7 days", per a message from 2023
      lrHasDamageRemark: false,
      hasPhotos: true,
      hasDealerStatement: false,
      hasPackingPhotos: false,
      damage: "2 cracked housings",
    },
    log: [{ at: "2026-12-14", text: "Dealer sent photos of 2 cracked housings. LR has no damage remark." }],
  },
  {
    id: "HYD-1",
    goods: "25 pumps",
    kg: 900,
    destination: "Hyderabad",
    dealer: "Hyderabad dealer",
    status: "unbooked",
    notes: [],
    quotes: [
      { transporter: "Ganesh Roadlines", basis: "per_kg", rate: 9 },
      { transporter: "Sai Cargo", basis: "flat", rate: 7800, extras: [{ name: "door delivery", amount: null }] },
      { transporter: "Om Logistics", basis: "per_kg", rate: 8.5, minChargeableKg: 1000 },
    ],
    log: [],
  },
  {
    id: "IND-1",
    goods: "12 motors",
    kg: 480,
    destination: "Indore",
    dealer: "Indore dealer",
    status: "planned",
    transporter: "Sai Cargo",
    plannedDeparture: "2026-12-16", // Wednesday
    transitDays: { min: 3, max: 4 }, // "3-4 din"
    needBy: "2026-12-18", // "before Saturday sale" -> Friday at the latest
    notes: ["Only Sai Cargo goes this route this week.", "Dealer sale is Saturday 19 Dec."],
    log: [],
  },
  {
    id: "BEL-1",
    goods: "Spares box",
    kg: 35,
    destination: "Belagavi",
    dealer: "Belagavi dealer",
    status: "unbooked",
    notes: ["Nobody has quoted. Sunita thinks a courier may be cheaper."],
    quotes: [],
    log: [],
  },
];
