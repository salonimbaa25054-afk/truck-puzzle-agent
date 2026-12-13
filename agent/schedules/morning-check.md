---
cron: "30 8 * * 1-6"
timezone: "Asia/Kolkata"
---

It is the morning check. Nobody is watching this run, so do not ask questions and do not message anyone outside the company.

1. Call `dispatch_board`.
2. For every row flagged overdue, at_risk, claim_open or needs_booking, write one short briefing line: what is wrong, the single next action, and what is still unknown. Most urgent first. Skip rows with nothing to do.
3. For overdue loads, include a ready-to-approve chaser draft to the transporter in the briefing text. Do NOT call `send_message` here: nobody is present to approve it, so Sunita will approve it in chat.
4. Call `save_briefing` with the briefing. End with one line: how many things need her today.
