import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { Empty, StatusChip } from "@/components/ui";
import { fmtDate, fmtPrice, fmtWindow, sumMoney, todayISO } from "@/lib/format";
import { breakdown } from "@/lib/money";
import { getMoneySettings } from "@/lib/settings";

type Row = {
  id: string;
  service: string;
  dog_name: string | null;
  area: string | null;
  price: number | string | null;
  tax_percent: number | string | null;
  payout_amount: number | string | null;
  status: string;
  preferred_date: string;
  window_start: string;
  window_end: string;
  confirmed_date: string | null;
  confirmed_start: string | null;
  confirmed_end: string | null;
  assigned: { full_name: string } | null;
  contact: { owner_name: string } | null;
};

function monthLabel(ym: string) {
  return new Date(ym + "-15T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" });
}
function shiftMonth(ym: string, n: number) {
  const d = new Date(ym + "-15T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
}

export default async function History({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { supabase, profile } = await requireAdmin();
  const sp = await searchParams;
  const month = sp.month && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : todayISO().slice(0, 7);
  const first = `${month}-01`;
  const next = `${shiftMonth(month, 1)}-01`;

  const { data } = await supabase
    .from("requests")
    .select("*, assigned:profiles!requests_assigned_groomer_id_fkey(full_name), contact:request_contacts(owner_name)")
    .gte("preferred_date", first)
    .lt("preferred_date", next)
    .order("preferred_date", { ascending: false })
    .order("window_start", { ascending: false });
  const jobs = (data ?? []) as Row[];
  const { commissionPct } = await getMoneySettings(supabase);
  const m = (j: Row) => breakdown(j, commissionPct);

  const done = jobs.filter((j) => j.status === "completed");
  const confirmed = jobs.filter((j) => j.status === "confirmed");
  const cancelled = jobs.filter((j) => j.status === "cancelled");
  const sum = (rows: Row[]) => sumMoney(rows.map((j) => j.price));
  const doneMoney = {
    services: sumMoney(done.map((j) => m(j).price)),
    tax: sumMoney(done.map((j) => m(j).tax)),
    clientsPaid: sumMoney(done.map((j) => m(j).clientPays)),
    commission: sumMoney(done.map((j) => m(j).commission)),
    groomersKept: sumMoney(done.map((j) => m(j).groomerKeeps)),
  };
  const byGroomer = new Map<string, { n: number; total: number }>();
  [...done, ...confirmed].forEach((j) => {
    const k = j.assigned?.full_name ?? "Unassigned";
    const cur = byGroomer.get(k) ?? { n: 0, total: 0 };
    byGroomer.set(k, { n: cur.n + 1, total: sumMoney([cur.total, j.price]) });
  });

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-5xl px-4 pb-16">
        <h1 className="mt-6 text-3xl font-bold">History</h1>
        <p className="mb-4 text-navy/60">Every job by month. Open one to see its full timeline.</p>

        <div className="flex items-center justify-between gap-2">
          <Link className="btn-ghost btn-sm" href={`/admin/history?month=${shiftMonth(month, -1)}`}>← Prev</Link>
          <div className="font-display text-lg font-bold">{monthLabel(month)}</div>
          <Link className="btn-ghost btn-sm" href={`/admin/history?month=${shiftMonth(month, 1)}`}>Next →</Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Jobs", String(jobs.length)],
            ["Done", `${done.length} · ${fmtPrice(sum(done))}`],
            ["Confirmed, upcoming", `${confirmed.length} · ${fmtPrice(sum(confirmed))}`],
            ["Cancelled", String(cancelled.length)],
          ].map(([k, v]) => (
            <div key={k} className="card py-4">
              <div className="text-xs font-bold uppercase tracking-wide text-navy/50">{k}</div>
              <div className="font-display text-2xl font-bold">{v}</div>
            </div>
          ))}
        </div>

        {done.length > 0 && (
          <div className="card mt-3">
            <div className="mb-2 text-sm font-bold text-navy/70">Money from done jobs this month</div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-5">
              {[
                ["Services", doneMoney.services],
                ["+ Sales tax", doneMoney.tax],
                ["= Clients paid", doneMoney.clientsPaid],
                ["Pet House commission", doneMoney.commission],
                ["Groomers kept", doneMoney.groomersKept],
              ].map(([k, v]) => (
                <div key={k as string}>
                  <div className="text-xs text-navy/50">{k}</div>
                  <div className="font-display text-lg font-bold">{fmtPrice(v as number)}</div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-navy/50">
              Pet House is owed commission + sales tax ({fmtPrice(sumMoney([doneMoney.commission, doneMoney.tax]))}). The sales tax is
              owed to New York State, so set it aside.
            </p>
          </div>
        )}

        {byGroomer.size > 0 && (
          <div className="card mt-3">
            <div className="mb-2 text-sm font-bold text-navy/70">By groomer (done + confirmed)</div>
            <div className="flex flex-wrap gap-2">
              {[...byGroomer.entries()]
                .sort((a, b) => b[1].n - a[1].n)
                .map(([name, v]) => (
                  <span key={name} className="chip bg-sky px-3 py-1 text-sm text-navy">
                    {name}: {v.n} job{v.n === 1 ? "" : "s"}
                    {v.total ? ` · ${fmtPrice(v.total)}` : ""}
                  </span>
                ))}
            </div>
          </div>
        )}

        <div className="mt-6 space-y-2">
          {jobs.length === 0 && <Empty>No jobs in {monthLabel(month)}.</Empty>}
          {jobs.map((j) => {
            const date = j.confirmed_date ?? j.preferred_date;
            return (
              <Link
                key={j.id}
                href={`/admin/jobs/${j.id}`}
                className="card flex flex-wrap items-center gap-x-4 gap-y-1 py-3 transition hover:ring-brand/40"
              >
                <div className="w-28 shrink-0">
                  <div className="font-display font-bold">{fmtDate(date)}</div>
                  <div className="text-xs text-navy/60">
                    {fmtWindow(j.confirmed_start ?? j.window_start, j.confirmed_end ?? j.window_end)}
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold">{[j.service, j.dog_name].filter(Boolean).join(" · ")}</div>
                  <div className="text-xs text-navy/60">
                    {[j.assigned ? `✂️ ${j.assigned.full_name}` : null, j.contact?.owner_name ? `Client: ${j.contact.owner_name}` : null, j.area]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display font-bold">{fmtPrice(m(j).clientPays)}</div>
                  {m(j).tax > 0 && (
                    <div className="text-[11px] text-navy/50">
                      {fmtPrice(m(j).price)} + {fmtPrice(m(j).tax)} tax
                    </div>
                  )}
                </div>
                <StatusChip status={j.status} />
              </Link>
            );
          })}
        </div>
      </main>
    </>
  );
}
