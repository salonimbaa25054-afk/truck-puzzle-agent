# The Truck Puzzle: a dispatch desk for Sunita

An eve agent that turns Sunita's diary and WhatsApp into a written record, does the freight maths she should not do on a phone, notices late loads before the dealer calls, and gets damage claims in on time. It drafts everything; **nothing leaves the company without her approval.**

## The idea

The brief's real problem is not "freight is complicated". It is that **nothing is written down**: a verbal quote, "Thursday tak", a 2023 message about a 7-day claim window. So the agent is built around three habits:

1. **Never guess.** Every number comes from code, and every gap is reported as a gap. A quote with an unknown extra is "at least ₹7,800", with the break-even and the exact question to ask. A claim with no delivery date gets no deadline, just a question.
2. **Write it down.** When Sunita says "Ganesh's office said Wednesday", the agent logs who said what and when. That log is the proof she did not have.
3. **Draft, never send.** The agent does the thinking and typing. Sunita does the approving.

## What it does

| Need | How | Brief's example |
|---|---|---|
| Real cost of each quote | `compare_quotes`: chargeable weight, minimums, flat vs per-kg, unknown extras, break-even | Hyderabad |
| Can it arrive in time? | `check_delivery_eta`: counts calendar days, says on time / at risk / will miss, gives wording safe for a dealer | Indore |
| Catch late loads | `dispatch_board` + morning schedule | Hubballi |
| Damage claims | `assess_claim`: deadline, verified or remembered window, evidence checklist, strength, what to do with no LR remark | Surat |
| Invoice checks | `audit_invoices`: duplicate LR, missing GST, unagreed charges | Last quarter's bills |
| Paper trail | `update_shipment` writes every stated fact to a log | all |
| Anything outbound | `send_message`, **approval always** | all |

Belagavi (35 kg, no quotes) is handled by *refusing to guess*: the agent says what to collect (courier rate, part-load minimum) and compares once she has them.

## Which eve features, and why

- **Tools** carry all the maths. A model must not do freight sums in its head, so it cannot.
- **Human-in-the-loop**: `send_message` uses `approval: always()` with a custom prompt that shows the exact text. Anything sent to a transporter or dealer reflects on the company, so every send waits for Sunita.
- **Schedules**: `morning-check` runs 08:30 IST, Mon to Sat, reads the board and writes `data/briefing.md`. It deliberately does not message anyone, because nobody is there to approve.
- **Skills**: `claims_and_chasing` holds wording and evidence checklists, loaded only when drafting a claim or a chaser.
- **Instructions** set the voice for Sunita vs a transporter (firm, specific) vs a dealer (calm, no invented dates) and the rules for when to act alone vs ask.

Not used, on purpose: channels, connections, subagents, memory, sandbox. Adding them would not make this better. See "Next steps" for where the first two would go.

## Judgement calls

- **Cheapest on paper is not the answer.** Om Logistics looks like ₹8.5/kg but the 1-tonne minimum makes it ₹8,500 for a 900 kg load. Sai Cargo's ₹7,800 is only a floor until door delivery is priced; it wins only if that is under ₹300.
- **"Before Saturday" means arrive by Friday.** Leaving Wed 16 Dec with "3 to 4 din", the earliest arrival is Sat 19 Dec. The agent says it will miss, and drafts honest wording for the dealer.
- **No LR damage remark weakens a claim, it does not end it.** The agent says to push it with dated photos and a dealer statement, ask for a joint inspection, and never claim the LR shows damage.
- **A remembered window is unverified.** The "7 days" is from a 2023 message, so the agent plans around it and asks the transporter to confirm in writing.
- **No verdict without history.** It will not call a transporter "bad" from one story, only from what the log shows.

## Run it

Needs **Node 24 or newer** (eve requires it).

```sh
npm install
cp .env.example .env.local   # optional: set AI_GATEWAY_API_KEY in it
npm run dev                  # opens the agent in the terminal
```

**Model access.** The agent uses an AI Gateway model (`openai/gpt-6-luna-fast`, set in `agent/agent.ts`). Any one of these works: an `AI_GATEWAY_API_KEY` in `.env.local`, or typing `/login` in the terminal UI that `npm run dev` opens (it appears on its own if no credentials are found). If you only have an OpenAI or Anthropic key, type `/model` in the same UI to pick a model for it. No Vercel project is needed to run locally.

