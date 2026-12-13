import { addDays, diffDays, label } from "./dates.ts";

export type ClaimInput = {
  deliveredOn: string | null;
  /** Window in days as someone remembers it. */
  windowDays: number;
  windowSource: "written_contract" | "lr_terms" | "old_message_or_memory" | "unknown";
  today: string;
  lrHasDamageRemark: boolean;
  hasPhotos: boolean;
  hasDealerStatement: boolean;
  hasPackingPhotos: boolean;
};

export type ClaimAssessment = {
  status: "need_delivery_date" | "overdue" | "urgent" | "open";
  deadline: string | null;
  daysLeft: number | null;
  windowIsVerified: boolean;
  strength: "strong" | "moderate" | "weak";
  evidenceHave: string[];
  evidenceMissing: string[];
  advice: string[];
};

export function assessClaim(i: ClaimInput): ClaimAssessment {
  const windowIsVerified = i.windowSource === "written_contract" || i.windowSource === "lr_terms";
  const advice: string[] = [];

  let status: ClaimAssessment["status"] = "need_delivery_date";
  let deadline: string | null = null;
  let daysLeft: number | null = null;

  if (i.deliveredOn) {
    deadline = addDays(i.deliveredOn, i.windowDays);
    daysLeft = diffDays(i.today, deadline);
    status = daysLeft < 0 ? "overdue" : daysLeft <= 2 ? "urgent" : "open";
    advice.push(
      windowIsVerified
        ? `Deadline ${label(deadline)} (${i.windowDays} days from delivery, per ${i.windowSource.replace(/_/g, " ")}).`
        : `Working deadline ${label(deadline)}. The ${i.windowDays}-day window comes from ${i.windowSource.replace(/_/g, " ")} and is unverified, so plan as if it is real and ask the transporter to confirm their current terms in writing.`,
    );
    if (status === "overdue") {
      advice.push("The remembered window has passed. Still file: a late claim can be refused, a missing one cannot succeed. Say the delay honestly.");
    }
  } else {
    advice.push("Delivery date is unknown, so the deadline cannot be computed. Ask the dealer for the date on the delivery receipt.");
  }

  const evidenceHave: string[] = [];
  const evidenceMissing: string[] = [];
  const mark = (ok: boolean, text: string) => (ok ? evidenceHave : evidenceMissing).push(text);
  mark(i.hasPhotos, "Photos of the damaged goods");
  mark(i.hasDealerStatement, "Signed or written statement from the dealer (what arrived, when, condition of the packing)");
  mark(i.hasPackingPhotos, "Photos of the outer packing / carton as received");
  mark(i.lrHasDamageRemark, "Damage remark on the LR / delivery receipt");

  if (!i.lrHasDamageRemark) {
    advice.push(
      "No damage remark on the LR makes the claim weaker but does not end it. Push it with the dealer's dated photos and statement, ask the transporter whether the consignee accepted delivery 'in good condition', and request a joint inspection. Be factual: do not say the LR shows damage.",
    );
  }

  const strength: ClaimAssessment["strength"] = i.lrHasDamageRemark
    ? "strong"
    : i.hasPhotos && i.hasDealerStatement
      ? "moderate"
      : "weak";

  return { status, deadline, daysLeft, windowIsVerified, strength, evidenceHave, evidenceMissing, advice };
}
