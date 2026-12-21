import Link from "next/link";
import { fmtDate, fmtPrice, fmtWindow } from "@/lib/format";
import { breakdown } from "@/lib/money";

export const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: "Not sent yet", cls: "bg-sun/25 text-navy" },
  open: { label: "Waiting for groomers", cls: "bg-brand/15 text-brand-dark" },
  confirmed: { label: "Confirmed", cls: "bg-emerald-100 text-emerald-800" },
  completed: { label: "Done", cls: "bg-navy/10 text-navy/70" },
  cancelled: { label: "Cancelled", cls: "bg-red-100 text-red-700" },
};

export function StatusChip({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, cls: "bg-navy/10" };
  return <span className={`chip ${s.cls}`}>{s.label}</span>;
}

export function DateBadge({ iso }: { iso: string }) {
  const d = new Date(iso + "T12:00:00Z");
  return (
    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-sun text-navy">
      <span className="text-[11px] font-extrabold uppercase leading-none">
        {d.toLocaleDateString("en-US", { timeZone: "UTC", month: "short" })}
      </span>
      <span className="font-display text-2xl font-bold leading-none">{d.getUTCDate()}</span>
    </div>
  );
}

export type JobRow = {
  id: string;
  dog_name: string | null;
  dog_breed: string | null;
  dog_size: string | null;
  service: string;
  area: string | null;
  preferred_date: string;
  window_start: string;
  window_end: string;
  notes: string | null;
  status: string;
  confirmed_date: string | null;
  confirmed_start: string | null;
  confirmed_end: string | null;
  price?: number | string | null;
  tax_percent?: number | string | null;
};

export function JobSummary({ job, extra }: { job: JobRow; extra?: React.ReactNode }) {
  const date = job.confirmed_date ?? job.preferred_date;
  const start = job.confirmed_start ?? job.window_start;
  const end = job.confirmed_end ?? job.window_end;
  const money = breakdown(job, null);
  return (
    <div className="flex gap-4">
      <DateBadge iso={date} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="font-display text-lg font-bold leading-tight">{job.service}</div>
          {money.price != null && (
            <div className="shrink-0 text-right">
              <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 font-display text-lg font-bold text-emerald-800">
                {fmtPrice(money.clientPays)}
              </span>
              <div className="mt-0.5 text-[11px] font-semibold text-navy/50">
                {money.tax ? `${fmtPrice(money.price)} + ${fmtPrice(money.tax)} tax` : money.taxPct === 0 ? "tax-exempt" : ""}
              </div>
            </div>
          )}
        </div>
        <div className="text-sm font-semibold text-navy/80">
          {fmtDate(date)} · {fmtWindow(start, end)}
        </div>
        <div className="mt-0.5 text-sm text-navy/60">
          {[job.dog_name, job.dog_breed, job.dog_size, job.area].filter(Boolean).join(" · ")}
        </div>
        {extra}
      </div>
    </div>
  );
}

export function SectionTitle({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <h2 className="mb-3 mt-8 flex items-center gap-2 text-xl font-bold">
      {children}
      {count !== undefined && <span className="chip bg-white text-navy/60 ring-1 ring-navy/10">{count}</span>}
    </h2>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-3xl border-2 border-dashed border-navy/10 p-6 text-center text-navy/50">{children}</div>;
}

export function WeekNav({ base, week, label }: { base: string; week: string; label: string }) {
  const prev = new Date(week + "T12:00:00Z");
  prev.setUTCDate(prev.getUTCDate() - 7);
  const next = new Date(week + "T12:00:00Z");
  next.setUTCDate(next.getUTCDate() + 7);
  return (
    <div className="flex items-center justify-between gap-2">
      <Link className="btn-ghost btn-sm" href={`${base}?week=${prev.toISOString().slice(0, 10)}`}>
        ← Prev
      </Link>
      <div className="text-center font-display text-lg font-bold">{label}</div>
      <Link className="btn-ghost btn-sm" href={`${base}?week=${next.toISOString().slice(0, 10)}`}>
        Next →
      </Link>
    </div>
  );
}
