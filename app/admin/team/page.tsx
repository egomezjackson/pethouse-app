import { requireAdmin, type Profile } from "@/lib/auth";
import { Header } from "@/components/Header";
import { SubmitButton } from "@/components/SubmitButton";
import { ResetPassword } from "@/components/ResetPassword";
import { CopyLink } from "@/components/CopyLink";
import { Empty, SectionTitle } from "@/components/ui";
import { setGroomerStatus } from "@/app/actions/admin";
import { appUrl } from "@/lib/config";
import { smsLink, telLink } from "@/lib/format";

function StatusButton({ id, status, label, cls }: { id: string; status: string; label: string; cls: string }) {
  return (
    <form action={setGroomerStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton className={cls} pendingText="…">{label}</SubmitButton>
    </form>
  );
}

export default async function Team() {
  const { supabase, profile } = await requireAdmin();
  const { data } = await supabase.from("profiles").select("*").eq("role", "groomer").order("created_at", { ascending: false });
  const people = (data ?? []) as Profile[];
  const pending = people.filter((p) => p.status === "pending");
  const approved = people.filter((p) => p.status === "approved");
  const paused = people.filter((p) => p.status === "inactive");
  const signup = `${appUrl()}/signup`;

  const person = (p: Profile, actions: React.ReactNode) => (
    <div key={p.id} className="card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-display text-lg font-bold">{p.full_name || "(no name)"}</div>
          <div className="text-sm text-navy/60">
            {p.email}
            {p.phone ? ` · ${p.phone}` : ""}
          </div>
          {p.pay_handle && (
            <div className="text-sm text-navy/60">
              💵 {p.pay_method ?? "Pay"}: <span className="select-all font-semibold">{p.pay_handle}</span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {telLink(p.phone) && <a className="btn-ghost btn-sm" href={telLink(p.phone)!}>📞</a>}
          {smsLink(p.phone, "") && <a className="btn-ghost btn-sm" href={smsLink(p.phone, "")!}>💬</a>}
          {actions}
        </div>
      </div>
      {p.status === "approved" && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-navy/50">Forgot their password?</summary>
          <ResetPassword id={p.id} />
        </details>
      )}
    </div>
  );

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-3xl px-4 pb-16">
        <h1 className="mt-6 text-3xl font-bold">Team</h1>
        <div className="card mt-4">
          <div className="font-bold">Invite groomers</div>
          <p className="mb-2 text-sm text-navy/60">Send them this link. You approve each person before they see any jobs.</p>
          <CopyLink url={signup} />
        </div>

        {pending.length > 0 && (
          <>
            <SectionTitle count={pending.length}>Waiting for your approval</SectionTitle>
            <div className="space-y-3">
              {pending.map((p) =>
                person(
                  p,
                  <>
                    <StatusButton id={p.id} status="approved" label="Approve" cls="btn-sun btn-sm" />
                    <StatusButton id={p.id} status="inactive" label="Decline" cls="btn-ghost btn-sm" />
                  </>,
                ),
              )}
            </div>
          </>
        )}

        <SectionTitle count={approved.length}>Active groomers</SectionTitle>
        {approved.length ? (
          <div className="space-y-3">
            {approved.map((p) => person(p, <StatusButton id={p.id} status="inactive" label="Pause" cls="btn-ghost btn-sm" />))}
          </div>
        ) : (
          <Empty>No active groomers yet. Share the link above.</Empty>
        )}

        {paused.length > 0 && (
          <>
            <SectionTitle count={paused.length}>Paused</SectionTitle>
            <div className="space-y-3 opacity-80">
              {paused.map((p) => person(p, <StatusButton id={p.id} status="approved" label="Reactivate" cls="btn-ghost btn-sm" />))}
            </div>
          </>
        )}
      </main>
    </>
  );
}
