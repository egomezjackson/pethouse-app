import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { SubmitButton } from "@/components/SubmitButton";
import { Empty, SectionTitle } from "@/components/ui";
import { setFeedbackStatus } from "@/app/actions/feedback";
import { TZ } from "@/lib/config";

type Item = {
  id: string;
  created_at: string;
  name: string | null;
  contact: string | null;
  kind: "problem" | "suggestion";
  message: string;
  page: string | null;
  status: "open" | "resolved";
};

export default async function Feedback() {
  const { supabase, profile } = await requireAdmin();
  const { data } = await supabase.from("feedback").select("*").order("created_at", { ascending: false }).limit(200);
  const items = (data ?? []) as Item[];
  const open = items.filter((i) => i.status === "open");
  const resolved = items.filter((i) => i.status === "resolved");

  const card = (i: Item) => (
    <div key={i.id} className="card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className={`chip ${i.kind === "problem" ? "bg-red-100 text-red-700" : "bg-sun/25 text-navy"}`}>
            {i.kind === "problem" ? "🛠️ Problem" : "💡 Suggestion"}
          </span>
          <span className="ml-2 text-sm font-bold">{i.name || "Someone"}</span>
          {i.contact && <span className="text-sm text-navy/60"> · {i.contact}</span>}
        </div>
        <span className="text-xs text-navy/50">
          {new Date(i.created_at).toLocaleString("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
        </span>
      </div>
      <p className="mt-2 whitespace-pre-wrap">{i.message}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-xs text-navy/40">{i.page ? `Sent from ${i.page}` : ""}</span>
        <form action={setFeedbackStatus}>
          <input type="hidden" name="id" value={i.id} />
          <input type="hidden" name="status" value={i.status === "open" ? "resolved" : "open"} />
          <SubmitButton className="btn-ghost btn-sm" pendingText="…">
            {i.status === "open" ? "Mark handled" : "Reopen"}
          </SubmitButton>
        </form>
      </div>
    </div>
  );

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-3xl px-4 pb-24">
        <h1 className="mt-6 text-3xl font-bold">Feedback</h1>
        <p className="text-navy/60">Problems and suggestions sent with the “Help & ideas” button.</p>
        <SectionTitle count={open.length}>To look at</SectionTitle>
        {open.length ? <div className="space-y-3">{open.map(card)}</div> : <Empty>Nothing new. 🎉</Empty>}
        {resolved.length > 0 && (
          <details className="mt-8">
            <summary className="cursor-pointer text-lg font-bold text-navy/70">Handled ({resolved.length})</summary>
            <div className="mt-3 space-y-3 opacity-80">{resolved.map(card)}</div>
          </details>
        )}
      </main>
    </>
  );
}
