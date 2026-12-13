export type InvoiceCharge = { name: string; amount: number; agreed: boolean | null };

export type Invoice = {
  invoiceNo: string;
  transporter: string;
  lrNo: string;
  amount: number;
  gstShown: boolean;
  charges?: InvoiceCharge[];
};

export type InvoiceFlag = {
  invoiceNo: string;
  severity: "high" | "medium" | "low";
  issue: string;
  askTransporter: string;
};

export function auditInvoices(invoices: Invoice[]): InvoiceFlag[] {
  const flags: InvoiceFlag[] = [];
  const byLr = new Map<string, Invoice[]>();
  for (const inv of invoices) {
    const key = `${inv.transporter.toLowerCase()}|${inv.lrNo.trim().toUpperCase()}`;
    byLr.set(key, [...(byLr.get(key) ?? []), inv]);
  }
  for (const group of byLr.values()) {
    if (group.length > 1) {
      for (const inv of group) {
        flags.push({
          invoiceNo: inv.invoiceNo,
          severity: "high",
          issue: `LR ${inv.lrNo} appears on ${group.length} invoices (${group.map((g) => g.invoiceNo).join(", ")}). Possible double billing.`,
          askTransporter: `Please confirm which invoice is valid for LR ${inv.lrNo} and cancel the other. Hold payment on both until then.`,
        });
      }
    }
  }
  for (const inv of invoices) {
    if (!inv.gstShown) {
      flags.push({
        invoiceNo: inv.invoiceNo,
        severity: "medium",
        issue: "GST not shown on the invoice.",
        askTransporter: "Please send a corrected invoice showing GST treatment and your GSTIN (needed for our records).",
      });
    }
    for (const c of inv.charges ?? []) {
      if (c.agreed !== true) {
        flags.push({
          invoiceNo: inv.invoiceNo,
          severity: c.agreed === false ? "high" : "medium",
          issue:
            c.agreed === false
              ? `"${c.name}" ₹${c.amount} was not agreed.`
              : `"${c.name}" ₹${c.amount}: nobody has confirmed this was agreed.`,
          askTransporter: `Please share the basis for "${c.name}" ₹${c.amount} on LR ${inv.lrNo} (date/time in and out, who authorised it). We will not pay it without that.`,
        });
      }
    }
  }
  return flags;
}