Seed data from the brief loads automatically on first run into `data/store.json`; delete that file to reset. Set `DISPATCH_TODAY=2026-12-14` to start on the brief's Monday.

Try the schedule without waiting for 08:30 (dev server only):

```sh
curl -X POST http://localhost:2000/eve/v1/dev/schedules/morning-check
```

Check the maths, no model needed:

```sh
npm test         # 12 tests pinning Hyderabad, Indore, Surat, invoices and the board
npm run typecheck
```

### Environment variable names

| Name | Needed | Purpose |
|---|---|---|
| `AI_GATEWAY_API_KEY` | one of these three | Model access through AI Gateway |
| `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` | alternative | Model access with a direct provider key (pick the model with `/model`) |
| `DISPATCH_TODAY` | no | Pin today's date for repeatable demos (`YYYY-MM-DD`) |
| `DISPATCH_DATA_DIR` | no | Where records are kept; default `./data` |

## Example conversations

The numbers and dates below are the real output of the tools on the demo data. The agent's wording is representative; the model's exact phrasing will vary.

**1. Hyderabad, and what to ask**

> **Sunita:** Hyderabad 900 kg, which transporter?
>
> **Agent:** Ganesh Roadlines at **₹8,100** is the cheapest price that is actually firm. Om Logistics is **₹8,500**, not ₹7,650, because their 1-tonne minimum bills you for 1,000 kg. Sai Cargo shows ₹7,800 but door delivery is extra and nobody gave a number, so treat it as "at least ₹7,800". Sai only beats Ganesh if door delivery is **under ₹300**. Ask them that one question before you book. This is price only, I have no delay or damage history for any of the three.

**2. Hubballi, chasing before the dealer calls again**

> **Agent (morning briefing):** Hubballi, Ganesh Roadlines, LR GR-4471: **4 days past** the Thursday promise, nothing confirmed. Driver's phone is off. I have a chaser ready for your approval. I don't know the exact dispatch date, only "last week".
>
> **Sunita:** Send it.
>
> *[eve pauses: "Send to Ganesh Roadlines (transporter) about HUB-1?" with the full text. Sunita taps Approve. The message is queued.]*
>
> **Agent:** Queued. I've also drafted a note for the Hubballi dealer: it says we've asked for the vehicle location and will update by 5 pm, and gives no new date. Want me to send it?

**3. Surat claim, no LR remark**

> **Sunita:** Surat dealer wants a replacement. LR has no damage remark. Can we still claim?
>
> **Agent:** Yes, push it, but it's weaker. I can't give you a deadline yet: **when was it delivered?** The "7 days" is from a 2023 message, so I'm treating it as unverified and we'll ask Vijay to confirm their terms. You have photos; you still need the dealer's written statement and photos of the carton as received. Don't say the LR shows damage. Ask for a joint inspection instead. Tell me the delivery date and I'll draft the claim for your approval.
>
> **Sunita:** Delivered Friday 11th.
>
> **Agent:** Working deadline is **Fri 18 Dec**, 4 days left. Drafting now.

## Next steps (seen, not built)

- **Scorecard and the 18% rise**: the shipment log already records promises and outcomes; a weekly owner summary schedule could roll them up by transporter and route. It needs a few weeks of real log first.
- **Channels**: a WhatsApp (Twilio) or Telegram channel so Sunita forwards messages instead of typing. `send_message` is the only place that changes: swap the outbox write for a channel send.
- **Connections**: bookings in a Google Sheet, invoices from an inbox. The four functions in `agent/lib/store.ts` are the only storage touchpoints.
- **Dealer "where is my order?"**: read-only, needs a dealer-facing channel and its own approvals.

## Honest limits

- I could not run a live model conversation while building (the build sandbox could not reach the model gateway). The tools, schedule file, approval config and tests were run directly; the full agent loop needs a model key to try.
- The agent cannot see a truck. It records what transporters say and flags when a promise has passed. "Tracking" here means *noticing*, not live location.
- Quotes are treated as excluding GST and loading charges unless stated. This is shown with every comparison.
- Data is a local JSON file. Fine for a demo; on a read-only host, use `DISPATCH_DATA_DIR` or the connection route above.
