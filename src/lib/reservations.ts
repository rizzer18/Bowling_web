import fs from "fs";
import os from "os";
import path from "path";
import seedReservations from "@/data/reservations.json";

export interface StoredReservation {
  id: string;
  date: string; // YYYY-MM-DD
  tema: string;
  slots: string[]; // e.g. ["18:00", "19:00"]
  createdAt: string;
}

export const ALL_DAILY_SLOTS = [
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
] as const;

const REDIS_KEY = "bowling_sv:reservations:v2";
const TMP_FILE_PATH = path.join(os.tmpdir(), "bowling-sv-reservations-v2.json");
const DEV_FILE_PATH = path.join(process.cwd(), "src", "data", "reservations.json");

declare global {
  // Shared across warm invocations of the same Vercel Serverless Function
  var __bowlingReservationsCacheV2: StoredReservation[] | undefined;
}

function getKvConfig(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
  if (url && token) {
    return { url: url.replace(/\/$/, ""), token };
  }
  return null;
}

async function readFromKv(kv: {
  url: string;
  token: string;
}): Promise<StoredReservation[] | null> {
  try {
    const res = await fetch(`${kv.url}/get/${encodeURIComponent(REDIS_KEY)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${kv.token}`,
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { result?: string | null };
    if (!body.result) {
      // First run on fresh KV database: initialize with bundled seed data
      const initial = seedReservations as unknown as StoredReservation[];
      await writeToKv(kv, initial);
      return initial;
    }
    const parsed = JSON.parse(body.result);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function writeToKv(
  kv: { url: string; token: string },
  data: StoredReservation[]
): Promise<boolean> {
  try {
    const res = await fetch(`${kv.url}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${kv.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["SET", REDIS_KEY, JSON.stringify(data)]),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function readStoredReservations(): Promise<StoredReservation[]> {
  // 1. Primary: Vercel KV / Upstash Redis (persistent across all Vercel instances & cold starts)
  const kv = getKvConfig();
  if (kv) {
    const kvData = await readFromKv(kv);
    if (kvData) {
      globalThis.__bowlingReservationsCacheV2 = kvData;
      return kvData;
    }
  }

  // 2. Warm serverless container memory cache
  if (globalThis.__bowlingReservationsCacheV2) {
    return globalThis.__bowlingReservationsCacheV2;
  }

  // 3. Writable OS /tmp storage (works on Vercel Linux /tmp within warm container lifecycle)
  try {
    if (fs.existsSync(TMP_FILE_PATH)) {
      const raw = fs.readFileSync(TMP_FILE_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        globalThis.__bowlingReservationsCacheV2 = parsed;
        return parsed;
      }
    }
  } catch {
    // Ignore /tmp read error
  }

  // 4. Local dev JSON or statically bundled seed data (never fails on read-only Vercel /var/task)
  if (process.env.NODE_ENV === "development") {
    try {
      if (fs.existsSync(DEV_FILE_PATH)) {
        const raw = fs.readFileSync(DEV_FILE_PATH, "utf-8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          globalThis.__bowlingReservationsCacheV2 = parsed;
          return parsed;
        }
      }
    } catch {
      // Fallback to bundled JSON
    }
  }

  const fallback = [...(seedReservations as unknown as StoredReservation[])];
  globalThis.__bowlingReservationsCacheV2 = fallback;
  return fallback;
}

/**
 * Returns current date (YYYY-MM-DD) and hour (0-23) in Czechia (Europe/Prague),
 * independent of Vercel server UTC timezone.
 */
export function getPragueNow(): { todayIso: string; currentHour: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hour = parseInt(get("hour"), 10) % 24;

  return {
    todayIso: `${year}-${month}-${day}`,
    currentHour: hour,
  };
}

export function isExtendedWeekendDay(dateStr: string): boolean {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return false;
  // Use UTC calendar math so server timezone never shifts the weekday
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sun, 5 = Fri, 6 = Sat
  return day === 5 || day === 6 || day === 0;
}

export function getOpenSlotsForDate(dateStr: string): string[] {
  if (isExtendedWeekendDay(dateStr)) {
    return [...ALL_DAILY_SLOTS];
  }
  return ALL_DAILY_SLOTS.filter(
    (slot) => parseInt(slot.split(":")[0], 10) < 21
  );
}

export async function getAvailabilityForDate(dateStr: string, tema: string) {
  const all = await readStoredReservations();
  const matching = all.filter((r) => r.date === dateStr && r.tema === tema);
  const occupiedSlots = new Set<string>();
  for (const item of matching) {
    for (const s of item.slots) {
      occupiedSlots.add(s);
    }
  }

  const openSlots = new Set(getOpenSlotsForDate(dateStr));
  const isWeekend = isExtendedWeekendDay(dateStr);
  const { todayIso, currentHour } = getPragueNow();
  const isToday = dateStr === todayIso;

  const slots = ALL_DAILY_SLOTS.map((start) => {
    const startHour = parseInt(start.split(":")[0], 10);
    const end = `${String(startHour + 1).padStart(2, "0")}:00`;

    let status: "available" | "occupied" | "closed" | "past" = "available";
    if (!openSlots.has(start)) {
      status = "closed";
    } else if (occupiedSlots.has(start)) {
      status = "occupied";
    } else if (isToday && startHour <= currentHour) {
      status = "past";
    }

    return {
      start,
      end,
      label: `${start} – ${end}`,
      status,
    };
  });

  return {
    date: dateStr,
    tema,
    openingHours: isWeekend ? "15:00 – 23:00" : "15:00 – 21:00",
    storageMode: getKvConfig() ? "vercel-kv" : "serverless-memory",
    slots,
  };
}

export async function areSlotsAvailable(
  dateStr: string,
  tema: string,
  requestedSlots: string[]
): Promise<boolean> {
  if (!requestedSlots.length) return false;
  const availability = await getAvailabilityForDate(dateStr, tema);
  const availableSet = new Set<string>(
    availability.slots
      .filter((s) => s.status === "available")
      .map((s) => s.start)
  );
  return requestedSlots.every((slot) => availableSet.has(slot));
}

export async function addReservation(entry: {
  date: string;
  tema: string;
  slots: string[];
}): Promise<StoredReservation> {
  const current = await readStoredReservations();
  const record: StoredReservation = {
    id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: entry.date,
    tema: entry.tema,
    slots: entry.slots,
    createdAt: new Date().toISOString(),
  };

  // Prune old reservations older than 7 days ago to keep KV/memory compact
  const { todayIso } = getPragueNow();
  const updated = [
    ...current.filter((item) => item.date >= todayIso),
    record,
  ];

  globalThis.__bowlingReservationsCacheV2 = updated;

  const kv = getKvConfig();
  if (kv) {
    await writeToKv(kv, updated);
  }

  // Always write to OS /tmp (writable on Vercel Serverless Linux)
  try {
    fs.writeFileSync(TMP_FILE_PATH, JSON.stringify(updated, null, 2), "utf-8");
  } catch {
    // Ignore /tmp errors
  }

  // Only write to src/data/reservations.json during local development
  if (process.env.NODE_ENV === "development") {
    try {
      fs.writeFileSync(DEV_FILE_PATH, JSON.stringify(updated, null, 2), "utf-8");
    } catch {
      // Ignore write errors
    }
  }

  return record;
}
