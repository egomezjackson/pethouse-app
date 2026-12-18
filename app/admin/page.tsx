import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { Empty, JobSummary, SectionTitle, StatusChip, type JobRow } from "@/components/ui";
import { fmtDate, fmtWindow, todayISO } from "@/lib/format";
import { confirmResponse } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";
import { PushToggle } from "@/components/PushToggle";

type Row = JobRow & {
  responses: {
    id: string;
    kind: string;
    status: string;
    proposed_date: string | null;
    proposed_start: string | null;
    proposed_end: string | null;
    message: string | null;
    groomer: { full_name: string } | null;
  }[];
  assigned: { full_name: string } | null;
  contact: { owner_name: string } | null;
  arrived_at: string | null;
  completed_at: string | null;
  reviewed_at: string | null;
  paid_at: string | null;
  photos_taken: boolean | null;
};

export default async function AdminHome() {
  const { supabase, profile } = await requireAdmin();
  const today = todayISO();
  const { data } = await supabase
    .from("requests")
    .select(
      "*, responses(id,kind,status,proposed_date,proposed_start,proposed_end,message,groomer:profiles(full_name)), assigned:profiles!requests_assigned_groomer_id_fkey(full_name), contact:request_contacts(owner_name)",
    )
    .order("preferred_date", { ascending: true })
    .order("window_start", { ascending: true });
  const jobs = (data ?? []) as Row[];
  const isPast = (j: Row) => (j.confirmed_date ?? j.preferred_date) < today;

  const notSent = jobs.filter((j) => j.status === "new");
  const waiting = jobs.filter((j) => j.status === "open");
  const confirmed = jobs.filter((j) => j.status === "confirmed");
  const toReview = jobs.filter((j) => j.status === "completed" && !j.reviewed_at).reverse();
  const past = jobs
    .filter((j) => j.status === "cancelled" || (j.status === "completed" && j.reviewed_at))
    .reverse()
    .slice(0, 15);

  const card = (j: Row) => {
    const answers = j.responses.filter((r) => r.status === "pending");
    return (
      <div key={j.id} className="card">
        <Link href={`/admin/jobs/${j.id}`} className="block">
          <JobSummary
            job={j}
            extra={
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusChip status={j.status} />
                {j.status === "open" && answers.length === 0 && <span className="chip bg-navy/5 text-navy/60">No answers yet</span>}
                {j.assigned && <span className="chip bg-emerald-50 text-emerald-800">✂️ {j.assigned.full_name}</span>}
                {j.status === "confirmed" && j.arrived_at && <span className="chip bg-sun/30 text-navy">📍 Arrived</span>}
                {j.status === "confirmed" && !j.arrived_at && isPast(j) && <span className="chip bg-red-50 text-red-700">Not marked done yet</span>}
                {j.status === "completed" && (
                  <span className={`chip ${j.photos_taken ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
                    {j.photos_taken ? "📸 Photos taken" : "No photos confirmed"}
                  </span>
                )}
                {j.status === "completed" && (
                  <span className={`chip ${j.paid_at ? "bg-emerald-50 text-emerald-800" : "bg-sun/25 text-navy"}`}>
                    {j.paid_at ? "💵 Commission received" : "Commission pending"}
                  </span>
                )}
                {j.contact?.owner_name && <span className="chip bg-navy/5 text-navy/60">Client: {j.contact.owner_name}</span>}
              </div>
            }
          />
        </Link>
        {j.status === "open" && answers.length > 0 && (
          <ul className="mt-3 space-y-2 border-t border-navy/5 pt-3">
            {answers.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-sky/70 px-3 py-2">
                <div className="min-w-0 flex-1 text-sm">
                  <span className="font-bold">{r.groomer?.full_name}</span>{" "}
                  {r.kind === "accept" ? (
                    <span className="font-semibold text-emerald-700">✅ said yes</span>
                  ) : (
                    <span className="font-semibold text-brand-dark">
                      🕑 can do {fmtDate(r.proposed_date)}, {fmtWindow(r.proposed_start, r.proposed_end)}
                    </span>
                  )}
                  {r.message && <span className="block text-navy/60">“{r.message}”</span>}
                </div>
                <form action={confirmResponse}>
                  <input type="hidden" name="response_id" value={r.id} />
                  <SubmitButton className="btn-sun btn-sm" pendingText="Confirming…">
                    Confirm
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-5xl px-4 pb-16">
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">Hi {profile.full_name.split(" ")[0] || "Bruno"} 👋</h1>
            <p className="text-navy/60">Add a job, send it to your groomers, then confirm who takes it.</p>
          </div>
          <Link href="/admin/new" className="btn-sun">
            + New job
          </Link>
        </div>

        <PushToggle />

        {notSent.length > 0 && (
          <>
            <SectionTitle count={notSent.length}>Not sent yet</SectionTitle>
            <div className="grid gap-3 md:grid-cols-2">{notSent.map(card)}</div>
          </>
        )}

        <SectionTitle count={waiting.length}>Waiting for groomers</SectionTitle>
        {waiting.length ? (
          <div className="grid gap-3 md:grid-cols-2">{waiting.map(card)}</div>
        ) : (
          <Empty>No open jobs. Tap “New job” when a client reaches out.</Empty>
        )}

        {toReview.length > 0 && (
          <>
            <SectionTitle count={toReview.length}>Done — to review</SectionTitle>
            <div className="grid gap-3 md:grid-cols-2">{toReview.map(card)}</div>
          </>
        )}

        <SectionTitle count={confirmed.length}>Confirmed</SectionTitle>
        {confirmed.length ? (
          <div className="grid gap-3 md:grid-cols-2">{confirmed.map(card)}</div>
        ) : (
          <Empty>Nothing confirmed yet.</Empty>
        )}

        {past.length > 0 && (
          <details className="mt-8">
            <summary className="cursor-pointer text-lg font-bold text-navy/70">Past & cancelled</summary>
            <Link href="/admin/history" className="mt-2 inline-block text-sm font-bold text-brand">See full history →</Link>
            <div className="mt-3 grid gap-3 opacity-80 md:grid-cols-2">{past.map(card)}</div>
          </details>
        )}
      </main>
    </>
  );
}
