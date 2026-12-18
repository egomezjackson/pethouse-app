import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { SubmitButton } from "@/components/SubmitButton";
import { CommissionSetting } from "@/components/CommissionSetting";
import { Empty, SectionTitle } from "@/components/ui";
import { markPaid, unmarkPaid } from "@/app/actions/admin";
import { commissionOf } from "@/lib/commission";
import { fmtDate, fmtPrice, smsLink, sumMoney } from "@/lib/format";
import { PAY_METHODS, TZ } from "@/lib/config";

type Row = {
  id: string;
  service: string;
  dog_name: string | null;
  price: number | string | null;
  payout_amount: number | string | null;
  confirmed_date: string | null;
  preferred_date: string;
  paid_at: string | null;
  paid_method: string | null;
  paid_note: string | null;
  assigned_groomer_id: string | null;
  groomer: { id: string; full_name: string; phone: string | null } | null;
};

// Money flow: the client pays the groomer; the groomer then pays Pet House its commission.
export default async function Commissions() {
  const { supabase, profile } = await requireAdmin();
  const [{ data }, { data: pctRow }] = await Promise.all([
    supabase
      .from("requests")
      .select(
        "id,service,dog_name,price,payout_amount,confirmed_date,preferred_date,paid_at,paid_method,paid_note,assigned_groomer_id, groomer:profiles!requests_assigned_groomer_id_fkey(id,full_name,phone)",
      )
      .eq("status", "completed")
      .order("confirmed_date", { ascending: false })
      .limit(300),
    supabase.from("app_settings").select("value").eq("key", "commission_percent").maybeSingle(),
  ]);
  const pct = pctRow?.value ? Number(pctRow.value) : null;
  const jobs = (data ?? []) as unknown as Row[];
  const owedJobs = jobs.filter((j) => !j.paid_at);
  const received = jobs.filter((j) => j.paid_at).sort((a, b) => b.paid_at!.localeCompare(a.paid_at!)).slice(0, 50);
  const owed = (j: Row) => commissionOf(j, pct);

  const groups = new Map<string, Row[]>();
  owedJobs.forEach((j) => {
    const k = j.assigned_groomer_id ?? "none";
    groups.set(k, [...(groups.get(k) ?? []), j]);
  });
  const totalOwed = sumMoney(owedJobs.map(owed));
  const totalReceived = sumMoney(received.map((j) => j.payout_amount));

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-3xl px-4 pb-16">
        <h1 className="mt-6 text-3xl font-bold">Commissions</h1>
        <p className="text-navy/60">
          Clients pay the groomer directly. Each groomer then sends Pet House its commission. Mark it here when it arrives;
          no money moves through the app.
        </p>

        <CommissionSetting pct={pct} />

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="card py-4">
            <div className="text-xs font-bold uppercase tracking-wide text-navy/50">Owed to Pet House</div>
            <div className="font-display text-2xl font-bold">{fmtPrice(totalOwed)}</div>
          </div>
          <div className="card py-4">
            <div className="text-xs font-bold uppercase tracking-wide text-navy/50">Received (recent)</div>
            <div className="font-display text-2xl font-bold">{fmtPrice(totalReceived)}</div>
          </div>
        </div>

        <SectionTitle count={owedJobs.length}>Waiting to receive</SectionTitle>
        {groups.size === 0 && <Empty>Nothing owed right now. 🎉</Empty>}
        <div className="space-y-4">
          {[...groups.entries()].map(([gid, rows]) => {
            const g = rows[0].groomer;
            const total = sumMoney(rows.map(owed));
            const missing = rows.some((j) => owed(j) == null);
            const first = g?.full_name.split(" ")[0] ?? "";
            return (
              <div key={gid} className="card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-lg font-bold">{g?.full_name ?? "Unassigned"}</div>
                    <div className="text-xs text-navy/50">
                      {rows.length} job{rows.length === 1 ? "" : "s"} done
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl font-bold">{fmtPrice(total)}</div>
                    <div className="text-xs text-navy/50">owed</div>
                  </div>
                </div>
                <ul className="mt-3 divide-y divide-navy/5 text-sm">
                  {rows.map((j) => (
                    <li key={j.id} className="flex items-center justify-between gap-2 py-1.5">
                      <Link href={`/admin/jobs/${j.id}`} className="hover:underline">
                        {fmtDate(j.confirmed_date ?? j.preferred_date)} · {[j.service, j.dog_name].filter(Boolean).join(" · ")}
                        <span className="text-navy/50"> · job {fmtPrice(j.price) || "no price"}</span>
                      </Link>
                      <span className="font-bold">{fmtPrice(owed(j)) || "—"}</span>
                    </li>
                  ))}
                </ul>
                {missing && (
                  <p className="mt-2 text-xs font-semibold text-red-700">
                    Some jobs have no price or commission yet. Set your % above, or open the job to enter an amount.
                  </p>
                )}
                <form action={markPaid} className="mt-3 grid gap-2 sm:grid-cols-[9rem_1fr_auto]">
                  {rows.map((j) => (
                    <input key={j.id} type="hidden" name="id" value={j.id} />
                  ))}
                  <select className="field py-2" name="method" defaultValue="Zelle">
                    {PAY_METHODS.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                  <input className="field py-2" name="note" placeholder="Note (optional), e.g. Zelle conf. #" />
                  <SubmitButton className="btn-navy btn-sm" confirm={`Mark ${fmtPrice(total)} as received from ${g?.full_name ?? "this groomer"}?`}>
                    Received all {rows.length}
                  </SubmitButton>
                </form>
                <p className="mt-2 text-xs text-navy/50">Received a different amount for one job? Open the job and use its commission box.</p>
                {smsLink(g?.phone, "") && total > 0 && (
                  <a
                    className="mt-2 inline-block text-sm font-bold text-brand"
                    href={smsLink(g?.phone, `Hi ${first}! Quick reminder: the Pet House commission for your last ${rows.length} job${rows.length === 1 ? "" : "s"} is ${fmtPrice(total)}. Thanks! – Bruno`)!}
                  >
                    💬 Text a friendly reminder
                  </a>
                )}
              </div>
            );
          })}
        </div>

        <SectionTitle count={received.length}>Received recently</SectionTitle>
        {received.length === 0 ? (
          <Empty>No commissions recorded yet.</Empty>
        ) : (
          <div className="card divide-y divide-navy/5 py-2">
            {received.map((j) => (
              <div key={j.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <div>
                  <b>{j.groomer?.full_name ?? "—"}</b> · {fmtDate(j.confirmed_date ?? j.preferred_date)} · {j.service}
                  <div className="text-xs text-navy/50">
                    Received{" "}
                    {new Date(j.paid_at!).toLocaleDateString("en-US", { timeZone: TZ, month: "short", day: "numeric" })}
                    {j.paid_method ? ` via ${j.paid_method}` : ""}
                    {j.paid_note ? ` · ${j.paid_note}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{fmtPrice(j.payout_amount)}</span>
                  <form action={unmarkPaid}>
                    <input type="hidden" name="id" value={j.id} />
                    <SubmitButton className="btn-ghost btn-sm" confirm="Remove this commission record?">Undo</SubmitButton>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
