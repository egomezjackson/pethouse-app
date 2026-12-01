import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { Empty, JobSummary, SectionTitle, StatusChip, type JobRow } from "@/components/ui";
import { todayISO } from "@/lib/format";

type Row = JobRow & {
  responses: { id: string; kind: string; status: string }[];
  assigned: { full_name: string } | null;
  contact: { owner_name: string } | null;
};

export default async function AdminHome() {
  const { supabase, profile } = await requireAdmin();
  const today = todayISO();
  const { data } = await supabase
    .from("requests")
    .select(
      "*, responses(id,kind,status), assigned:profiles!requests_assigned_groomer_id_fkey(full_name), contact:request_contacts(owner_name)",
    )
    .order("preferred_date", { ascending: true })
    .order("window_start", { ascending: true });
  const jobs = (data ?? []) as Row[];
  const isPast = (j: Row) => (j.confirmed_date ?? j.preferred_date) < today;

  const notSent = jobs.filter((j) => j.status === "new");
  const waiting = jobs.filter((j) => j.status === "open");
  const confirmed = jobs.filter((j) => j.status === "confirmed" && !isPast(j));
  const past = jobs
    .filter((j) => ["completed", "cancelled"].includes(j.status) || (j.status === "confirmed" && isPast(j)))
    .reverse()
    .slice(0, 15);

  const card = (j: Row) => {
    const answers = j.responses.filter((r) => r.status === "pending").length;
    return (
      <Link key={j.id} href={`/admin/jobs/${j.id}`} className="card block transition hover:ring-brand/40">
        <JobSummary
          job={j}
          extra={
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusChip status={j.status} />
              {j.status === "open" && (
                <span className={`chip ${answers ? "bg-sun text-navy" : "bg-navy/5 text-navy/60"}`}>
                  {answers ? `${answers} groomer${answers > 1 ? "s" : ""} answered` : "No answers yet"}
                </span>
              )}
              {j.assigned && <span className="chip bg-emerald-50 text-emerald-800">✂️ {j.assigned.full_name}</span>}
              {j.contact?.owner_name && <span className="chip bg-navy/5 text-navy/60">Client: {j.contact.owner_name}</span>}
            </div>
          }
        />
      </Link>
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

        <SectionTitle count={confirmed.length}>Confirmed</SectionTitle>
        {confirmed.length ? (
          <div className="grid gap-3 md:grid-cols-2">{confirmed.map(card)}</div>
        ) : (
          <Empty>Nothing confirmed yet.</Empty>
        )}

        {past.length > 0 && (
          <details className="mt-8">
            <summary className="cursor-pointer text-lg font-bold text-navy/70">Past & cancelled</summary>
            <div className="mt-3 grid gap-3 opacity-80 md:grid-cols-2">{past.map(card)}</div>
          </details>
        )}
      </main>
    </>
  );
}
