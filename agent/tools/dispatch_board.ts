import { defineTool } from "eve/tools";
import { z } from "zod";
import { buildBoard } from "../lib/board.ts";
import { today } from "../lib/dates.ts";
import { loadShipments } from "../lib/store.ts";

export default defineTool({
  description:
    "Show every open consignment with what is wrong or at risk today: overdue vs the transporter's promise, " +
    "at-risk deadlines, unbooked loads and open damage claims. Each row lists the facts that are NOT known. " +
    "Use this first for 'what needs attention?' and for the morning check. Read-only.",
  inputSchema: z.object({}),
  async execute() {
    const day = today();
    return { today: day, rows: buildBoard(loadShipments(), day) };
  },
});
