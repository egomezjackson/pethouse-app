import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { SubmitButton } from "@/components/SubmitButton";
import { Timeline, type JobEvent } from "@/components/Timeline";
import { JobSummary, StatusChip, type JobRow } from "@/components/ui";
import { assignDirect, confirmResponse, deleteJob, markPaid, markReviewed, sendJob, setJobCommission, setJobStatus, unmarkPaid } from "@/app/actions/admin";
import { ClientCard, type ClientInfo } from "@/components/ClientCard";
import { commissionOf } from "@/lib/commission";
import { PAY_METHODS, TZ } from "@/lib/config";
import { fmtDate, fmtDateLong, fmtPrice, fmtWindow, jobName, smsLink, telLink } from "@/lib/format";

type Resp = {
  id: string;
  groomer_id: string;
  kind: "accept" | "propose";
  proposed_date: string | null;
  proposed_start: string | null;
  proposed_end: string | null;
  message: string | null;
  status: string;
  created_at: string;
  groomer: { full_name: string; phone: string | null; email: string } | null;
};

const stamp = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireAdmin();
  const { data } = await supabase
    .from("requests")
    .select("*, contact:request_contacts(owner_name,owner_phone,address,unit,city,state,zip)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const job = data as JobRow & {
    assigned_groomer_id: string | null;
    sent_at: string | null;
    contact: (ClientInfo & { owner_name: string }) | null;
    arrived_at: string | null;
    completed_at: string | null;
    completion_note: string | null;
    photos_taken: boolean | null;
    reviewed_at: string | null;
    payout_amount: number | string | null;
    paid_at: string | null;
    paid_method: string | null;
    paid_note: string | null;
  };

  const [{ data: resps }, { data: groomers }, { data: avail }, { data: events }] = await Promise.all([
    supabase
      .from("responses")
      .select("*, groomer:profiles(full_name,phone,email)")
      .eq("request_id", id)
      .order("created_at"),
    supabase.from("profiles").select("id,full_name,phone").eq("role", "groomer").eq("status", "approved").order("full_name"),
    supabase
      .from("availability")
      .select("groomer_id,start_time,end_time")
      .eq("day", job.preferred_date)
      .lt("start_time", job.window_end)
      .gt("end_time", job.window_start),
    supabase.from("job_events").select("id,created_at,kind,detail").eq("request_id", id).order("created_at"),
  ]);
  const responses = (resps ?? []) as Resp[];
  const { data: pctRow } = await supabase.from("app_settings").select("value").eq("key", "commission_percent").maybeSingle();
  const pct = pctRow?.value ? Number(pctRow.value) : null;
  const commission = commissionOf(job, pct);
  const team = groomers ?? [];
  const availMap = new Map<string, string[]>();
  (avail ?? []).forEach((a) => {
    availMap.set(a.groomer_id, [...(availMap.get(a.groomer_id) ?? []), fmtWindow(a.start_time, a.end_time)]);
  });
  const assigned = team.find((g) => g.id === job.assigned_groomer_id);
  const canSend = job.status === "new" || job.status === "open";
  const jobText = `${job.dog_name ? `${job.service} for ${job.dog_name}` : job.service} on ${fmtDate(job.confirmed_date ?? job.preferred_date)}, ${fmtWindow(
    job.confirmed_start ?? job.window_start,
    job.confirmed_end ?? job.window_end,
  )}${job.area ? ` (${job.area})` : ""}`;

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-3xl px-4 pb-16">
        <Link href="/admin" className="mt-4 inline-block text-sm font-bold text-brand">
          ← Jobs
        </Link>

        <div className="card mt-2">
          <JobSummary job={job} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusChip status={job.status} />
            {job.contact?.owner_name && <span className="chip bg-navy/5 text-navy/70">Client: {job.contact.owner_name}</span>}
            {job.sent_at && <span className="text-xs text-navy/50">Last sent {new Date(job.sent_at).toLocaleString("en-US")}</span>}
          </div>
          <ClientCard c={job.contact} note="🔒 Only the groomer you confirm sees the client's name, phone and address." />
          {job.notes && <p className="mt-3 rounded-2xl bg-sky p-3 text-sm">{job.notes}</p>}
          {job.status === "confirmed" && (
            <p className="mt-3 text-sm text-navy/70">
              Requested window: {fmtDate(job.preferred_date)}, {fmtWindow(job.window_start, job.window_end)}
            </p>
          )}
        </div>

        {job.status === "confirmed" && assigned && (
          <div className="card mt-4 bg-emerald-50 ring-emerald-200">
            <h2 className="text-xl font-bold">✅ Confirmed with {assigned.full_name}</h2>
            <p className="mt-1 text-navy/70">
              {fmtDateLong(job.confirmed_date)}, {fmtWindow(job.confirmed_start, job.confirmed_end)}. They got a confirmation email.
            </p>
            {job.arrived_at && <p className="mt-1 text-sm font-bold">📍 Checked in {stamp(job.arrived_at)}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {smsLink(assigned.phone, `Hi ${assigned.full_name.split(" ")[0]}! Confirming: ${jobText}. Thanks! – Bruno, Pet House`) && (
                <a className="btn-navy btn-sm" href={smsLink(assigned.phone, `Hi ${assigned.full_name.split(" ")[0]}! Confirming: ${jobText}. Thanks! – Bruno, Pet House`)!}>
                  💬 Text {assigned.full_name.split(" ")[0]}
                </a>
              )}
              {telLink(assigned.phone) && (
                <a className="btn-ghost btn-sm" href={telLink(assigned.phone)!}>
                  📞 Call
                </a>
              )}
            </div>
          </div>
        )}

        {job.status === "completed" && (
          <div className="card mt-4">
            <h2 className="text-xl font-bold">✅ Completed{assigned ? ` by ${assigned.full_name}` : ""}</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {job.arrived_at && <li>📍 Arrived {stamp(job.arrived_at)}</li>}
              {job.completed_at && <li>🏁 Finished {stamp(job.completed_at)}</li>}
              {job.completed_at && <li>{job.photos_taken ? "📸 Before & after photos taken" : "⚠️ Groomer did not confirm photos"}</li>}
              {job.completion_note && <li>📝 “{job.completion_note}”</li>}
              {!job.completed_at && <li className="text-navy/60">Marked done by Bruno.</li>}
            </ul>
            <form action={markReviewed} className="mt-3">
              <input type="hidden" name="id" value={job.id} />
              {job.reviewed_at ? (
                <>
                  <input type="hidden" name="undo" value="1" />
                  <span className="mr-2 text-sm font-semibold text-emerald-700">Reviewed {stamp(job.reviewed_at)}</span>
                  <SubmitButton className="btn-ghost btn-sm">Undo</SubmitButton>
                </>
              ) : (
                <SubmitButton className="btn-sun btn-sm">👍 Mark as reviewed</SubmitButton>
              )}
            </form>

            <div className="mt-5 border-t border-navy/5 pt-4">
              <h3 className="font-bold">💵 Pet House commission</h3>
              <p className="text-sm text-navy/70">
                {commission != null
                  ? `${assigned?.full_name ?? "The groomer"} owes ${fmtPrice(commission)}${
                      job.payout_amount == null && pct != null ? ` (${pct}% of ${fmtPrice(job.price)})` : " (custom amount)"
                    }.`
                  : "Set your commission % on the Commissions page, or enter an amount below."}
              </p>
              {job.paid_at ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="chip bg-emerald-100 px-3 py-1 text-sm text-emerald-800">
                    Received {fmtPrice(job.payout_amount)} {job.paid_method ? `via ${job.paid_method}` : ""} · {stamp(job.paid_at)}
                  </span>
                  {job.paid_note && <span className="text-sm text-navy/60">“{job.paid_note}”</span>}
                  <form action={unmarkPaid}>
                    <input type="hidden" name="id" value={job.id} />
                    <SubmitButton className="btn-ghost btn-sm" confirm="Remove this commission record?">Undo</SubmitButton>
                  </form>
                </div>
              ) : (
                <>
                  <form action={markPaid} className="mt-2 grid gap-2 sm:grid-cols-[8rem_9rem_1fr_auto]">
                    <input type="hidden" name="id" value={job.id} />
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-bold text-navy/60">$</span>
                      <input className="field py-2 pl-7" name="amount" type="text" inputMode="decimal" autoComplete="off"
                        defaultValue={commission != null ? commission.toFixed(2) : ""} placeholder="0.00" />
                    </div>
                    <select className="field py-2" name="method" defaultValue="Zelle">
                      {PAY_METHODS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                    <input className="field py-2" name="note" placeholder="Note (optional)" />
                    <SubmitButton className="btn-navy btn-sm">I received it</SubmitButton>
                  </form>
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer text-navy/50">Different commission for this job?</summary>
                    <form action={setJobCommission} className="mt-2 flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={job.id} />
                      <input className="field max-w-[9rem] py-2" name="amount" type="text" inputMode="decimal" autoComplete="off"
                        placeholder="e.g. 15.00" defaultValue={job.payout_amount != null ? Number(job.payout_amount).toFixed(2) : ""} />
                      <SubmitButton className="btn-ghost btn-sm">Save</SubmitButton>
                      <span className="text-xs text-navy/50">Leave empty to use your default %.</span>
                    </form>
                  </details>
                </>
              )}
            </div>
          </div>
        )}

        {/* Answers from groomers */}
        {(job.status === "open" || responses.length > 0) && (
          <section className="mt-6">
            <h2 className="mb-3 text-xl font-bold">Groomer answers</h2>
            {responses.length === 0 && (
              <div className="rounded-3xl border-2 border-dashed border-navy/10 p-6 text-center text-navy/50">
                No answers yet. Groomers got an email; answers will show up here.
              </div>
            )}
            <div className="space-y-3">
              {responses.map((r) => (
                <div key={r.id} className={`card ${r.status === "selected" ? "ring-2 ring-emerald-400" : r.status === "declined" ? "opacity-60" : ""}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-display text-lg font-bold">{r.groomer?.full_name}</div>
                      {r.kind === "accept" ? (
                        <div className="font-semibold text-emerald-700">✅ Can take it as requested</div>
                      ) : (
                        <div className="font-semibold text-brand-dark">
                          🕑 Proposes {fmtDate(r.proposed_date)}, {fmtWindow(r.proposed_start, r.proposed_end)}
                        </div>
                      )}
                      {r.message && <p className="mt-1 text-sm text-navy/70">“{r.message}”</p>}
                      {r.status !== "pending" && (
                        <span className={`chip mt-1 ${r.status === "selected" ? "bg-emerald-100 text-emerald-800" : "bg-navy/10"}`}>
                          {r.status === "selected" ? "Chosen" : "Not chosen"}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {telLink(r.groomer?.phone) && (
                        <a className="btn-ghost btn-sm" href={telLink(r.groomer?.phone)!}>📞</a>
                      )}
                      {job.status === "open" && r.status === "pending" && (
                        <form action={confirmResponse}>
                          <input type="hidden" name="response_id" value={r.id} />
                          <SubmitButton className="btn-sun btn-sm" pendingText="Confirming…">
                            Confirm {r.groomer?.full_name.split(" ")[0]}
                          </SubmitButton>
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Send to groomers */}
        {canSend && (
          <section className="mt-6">
            <form action={sendJob} className="card">
              <input type="hidden" name="id" value={job.id} />
              <h2 className="text-xl font-bold">{job.status === "new" ? "Send to groomers" : "Send again"}</h2>
              <p className="mb-3 text-sm text-navy/60">
                Leave everyone ticked to email the whole team, or pick specific groomers. Availability shown is for{" "}
                {fmtDate(job.preferred_date)} within the requested window.
              </p>
              {team.length === 0 ? (
                <p className="rounded-2xl bg-sky p-3 text-sm">
                  No approved groomers yet. Share the sign-up link from the <Link className="font-bold text-brand underline" href="/admin/team">Team</Link> page.
                </p>
              ) : (
                <div className="space-y-2">
                  {[...team]
                    .sort((a, b) => Number(availMap.has(b.id)) - Number(availMap.has(a.id)))
                    .map((g) => (
                      <label key={g.id} className="flex items-center gap-3 rounded-2xl bg-sky/60 p-3">
                        <input type="checkbox" name="groomer" value={g.id} defaultChecked className="h-5 w-5 accent-brand" />
                        <span className="flex-1 font-bold">{g.full_name}</span>
                        {availMap.has(g.id) ? (
                          <span className="chip bg-emerald-100 text-emerald-800">Free {availMap.get(g.id)!.join(", ")}</span>
                        ) : (
                          <span className="chip bg-navy/5 text-navy/50">No availability shared</span>
                        )}
                      </label>
                    ))}
                </div>
              )}
              <SubmitButton className="btn-sun mt-4 w-full" pendingText="Sending…">
                📣 {job.status === "new" ? "Notify groomers" : "Notify again"}
              </SubmitButton>
            </form>
          </section>
        )}

        {/* Assign directly */}
        {canSend && team.length > 0 && (
          <details className="card mt-4">
            <summary className="cursor-pointer font-bold">Already arranged it by phone? Assign directly</summary>
            <form action={assignDirect} className="mt-4 space-y-3">
              <input type="hidden" name="id" value={job.id} />
              <select name="groomer_id" className="field" required>
                {team.map((g) => (
                  <option key={g.id} value={g.id}>{g.full_name}</option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input className="field" type="date" name="date" defaultValue={job.preferred_date} required />
                <input className="field" type="time" name="start" defaultValue={job.window_start.slice(0, 5)} step={900} required />
                <input className="field" type="time" name="end" defaultValue={job.window_end.slice(0, 5)} step={900} required />
              </div>
              <SubmitButton className="btn-navy w-full">Confirm this groomer</SubmitButton>
            </form>
          </details>
        )}

        {/* Status controls */}
        <div className="mt-6 flex flex-wrap gap-2">
          {job.status !== "cancelled" && job.status !== "completed" && (
            <Link href={`/admin/jobs/${job.id}/edit`} className="btn-navy btn-sm">
              ✏️ Edit job
            </Link>
          )}
          {job.status === "confirmed" && (
            <>
              <form action={setJobStatus}>
                <input type="hidden" name="id" value={job.id} />
                <input type="hidden" name="status" value="completed" />
                <SubmitButton className="btn-navy btn-sm">Mark as done</SubmitButton>
              </form>
              <form action={setJobStatus}>
                <input type="hidden" name="id" value={job.id} />
                <input type="hidden" name="status" value="open" />
                <SubmitButton className="btn-ghost btn-sm" confirm="Undo the confirmation and reopen this job?">
                  Reopen
                </SubmitButton>
              </form>
            </>
          )}
          {job.status !== "cancelled" && job.status !== "completed" && (
            <form action={setJobStatus}>
              <input type="hidden" name="id" value={job.id} />
              <input type="hidden" name="status" value="cancelled" />
              <SubmitButton className="btn-ghost btn-sm" confirm="Cancel this job? Groomers who answered (and the confirmed groomer) will be told.">
                Cancel job
              </SubmitButton>
            </form>
          )}
          {(job.status === "cancelled" || job.status === "completed") && (
            <form action={deleteJob}>
              <input type="hidden" name="id" value={job.id} />
              <SubmitButton className="btn-ghost btn-sm text-red-700" confirm="Delete this job for good?">
                Delete
              </SubmitButton>
            </form>
          )}
        </div>
        <section className="card mt-8">
          <h2 className="mb-4 text-xl font-bold">History</h2>
          <Timeline events={(events ?? []) as JobEvent[]} />
        </section>
      </main>
    </>
  );
}
