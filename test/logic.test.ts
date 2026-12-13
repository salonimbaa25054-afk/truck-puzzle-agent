import test from "node:test";
import assert from "node:assert/strict";
import { compareQuotes } from "../agent/lib/freight.ts";
import { checkEta } from "../agent/lib/transit.ts";
import { assessClaim } from "../agent/lib/claims.ts";
import { auditInvoices } from "../agent/lib/invoices.ts";
import { buildBoard } from "../agent/lib/board.ts";
import { SEED } from "../agent/lib/seed.ts";
import { diffDays, label } from "../agent/lib/dates.ts";

const hyd = SEED.find((s) => s.id === "HYD-1")!;

test("Hyderabad: Om's 1-tonne minimum makes it ₹8,500, not ₹7,650", () => {
  const c = compareQuotes(hyd.quotes!, hyd.kg);
  const om = c.options.find((o) => o.transporter === "Om Logistics")!;
  assert.equal(om.chargeableKg, 1000);
  assert.equal(om.knownTotal, 8500);
});

test("Hyderabad: Ganesh is the cheapest FIRM quote at ₹8,100", () => {
  const c = compareQuotes(hyd.quotes!, hyd.kg);
  assert.equal(c.cheapestFirm, "Ganesh Roadlines");
  assert.equal(c.options.find((o) => o.transporter === "Ganesh Roadlines")!.knownTotal, 8100);
});

test("Hyderabad: Sai is only a floor of ₹7,800, and wins only if door delivery is under ₹300", () => {
  const c = compareQuotes(hyd.quotes!, hyd.kg);
  const sai = c.options.find((o) => o.transporter === "Sai Cargo")!;
  assert.equal(sai.firm, false);
  assert.deepEqual(sai.unknownExtras, ["door delivery"]);
  assert.equal(sai.knownTotal, 7800);
  assert.deepEqual(c.breakEven, [{ transporter: "Sai Cargo", extraMustBeBelow: 300 }]);
});

test("Rupee minimum charge applies to a tiny load", () => {
  const c = compareQuotes([{ transporter: "X", basis: "per_kg", rate: 5, minChargeAmount: 400 }], 35);
  assert.equal(c.options[0].knownTotal, 400);
});

test("Indore: leaving Wed 16 Dec, 3-4 days, needs Fri 18 Dec -> will miss", () => {
  const e = checkEta({ departDate: "2026-12-16", transitMin: 3, transitMax: 4, needBy: "2026-12-18" });
  assert.equal(e.earliest, "2026-12-19");
  assert.equal(e.latest, "2026-12-20");
  assert.equal(e.verdict, "will_miss");
  assert.match(e.safeToTellDealer, /will not be there/);
});

test("ETA: best case in time but slow case misses -> at_risk", () => {
  const e = checkEta({ departDate: "2026-12-16", transitMin: 2, transitMax: 4, needBy: "2026-12-18" });
  assert.equal(e.verdict, "at_risk");
});

test("Surat: delivery date unknown -> no invented deadline", () => {
  const c = SEED.find((s) => s.id === "SUR-1")!.claim!;
  const a = assessClaim({ ...c, today: "2026-12-14" });
  assert.equal(a.status, "need_delivery_date");
  assert.equal(a.deadline, null);
  assert.equal(a.windowIsVerified, false);
  assert.equal(a.strength, "weak"); // photos only: no dealer statement, no LR remark
});

test("Surat: no LR remark and no photos is weak; with photos+statement is moderate", () => {
  const base = { deliveredOn: "2026-12-12", windowDays: 7, windowSource: "old_message_or_memory" as const, today: "2026-12-14", lrHasDamageRemark: false, hasPackingPhotos: false };
  assert.equal(assessClaim({ ...base, hasPhotos: false, hasDealerStatement: false }).strength, "weak");
  assert.equal(assessClaim({ ...base, hasPhotos: true, hasDealerStatement: true }).strength, "moderate");
});

test("Claim deadline counts from delivery and flags urgency", () => {
  const a = assessClaim({ deliveredOn: "2026-12-10", windowDays: 7, windowSource: "lr_terms", today: "2026-12-14", lrHasDamageRemark: true, hasPhotos: true, hasDealerStatement: true, hasPackingPhotos: true });
  assert.equal(a.deadline, "2026-12-17");
  assert.equal(a.daysLeft, 3);
  assert.equal(a.status, "open");
  assert.equal(a.strength, "strong");
});

test("Invoices: duplicate LR, missing GST, unagreed detention", () => {
  const flags = auditInvoices([
    { invoiceNo: "A1", transporter: "Ganesh Roadlines", lrNo: "GR-100", amount: 5000, gstShown: true },
    { invoiceNo: "A2", transporter: "Ganesh Roadlines", lrNo: "gr-100", amount: 5000, gstShown: false },
    { invoiceNo: "B1", transporter: "Vijay Transport", lrNo: "VT-9", amount: 7000, gstShown: true, charges: [{ name: "detention", amount: 1500, agreed: null }] },
  ]);
  assert.equal(flags.filter((f) => f.issue.includes("appears on 2 invoices")).length, 2);
  assert.ok(flags.some((f) => f.invoiceNo === "A2" && f.issue.includes("GST")));
  assert.ok(flags.some((f) => f.invoiceNo === "B1" && f.issue.includes("detention")));
});

test("Board: Hubballi is 4 days overdue and ranks first; Belagavi has no invented price", () => {
  const rows = buildBoard(SEED, "2026-12-14");
  assert.equal(rows[0].id, "HUB-1");
  assert.ok(rows[0].flags.includes("overdue"));
  assert.match(rows[0].headline, /4 days past/);
  const bel = rows.find((r) => r.id === "BEL-1")!;
  assert.ok(bel.unknowns.some((u) => /guess/i.test(u)));
  const ind = rows.find((r) => r.id === "IND-1")!;
  assert.ok(ind.flags.includes("at_risk"));
});

test("Dates", () => {
  assert.equal(label("2026-12-14"), "Mon 14 Dec");
  assert.equal(diffDays("2026-12-10", "2026-12-14"), 4);
});
