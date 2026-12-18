import Link from "next/link";
import { requireGroomer } from "@/lib/auth";
import { Header } from "@/components/Header";
import { SubmitButton } from "@/components/SubmitButton";
import { PushToggle } from "@/components/PushToggle";
import { Empty, JobSummary, SectionTitle, StatusChip, type JobRow } from "@/components/ui";
import { checkIn, completeJob, respond, withdraw } from "@/app/actions/groomer";
import { addDays, fmtDate, fmtPrice, fmtWindow, planningWeek, sumMoney, todayISO } from "@/lib/format";
import { TZ } from "@/lib/config";
import { ClientCard, type ClientInfo } from "@/components/ClientCard";
import { breakdown } from "@/lib/money";
import { PriceBreakdown } from "@/components/PriceBreakdown";

type Job = JobRow & {
  assigned_groomer_id: string | null;
  arrived_at: string | null;
  completed_at: string | null;
  paid_at: string | null;
  payout_amount: number | string | null;
  paid_method: string | null;
};
type Resp = {
  request_id: string;
  kind: string;
  proposed_date: string | null;
  proposed_start: string | null;
  proposed_end: string | null;
  status: string;
  created_at: string;
};

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });

export default async function GroomerHome() {
  const { supabase, profile } = await requireGroomer();
  const today = todayISO();
  const week = planningWeek();
  const [{ data: visible }, { data: resps }, { count }] = await Promise.all([
    supabase.from("requests").select("*").order("preferred_date", { ascending: false }).limit(200),
    supabase.from("responses").select("*").eq("groomer_id", profile.id),
    supabase
      .from("availability")
      .select("id", { count: "exact", head: true })
      .eq("groomer_id", profile.id)
      .gte("day", week)
      .lte("day", addDays(week, 6)),
  ]);
  const jobs = (visible ?? []) as Job[];
  const myResp = new Map(((resps ?? []) as Resp[]).map((r) => [r.request_id, r]));
  const mine = (j: Job) => j.assigned_groomer_id === profile.id;
  const byDate = (a: Job, b: Job) =>
    `${a.confirmed_date ?? a.preferred_date}${a.confirmed_start ?? a.window_start}`.localeCompare(
      `${b.confirmed_date ?? b.preferred_date}${b.confirmed_start ?? b.window_start}`,
    );

  const upcoming = jobs.filter((j) => mine(j) && j.status === "confirmed").sort(byDate);
  const clients = new Map<string, ClientInfo | null>(
    await Promise.all(
      upcoming.map(async (j) => {
        const { data } = await supabase.rpc("job_client", { p_request: j.id });
        return [j.id, ((data as ClientInfo[] | null) ?? [])[0] ?? null] as const;
      }),
    ),
  );
  const { data: pctData } = await supabase.rpc("commission_percent");
  const pct = pctData == null ? null : Number(pctData);
  const open = jobs.filter((j) => j.status === "open" && j.preferred_date >= addDays(today, -1)).sort(byDate);
  // Jobs I answered that went to someone else or were cancelled (recent ones only).
  const notChosen = jobs
    .filter((j) => !mine(j) && j.status !== "open" && myResp.has(j.id) && j.preferred_date >= addDays(today, -14))
    .sort(byDate);
  const past = jobs.filter((j) => mine(j) && (j.status === "completed" || j.status === "cancelled"));
  const thisMonth = today.slice(0, 7);
  const doneThisMonth = past.filter((j) => j.status === "completed" && (j.confirmed_date ?? "").startsWith(thisMonth)).length;
  const owed = past.filter((j) => j.status === "completed" && !j.paid_at);
  const owedTotal = sumMoney(owed.map((j) => breakdown(j, pct).toPetHouse));

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-3xl px-4 pb-16">
        <h1 className="mt-6 text-3xl font-bold">Hi {profile.full_name.split(" ")[0]} ✂️</h1>
        <PushToggle />

        {!count && (
          <Link href={`/groomer/availability?week=${week}`} className="card mt-4 flex items-center gap-3 bg-sun/20 ring-sun/40">
            <span className="text-3xl">📅</span>
            <span>
              <span className="block font-bold">Share your availability for the week of {fmtDate(week)}</span>
              <span className="text-sm text-navy/70">Bruno uses it to send you the right jobs.</span>
            </span>
          </Link>
        )}

        <SectionTitle count={upcoming.length}>Your confirmed jobs</SectionTitle>
        {upcoming.length ? (
          <div className="space-y-3">
            {upcoming.map((j) => {
              const date = j.confirmed_date ?? j.preferred_date;
              const canStart = date <= today;
              return (
                <div key={j.id} className="card ring-2 ring-emerald-300">
                  <JobSummary job={j} />
                  <PriceBreakdown b={breakdown(j, pct)} view="groomer" commissionPct={j.payout_amount == null ? pct : null} />
                  <ClientCard
                    c={clients.get(j.id)}
                    smsText={`Hi${clients.get(j.id)?.owner_name ? ` ${clients.get(j.id)!.owner_name}` : ""}! This is ${profile.full_name.split(" ")[0]} from Pet House, your groomer for ${fmtDate(date)}.`}
                  />
                  {j.notes && <p className="mt-3 rounded-2xl bg-sky p-3 text-sm">{j.notes}</p>}

                  {!j.arrived_at ? (
                    canStart ? (
                      <form action={checkIn} className="mt-4">
                        <input type="hidden" name="request_id" value={j.id} />
                        <SubmitButton className="btn-sun w-full py-3" pendingText="Checking in…">
                          📍 I&apos;ve arrived
                        </SubmitButton>
                      </form>
                    ) : (
                      <p className="mt-3 text-sm text-navy/50">You can check in on {fmtDate(date)} when you arrive.</p>
                    )
                  ) : (
                    <div className="mt-4 space-y-3">
                      <div className="rounded-2xl bg-sun/25 p-3 text-sm">
                        <div className="font-bold">📍 Checked in at {time(j.arrived_at)}</div>
                        <div className="mt-1">📸 Take a <b>BEFORE</b> photo of the dog now, and an <b>AFTER</b> photo when you finish.</div>
                      </div>
                      <form action={completeJob} className="space-y-3 rounded-2xl bg-sky/70 p-3">
                        <input type="hidden" name="request_id" value={j.id} />
                        <label className="flex items-center gap-3 font-bold">
                          <input type="checkbox" name="photos" className="h-5 w-5 accent-brand" />
                          I took before & after photos
                        </label>
                        <input className="field" name="note" placeholder="Note for Bruno (optional), e.g. matted coat, extra time" />
                        <SubmitButton className="btn-navy w-full py-3" pendingText="Saving…" confirm="Mark this job as complete?">
                          ✅ Mark job complete
                        </SubmitButton>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <Empty>No confirmed jobs yet.</Empty>
        )}

        <SectionTitle count={open.length}>Open jobs</SectionTitle>
        {open.length === 0 && <Empty>No open jobs right now. We&apos;ll alert you when Bruno posts one.</Empty>}
        <div className="space-y-3">
          {open.map((j) => {
            const r = myResp.get(j.id);
            return (
              <div key={j.id} className="card">
                <JobSummary job={j} />
                <PriceBreakdown b={breakdown(j, pct)} view="groomer" commissionPct={j.payout_amount == null ? pct : null} />
                {j.notes && <p className="mt-3 rounded-2xl bg-sky p-3 text-sm">{j.notes}</p>}
                {r ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-emerald-50 p-3">
                    <div className="text-sm font-semibold">
                      {r.kind === "accept"
                        ? "✅ You said you can take it. Waiting for Bruno to confirm."
                        : `🕑 You proposed ${fmtDate(r.proposed_date)}, ${fmtWindow(r.proposed_start, r.proposed_end)}. Waiting for Bruno.`}
                    </div>
                    <form action={withdraw}>
                      <input type="hidden" name="request_id" value={j.id} />
                      <SubmitButton className="btn-ghost btn-sm" pendingText="…">Withdraw</SubmitButton>
                    </form>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    <form action={respond}>
                      <input type="hidden" name="request_id" value={j.id} />
                      <input type="hidden" name="kind" value="accept" />
                      <SubmitButton className="btn-sun w-full" pendingText="Sending…">
                        ✅ I can take it ({fmtWindow(j.window_start, j.window_end)})
                      </SubmitButton>
                    </form>
                    <details className="rounded-2xl bg-sky/70 p-3">
                      <summary className="cursor-pointer font-bold">🕑 Propose a different time</summary>
                      <form action={respond} className="mt-3 space-y-3">
                        <input type="hidden" name="request_id" value={j.id} />
                        <input type="hidden" name="kind" value="propose" />
                        <input className="field" type="date" name="date" defaultValue={j.preferred_date} min={today} required />
                        <div className="grid grid-cols-2 gap-2">
                          <input className="field" type="time" name="start" step={900} defaultValue={j.window_start.slice(0, 5)} required />
                          <input className="field" type="time" name="end" step={900} defaultValue={j.window_end.slice(0, 5)} required />
                        </div>
                        <input className="field" name="message" placeholder="Note for Bruno (optional)" />
                        <SubmitButton className="btn-navy w-full" pendingText="Sending…">Send proposal</SubmitButton>
                      </form>
                    </details>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {notChosen.length > 0 && (
          <>
            <SectionTitle>Jobs you answered</SectionTitle>
            <div className="space-y-2">
              {notChosen.map((j) => (
                <div key={j.id} className="card flex items-center justify-between gap-3 py-3 opacity-80">
                  <div className="text-sm">
                    <span className="font-bold">{j.service}</span> · {fmtDate(j.preferred_date)}
                  </div>
                  <span className="chip bg-navy/10 text-navy/70">
                    {j.status === "cancelled" ? "Cancelled" : "Went to another groomer"}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        <SectionTitle count={past.length}>Past jobs</SectionTitle>
        {past.length === 0 ? (
          <Empty>Your finished jobs will show up here.</Empty>
        ) : (
          <details className="group">
            <summary className="cursor-pointer list-none">
              <div className="card flex items-center justify-between py-3">
                <span className="font-bold">
                  {doneThisMonth} done this month
                  {owedTotal > 0 ? ` · you owe Pet House ${fmtPrice(owedTotal)}` : ""}
                </span>
                <span className="text-sm font-bold text-brand group-open:hidden">Show</span>
                <span className="hidden text-sm font-bold text-brand group-open:inline">Hide</span>
              </div>
            </summary>
            <div className="mt-3 space-y-3">
              {past.map((j) => (
                <div key={j.id} className="card">
                  <JobSummary
                    job={j}
                    extra={
                      <div className="mt-2 flex flex-wrap gap-2">
                        <StatusChip status={j.status} />
                        {j.status === "completed" &&
                          (() => {
                            const b = breakdown(j, pct);
                            const parts = b.tax ? ` (commission ${fmtPrice(b.commission)} + tax ${fmtPrice(b.tax)})` : "";
                            return j.paid_at ? (
                              <span className="chip bg-emerald-100 text-emerald-800">
                                ✓ Sent Pet House {fmtPrice(b.toPetHouse)}{parts} · {fmtDate(j.paid_at.slice(0, 10))}
                              </span>
                            ) : b.toPetHouse != null ? (
                              <span className="chip bg-sun/25 text-navy">Owe Pet House {fmtPrice(b.toPetHouse)}{parts}</span>
                            ) : null;
                          })()}
                      </div>
                    }
                  />
                </div>
              ))}
            </div>
          </details>
        )}
      </main>
    </>
  );
}
