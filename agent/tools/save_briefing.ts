import { defineTool } from "eve/tools";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { today } from "../lib/dates.ts";

export default defineTool({
  description:
    "Save the morning briefing for Sunita to read when she opens the dashboard or chat. Used by the scheduled " +
    "morning check, which has no person to talk to. Writes data/briefing.md. Sends nothing to anyone.",
  inputSchema: z.object({ markdown: z.string().min(10).describe("The briefing, short, most urgent first.") }),
  async execute({ markdown }) {
    const dir = process.env.DISPATCH_DATA_DIR ?? join(process.cwd(), "data");
    mkdirSync(dir, { recursive: true });
    const path = join(dir, "briefing.md");
    writeFileSync(path, `# Morning briefing, ${today()}\n\n${markdown}\n`);
    return { saved: true, file: "data/briefing.md" };
  },
});
