import fs from "fs";
import os from "os";
import path from "path";
import seedReservations from "@/data/reservations.json";

export interface StoredReservation {
  id: string;
  date: string; // YYYY-MM-DD
  tema: string;
  lanes?: number; // 1 by default; 2 if both lanes reserved at once
  slots: string[]; // e.g. ["18:00", "19:00"]
  time?: string;
  fullname?: string;
  telefon?: string;
  email?: string;
  osob?: number;
  note?: string;
  source?: "web" | "admin";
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

const REDIS_KEY = "bowling_sv:reservations:v5";
const TMP_FILE_PATH = path.join(os.tmpdir(), "bowling-sv-reservations-v5.json");
const DEV_FILE_PATH = path.join(process.cwd(), "src", "data", "reservations.json");

declare global {
  var __bowlingReservationsCacheV5: StoredReservation[] | undefined;
}

export function getCapacityForTema(tema: string): number {
  if (tema === "Rezervace bowling") return 2; // 2 bowling lanes
  if (tema === "Rezervace ping-pong") return 2; // 2 ping-pong tables
  return 1; // Rezervace stolu / whole club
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

async function persistReservationsList(updated: StoredReservation[]): Promise<void> {
  globalThis.__bowlingReservationsCacheV5 = updated;

  const kv = getKvConfig();
  if (kv) {
    await writeToKv(kv, updated);
  }

  try {
    fs.writeFileSync(TMP_FILE_PATH, JSON.stringify(updated, null, 2), "utf-8");
  } catch {
    // Ignore /tmp write error
  }

  if (process.env.NODE_ENV === "development") {
    try {
      fs.writeFileSync(DEV_FILE_PATH, JSON.stringify(updated, null, 2), "utf-8");
    } catch {
      // Ignore dev write error
    }
  }
}

export async function readStoredReservations(): Promise<StoredReservation[]> {
  const kv = getKvConfig();
  if (kv) {
    const kvData = await readFromKv(kv);
    if (kvData) {
      globalThis.__bowlingReservationsCacheV5 = kvData;
      return kvData;
    }
  }

  if (globalThis.__bowlingReservationsCacheV5) {
    return globalThis.__bowlingReservationsCacheV5;
  }

  try {
    if (fs.existsSync(TMP_FILE_PATH)) {
      const raw = fs.readFileSync(TMP_FILE_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        globalThis.__bowlingReservationsCacheV5 = parsed;
        return parsed;
      }
    }
  } catch {
    // Ignore /tmp read error
  }

  if (process.env.NODE_ENV === "development") {
    try {
      if (fs.existsSync(DEV_FILE_PATH)) {
        const raw = fs.readFileSync(DEV_FILE_PATH, "utf-8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          globalThis.__bowlingReservationsCacheV5 = parsed;
          return parsed;
        }
      }
    } catch {
      // Fallback to bundled JSON
    }
  }

  const fallback = [...(seedReservations as unknown as StoredReservation[])];
  globalThis.__bowlingReservationsCacheV5 = fallback;
  return fallback;
}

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
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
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
  const capacity = getCapacityForTema(tema);

  const matching = all.filter(
    (r) =>
      r.date === dateStr &&
      (r.tema === "all" || tema === "all" || r.tema === tema)
  );

  // Count how many units (lanes/tables) are booked for each slot
  const slotUsage = new Map<string, { used: number; ids: string[] }>();
  for (const item of matching) {
    // "all" blocks the entire capacity of any category; otherwise use item.lanes (default 1)
    const units = item.tema === "all" ? capacity : Math.max(1, item.lanes || 1);
    for (const s of item.slots) {
      const current = slotUsage.get(s) || { used: 0, ids: [] };
      current.used += units;
      current.ids.push(item.id);
      slotUsage.set(s, current);
    }
  }

  const openSlots = new Set(getOpenSlotsForDate(dateStr));
  const isWeekend = isExtendedWeekendDay(dateStr);
  const { todayIso, currentHour } = getPragueNow();
  const isToday = dateStr === todayIso;

  const slots = ALL_DAILY_SLOTS.map((start) => {
    const startHour = parseInt(start.split(":")[0], 10);
    const end = `${String(startHour + 1).padStart(2, "0")}:00`;
    const usage = slotUsage.get(start) || { used: 0, ids: [] };
    const remaining = Math.max(0, capacity - usage.used);

    let status: "available" | "occupied" | "closed" | "past" = "available";
    if (!openSlots.has(start)) {
      status = "closed";
    } else if (remaining <= 0) {
      status = "occupied";
    } else if (isToday && startHour <= currentHour) {
      status = "past";
    }

    return {
      start,
      end,
      label: `${start} – ${end}`,
      status,
      capacity,
      bookedCount: usage.used,
      remaining,
      bookedIds: usage.ids,
    };
  });

  return {
    date: dateStr,
    tema,
    capacity,
    openingHours: isWeekend ? "15:00 – 23:00" : "15:00 – 21:00",
    storageMode: getKvConfig() ? "vercel-kv" : "serverless-memory",
    slots,
  };
}

export async function areSlotsAvailable(
  dateStr: string,
  tema: string,
  requestedSlots: string[],
  requestedUnits = 1
): Promise<boolean> {
  if (!requestedSlots.length) return false;
  const availability = await getAvailabilityForDate(dateStr, tema);
  const slotMap = new Map<string, { status: string; remaining: number }>(
    availability.slots.map((s) => [
      s.start,
      { status: s.status, remaining: s.remaining },
    ])
  );

  return requestedSlots.every((slot) => {
    const info = slotMap.get(slot);
    if (!info || info.status !== "available") return false;
    return info.remaining >= requestedUnits;
  });
}

export async function addReservation(entry: {
  date: string;
  tema: string;
  lanes?: number;
  slots: string[];
  time?: string;
  fullname?: string;
  telefon?: string;
  email?: string;
  osob?: number;
  note?: string;
  source?: "web" | "admin";
}): Promise<StoredReservation> {
  const current = await readStoredReservations();
  const record: StoredReservation = {
    id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: entry.date,
    tema: entry.tema,
    lanes: entry.lanes || 1,
    slots: entry.slots,
    time: entry.time,
    fullname: entry.fullname,
    telefon: entry.telefon,
    email: entry.email,
    osob: entry.osob,
    note: entry.note,
    source: entry.source || "web",
    createdAt: new Date().toISOString(),
  };

  const updated = [record, ...current];
  await persistReservationsList(updated);
  return record;
}

export async function deleteReservationById(id: string): Promise<boolean> {
  const current = await readStoredReservations();
  const filtered = current.filter((item) => item.id !== id);
  if (filtered.length === current.length) {
    return false;
  }
  await persistReservationsList(filtered);
  return true;
}
