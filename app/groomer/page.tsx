import Link from "next/link";
import { requireGroomer } from "@/lib/auth";
import { Header } from "@/components/Header";
import { SubmitButton } from "@/components/SubmitButton";
import { Empty, JobSummary, SectionTitle, StatusChip, type JobRow } from "@/components/ui";
import { respond, withdraw } from "@/app/actions/groomer";
import { PushToggle } from "@/components/PushToggle";
import { addDays, fmtDate, fmtWindow, planningWeek, todayISO } from "@/lib/format";

type Resp = {
  request_id: string;
  kind: string;
  proposed_date: string | null;
  proposed_start: string | null;
  proposed_end: string | null;
  message: string | null;
  status: string;
};

export default async function GroomerHome() {
  const { supabase, profile } = await requireGroomer();
  const today = todayISO();
  const week = planningWeek();
  const [{ data: open }, { data: mine }, { data: resps }, { count }, { data: pastRaw }] = await Promise.all([
    supabase.from("requests").select("*").eq("status", "open").gte("preferred_date", addDays(today, -1)).order("preferred_date").order("window_start"),
    supabase
      .from("requests")
      .select("*")
      .eq("assigned_groomer_id", profile.id)
      .eq("status", "confirmed")
      .gte("confirmed_date", today)
      .order("confirmed_date")
      .order("confirmed_start"),
    supabase.from("responses").select("*").eq("groomer_id", profile.id),
    supabase
      .from("availability")
      .select("id", { count: "exact", head: true })
      .eq("groomer_id", profile.id)
      .gte("day", week)
      .lte("day", addDays(week, 6)),
    supabase
      .from("requests")
      .select("*")
      .eq("assigned_groomer_id", profile.id)
      .in("status", ["confirmed", "completed", "cancelled"])
      .lt("confirmed_date", today)
      .order("confirmed_date", { ascending: false })
      .limit(50),
  ]);
  const { data: doneRecent } = await supabase
    .from("requests")
    .select("*")
    .eq("assigned_groomer_id", profile.id)
    .in("status", ["completed", "cancelled"])
    .gte("confirmed_date", today)
    .order("confirmed_date", { ascending: false });
  const past = [...((doneRecent ?? []) as JobRow[]), ...((pastRaw ?? []) as JobRow[])];
  const thisMonth = today.slice(0, 7);
  const doneThisMonth = past.filter((j) => j.status !== "cancelled" && (j.confirmed_date ?? "").startsWith(thisMonth)).length;
  const myResp = new Map(((resps ?? []) as Resp[]).map((r) => [r.request_id, r]));
  const openJobs = (open ?? []) as JobRow[];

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

        <SectionTitle count={(mine ?? []).length}>Your confirmed jobs</SectionTitle>
        {(mine ?? []).length ? (
          <div className="space-y-3">
            {(mine as JobRow[]).map((j) => (
              <div key={j.id} className="card ring-2 ring-emerald-300">
                <JobSummary job={j} />
                {j.notes && <p className="mt-3 rounded-2xl bg-sky p-3 text-sm">{j.notes}</p>}
              </div>
            ))}
          </div>
        ) : (
          <Empty>No confirmed jobs yet.</Empty>
        )}

        <SectionTitle count={openJobs.length}>Open jobs</SectionTitle>
        {openJobs.length === 0 && <Empty>No open jobs right now. We&apos;ll email you when Bruno posts one.</Empty>}
        <div className="space-y-3">
          {openJobs.map((j) => {
            const r = myResp.get(j.id);
            return (
              <div key={j.id} className="card">
                <JobSummary job={j} />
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
        <SectionTitle count={past.length}>Past jobs</SectionTitle>
        {past.length === 0 ? (
          <Empty>Your finished jobs will show up here.</Empty>
        ) : (
          <details className="group">
            <summary className="cursor-pointer list-none">
              <div className="card flex items-center justify-between py-3">
                <span className="font-bold">
                  {doneThisMonth} job{doneThisMonth === 1 ? "" : "s"} this month · {past.length} in total
                </span>
                <span className="text-sm font-bold text-brand group-open:hidden">Show</span>
                <span className="hidden text-sm font-bold text-brand group-open:inline">Hide</span>
              </div>
            </summary>
            <div className="mt-3 space-y-3 opacity-90">
              {past.map((j) => (
                <div key={j.id} className="card">
                  <JobSummary job={j} extra={<div className="mt-2"><StatusChip status={j.status === "confirmed" ? "completed" : j.status} /></div>} />
                </div>
              ))}
            </div>
          </details>
        )}
      </main>
    </>
  );
}
