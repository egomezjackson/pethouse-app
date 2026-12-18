import { TZ } from "@/lib/config";

export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(),
  );
}

function d(iso: string) {
  return new Date(iso + "T12:00:00Z");
}

export function addDays(iso: string, n: number) {
  const x = d(iso);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}

export function dayOfWeek(iso: string) {
  return d(iso).getUTCDay(); // 0 = Sunday
}

/** Monday of the week that contains `iso` (weeks run Monday–Sunday). */
export function weekStart(iso: string) {
  const dow = dayOfWeek(iso);
  return addDays(iso, dow === 0 ? -6 : 1 - dow);
}

/** The week groomers should be planning: next week on weekends, otherwise this week. */
export function planningWeek(today = todayISO()) {
  const dow = dayOfWeek(today);
  return dow === 0 || dow === 6 ? addDays(weekStart(today), 7) : weekStart(today);
}

export function fmtDate(iso: string | null | undefined) {
  if (!iso) return "";
  return d(iso).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
}

export function fmtDateLong(iso: string | null | undefined) {
  if (!iso) return "";
  return d(iso).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
}

export function fmtTime(t: string | null | undefined) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ap = h >= 12 ? "pm" : "am";
  const h12 = ((h + 11) % 12) + 1;
  return m ? `${h12}:${String(m).padStart(2, "0")}${ap}` : `${h12}${ap}`;
}

export function fmtWindow(s: string | null | undefined, e: string | null | undefined) {
  return `${fmtTime(s)} – ${fmtTime(e)}`;
}

export function smsLink(phone: string | null | undefined, body: string) {
  if (!phone) return null;
  const clean = phone.replace(/[^\d+]/g, "");
  return `sms:${clean}?&body=${encodeURIComponent(body)}`;
}

export function telLink(phone: string | null | undefined) {
  if (!phone) return null;
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** Short name for a job: the dog's name if Bruno entered one, otherwise the service. */
export function jobName(job: { dog_name: string | null; service: string }) {
  return job.dog_name?.trim() || job.service;
}

/** Always two decimals: "$120.00", "$89.99". Empty when no amount. */
export function fmtPrice(p: number | string | null | undefined) {
  if (p === null || p === undefined || p === "") return "";
  const n = Number(p);
  if (!Number.isFinite(n)) return "";
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Reads "89.99", "89,99", "$1,234.50" or "1.234,50" as a number rounded to cents. null when empty; NaN when invalid. */
export function parseMoney(raw: string | null | undefined): number | null {
  let s = String(raw ?? "").replace(/[$\s]/g, "");
  if (!s) return null;
  if (s.includes(",") && s.includes(".")) {
    // whichever comes last is the decimal separator
    s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (s.includes(",")) {
    s = /,\d{1,2}$/.test(s) ? s.replace(",", ".") : s.replace(/,/g, "");
  }
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return NaN;
  return Math.round(Number(s) * 100) / 100;
}

/** Adds money without floating-point drift. */
export function sumMoney(values: (number | string | null | undefined)[]) {
  return values.reduce<number>((t, v) => t + Math.round(Number(v ?? 0) * 100), 0) / 100;
}

export type Address = { address?: string | null; unit?: string | null; city?: string | null; state?: string | null; zip?: string | null };

export function fullAddress(a: Address | null | undefined) {
  if (!a) return "";
  const line1 = [a.address, a.unit].filter(Boolean).join(", ");
  const line2 = [a.city, [a.state, a.zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  return [line1, line2].filter(Boolean).join(", ");
}

/** Address used for Maps (apartment left out so Google finds the building). */
function mapsQuery(a: Address) {
  return [a.address, a.city, a.state, a.zip].filter(Boolean).join(", ");
}
export function mapsLink(a: Address) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery(a))}`;
}
export function directionsLink(a: Address) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapsQuery(a))}`;
}
