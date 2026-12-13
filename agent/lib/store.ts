import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { SEED, type Shipment } from "./seed.ts";

// A deliberately boring JSON file. Swap these four functions for a Google Sheet or
// MCP connection later without touching any tool.
const DIR = () => process.env.DISPATCH_DATA_DIR ?? join(process.cwd(), "data");
const STORE = () => join(DIR(), "store.json");
const OUTBOX = () => join(DIR(), "outbox.json");

function readJson<T>(path: string, fallback: T): T {
  if (!existsSync(path)) return fallback;
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
}

export function loadShipments(): Shipment[] {
  const existing = readJson<Shipment[] | null>(STORE(), null);
  if (existing) return existing;
  writeJson(STORE(), SEED);
  return structuredClone(SEED);
}

export function saveShipments(all: Shipment[]): void {
  writeJson(STORE(), all);
}

export function findShipment(id: string): Shipment | undefined {
  const needle = id.trim().toLowerCase();
  return loadShipments().find(
    (s) => s.id.toLowerCase() === needle || s.destination.toLowerCase() === needle || s.lrNo?.toLowerCase() === needle,
  );
}

export type OutboxItem = {
  id: string;
  queuedAt: string;
  audience: "transporter" | "dealer" | "owner";
  to: string;
  shipmentId?: string;
  reason: string;
  body: string;
  status: "queued_for_sending";
};

export function appendOutbox(item: Omit<OutboxItem, "id" | "queuedAt" | "status">, queuedAt: string): OutboxItem {
  const all = readJson<OutboxItem[]>(OUTBOX(), []);
  const full: OutboxItem = { ...item, id: `MSG-${all.length + 1}`, queuedAt, status: "queued_for_sending" };
  writeJson(OUTBOX(), [...all, full]);
  return full;
}

export function readOutbox(): OutboxItem[] {
  return readJson<OutboxItem[]>(OUTBOX(), []);
}
