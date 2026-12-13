import { addDays, diffDays, label, weekday } from "./dates.ts";

export type EtaVerdict = "on_time" | "at_risk" | "will_miss";

export type Eta = {
  departDate: string;
  earliest: string;
  latest: string;
  needBy: string;
  verdict: EtaVerdict;
  explanation: string;
  /** Plain facts the model can turn into a dealer message. Never promises a date. */
  safeToTellDealer: string;
};

/**
 * Count transit in calendar days from the departure date.
 * `needBy` is the last day the goods are useful (the day BEFORE the sale for "before Saturday").
 */
export function checkEta(args: {
  departDate: string;
  transitMin: number;
  transitMax: number;
  needBy: string;
}): Eta {
  const earliest = addDays(args.departDate, args.transitMin);
  const latest = addDays(args.departDate, args.transitMax);
  const slackBest = diffDays(earliest, args.needBy); // >=0 means best case is in time
  const slackWorst = diffDays(latest, args.needBy);

  let verdict: EtaVerdict;
  if (slackWorst >= 0) verdict = "on_time";
  else if (slackBest >= 0) verdict = "at_risk";
  else verdict = "will_miss";

  const range = `${label(earliest)} to ${label(latest)}`;
  const explanation =
    verdict === "on_time"
      ? `Leaves ${label(args.departDate)}; even the slow case (${label(latest)}) is by ${label(args.needBy)}.`
      : verdict === "at_risk"
        ? `Leaves ${label(args.departDate)}; arrival ${range}. The best case makes ${label(args.needBy)}, the slow case does not.`
        : `Leaves ${label(args.departDate)}; arrival ${range}. Even the best case is after ${label(args.needBy)}.`;

  const sundayNote =
    weekday(earliest) === "Sun" || weekday(latest) === "Sun"
      ? " Part-load deliveries on a Sunday are unreliable; treat Sunday arrival as Monday."
      : "";

  const safe =
    verdict === "on_time"
      ? `Dispatching ${label(args.departDate)}; expected by ${label(latest)}. Transporter's estimate, not a guarantee.`
      : verdict === "at_risk"
        ? `Dispatching ${label(args.departDate)}; the transporter says ${args.transitMin}-${args.transitMax} days, so arrival is ${range}. Please do not plan the sale around it.`
        : `Dispatching ${label(args.departDate)}; arrival is ${range}, which is after ${label(args.needBy)}. It will not be there in time for the sale.`;

  return {
    departDate: args.departDate,
    earliest,
    latest,
    needBy: args.needBy,
    verdict,
    explanation: explanation + sundayNote,
    safeToTellDealer: safe,
  };
}
