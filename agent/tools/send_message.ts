import { defineTool } from "eve/tools";
import { always } from "eve/tools/approval";
import { z } from "zod";
import { today } from "../lib/dates.ts";
import { appendOutbox } from "../lib/store.ts";

// The one tool that reaches the outside world. Anything sent to a transporter or dealer
// speaks for the company, so every single call waits for Sunita to approve.
//
// In this build "sending" queues the message in data/outbox.json. Swapping this body for a
// Twilio/WhatsApp or Telegram channel call is the only change needed to deliver for real.
export default defineTool({
  description:
    "Send a message to a transporter, a dealer, or the owner. This ALWAYS pauses for Sunita's approval first, " +
    "so draft the final wording before calling it. Never call it to 'test' something. Include the shipment id.",
  inputSchema: z.object({
    audience: z.enum(["transporter", "dealer", "owner"]),
    to: z.string().describe("Recipient name, e.g. 'Ganesh Roadlines' or 'Hubballi dealer'."),
    shipmentId: z.string().optional(),
    reason: z.string().describe("One line for Sunita: why this message is going out."),
    body: z.string().min(10).describe("The exact message text. It goes out as written."),
  }),
  approval: {
    request: always(),
    prompt: ({ input }) => `Send to ${input.to} (${input.audience}) about ${input.shipmentId ?? "general"}?\n\n${input.body}`,
  },
  async execute({ audience, to, shipmentId, reason, body }) {
    const item = appendOutbox({ audience, to, shipmentId, reason, body }, today());
    return { queued: true, messageId: item.id, note: "Queued in the outbox after approval." };
  },
});
