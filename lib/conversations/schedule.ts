import { cleanTime, getSlovenianDateString, toDateKey } from "@/lib/slovenian-date";
import { listAbsences } from "@/lib/db/absences";
import { listConfirmedEvents, type Inquiry } from "@/lib/db/inquiries";
import { listDoneEvents } from "@/lib/db/ledger";
import { sql } from "@/lib/db";

const base = "Lenart v Slovenskih goricah";
const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

// One-way town-centre estimates, km rounded to nearest whole km. OSRM car table
// from Lenart (15.8303,46.5755), © OpenStreetMap contributors, openstreetmap.org/copyright.
// Match the entire field. Never apply the city rate to a different address or venue.
const towns = new Map(
  Object.entries({
    lenart: 0,
    "lenart v slovenskih goricah": 0,
    maribor: 20,
    celje: 71,
    ljubljana: 141,
    ptuj: 23,
    "murska sobota": 40,
    "slovenska bistrica": 40,
    velenje: 91,
    kranj: 157,
    "novo mesto": 186,
    ljutomer: 40,
    ormož: 53,
    "slovenske konjice": 51,
  }),
);

async function route(from: string, to: string) {
  const key = process.env.GOOGLE_ROUTES_API_KEY;
  if (!key) return null;
  const response = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "routes.duration,routes.distanceMeters,geocodingResults",
    },
    body: JSON.stringify({
      origin: { address: from + ", Slovenija" },
      destination: { address: to + ", Slovenija" },
      travelMode: "DRIVE",
      regionCode: "SI",
      routingPreference: "TRAFFIC_UNAWARE",
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const { routes, geocodingResults } = await response.json();
  const result = routes?.[0];
  if (!result || geocodingResults?.origin?.partialMatch || geocodingResults?.destination?.partialMatch) return null;
  const seconds = Number.parseFloat(result.duration);
  if (!Number.isFinite(seconds) || !Number.isFinite(result.distanceMeters)) return null;
  return { km: Math.round(result.distanceMeters / 1000), minutes: Math.ceil(seconds / 60) };
}

export async function distance(location: string) {
  const city = normalize(location);
  if (!city || /^(še )?(ni znana?|neznano|po dogovoru|ne vem|-)$/.test(city)) return null;
  if (towns.has(city)) return towns.get(city)!;
  // Never send the inquiry or free-form notes to the routing provider.
  if (!/^[\p{L}\d .,'’/-]{2,100}$/u.test(city)) return undefined;
  const trip = await route(base, location).catch(() => null);
  return trip && trip.km <= 400 ? trip.km : undefined;
}

type Slot = { date: string; startTime?: string | null; hours: string | number | null; location?: string | null };
type Decision = { state: "review" | "busy" | "free"; reason: string; waitingFor?: number };

function interval(slot: Slot) {
  const time = cleanTime(slot.startTime);
  const duration = Number(String(slot.hours).replace(",", "."));
  if (!time || !(duration > 0 && duration <= 24)) return null;
  const [h, m] = time.split(":").map(Number);
  const start = Date.parse(slot.date) / 60000 + h * 60 + m;
  return { start, end: start + duration * 60 };
}

export async function checkSlots(request: Slot, booked: Slot[]): Promise<Decision> {
  const a = interval(request);
  let reason = "";
  for (const event of booked) {
    if (Math.abs(Date.parse(event.date) - Date.parse(request.date)) > 86400000) continue;
    const b = interval(event);
    const sameDate = request.date === event.date;
    const detail = `Rezervacija ${event.location || "brez lokacije"} · ${event.date} · ${event.startTime || "ura ni znana"}`;
    if (!a || !b) {
      if (
        sameDate ||
        (a && a.end > Date.parse(event.date) / 60000 && event.date > request.date) ||
        (b && b.end > Date.parse(request.date) / 60000 && event.date < request.date)
      ) {
        reason = `${detail}. Preveri manjkajočo uro ali trajanje.`;
      }
      continue;
    }
    const gap = Math.max(a.start - b.end, b.start - a.end);
    if (gap < 0) return { state: "busy", reason: `${detail}. Termina se prekrivata.` };
    if (!sameDate && gap >= 360) continue;
    const [first, last] = a.start < b.start ? [request, event] : [event, request];
    if (first.location && last.location && normalize(first.location) !== normalize(last.location)) {
      const pair = [normalize(first.location), normalize(last.location)].sort().join("/");
      const minutes = pair === "celje/ljubljana" ? 57 : (await route(first.location, last.location).catch(() => null))?.minutes;
      // The booth needs to arrive one hour before the next start (offer terms).
      if (minutes && gap < minutes + 60)
        return {
          state: "busy",
          reason: `${detail}. Razmik ${gap} min, vožnja približno ${minutes} min in priprava 60 min.`,
        };
    }
    reason = `${detail}. Razmik ${gap} min. Preveri prevoz, pospravljanje in postavitev.`;
  }
  return reason ? { state: "review", reason } : { state: "free", reason: "Termin je prost." };
}

export async function checkCalendar(inquiry: Inquiry, extraHours = 0): Promise<Decision> {
  const data = inquiry.formData;
  const date = toDateKey(data.date);
  if (!date || date <= getSlovenianDateString()) return { state: "review", reason: "Preveri datum dogodka." };
  const [planned, ledger, absences, holds] = await Promise.all([
    listConfirmedEvents(),
    listDoneEvents(),
    listAbsences(),
    sql()`SELECT i.id, i.form_data->>'date' AS date FROM inquiries i JOIN offers o ON o.inquiry_id=i.id
      WHERE i.status='new' AND i.id <> ${inquiry.id} AND i.form_data->>'type' IN ('basic','360','both')
      AND o.sent_at IS NOT NULL AND o.options->>'validUntil' >= ${getSlovenianDateString()}
      UNION ALL SELECT i.id, i.form_data->>'date' FROM inquiries i JOIN conversations c ON c.inquiry_id=i.id
      WHERE i.status='new' AND i.id <> ${inquiry.id} AND i.form_data->>'type' IN ('basic','360','both')
        AND (c.state IN ('sending','uncertain') OR (i.id < ${inquiry.id} AND c.automation_date IS NOT NULL
          AND c.state IN ('queued','processing','review','answered','manual','waiting')))
      ORDER BY id`,
  ]);
  const slots = [
    ...planned.filter((e) => e.id !== inquiry.id && e.type !== "equipment"),
    ...ledger.filter((e) => e.inquiryId !== inquiry.id && !planned.some((p) => p.id === e.inquiryId)),
  ];
  const result = await checkSlots({ ...data, date, hours: Number(data.hours) + extraHours }, slots);
  if (result.state !== "free") return result;
  if (absences.some((a) => a.from <= date && a.to >= date))
    return { state: "review", reason: "V koledarju je odsotnost. Preveri ekipo." };
  const prior = (holds as { id: number; date: string }[]).find((h) => toDateKey(h.date) === date);
  if (prior)
    return {
      state: "review",
      waitingFor: prior.id,
      reason: `Za isti datum že obstaja povpraševanje #${prior.id}. Pred pošiljanjem preveri obe uri in izvedljivost.`,
    };
  return result;
}
