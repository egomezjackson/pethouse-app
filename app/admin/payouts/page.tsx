import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { SubmitButton } from "@/components/SubmitButton";
import { Empty, SectionTitle } from "@/components/ui";
import { markPaid, unmarkPaid } from "@/app/actions/admin";
import { fmtDate, fmtPrice, smsLink } from "@/lib/format";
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
  groomer: { id: string; full_name: string; phone: string | null; pay_method: string | null; pay_handle: string | null } | null;
};

const owed = (j: Row) => Number(j.payout_amount ?? j.price ?? 0);

export default async function Payouts() {
  const { supabase, profile } = await requireAdmin();
  const { data } = await supabase
    .from("requests")
    .select(
      "id,service,dog_name,price,payout_amount,confirmed_date,preferred_date,paid_at,paid_method,paid_note,assigned_groomer_id, groomer:profiles!requests_assigned_groomer_id_fkey(id,full_name,phone,pay_method,pay_handle)",
    )
    .eq("status", "completed")
    .order("confirmed_date", { ascending: false })
    .limit(300);
  const jobs = (data ?? []) as unknown as Row[];
  const unpaid = jobs.filter((j) => !j.paid_at);
  const paid = jobs.filter((j) => j.paid_at).sort((a, b) => b.paid_at!.localeCompare(a.paid_at!)).slice(0, 50);

  const groups = new Map<string, Row[]>();
  unpaid.forEach((j) => {
    const k = j.assigned_groomer_id ?? "none";
    groups.set(k, [...(groups.get(k) ?? []), j]);
  });
  const totalOwed = unpaid.reduce((t, j) => t + owed(j), 0);

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-3xl px-4 pb-16">
        <h1 className="mt-6 text-3xl font-bold">Payouts</h1>
        <p className="text-navy/60">
          A record of who you&apos;ve paid. Pay in Zelle/Venmo as usual, then mark it here. No money moves through the app.
        </p>

        <div className="card mt-4 flex items-center justify-between">
          <span className="font-bold">Still to pay</span>
          <span className="font-display text-2xl font-bold">{fmtPrice(totalOwed) || "$0"}</span>
        </div>

        <SectionTitle count={unpaid.length}>To pay</SectionTitle>
        {groups.size === 0 && <Empty>Everyone is paid up. 🎉</Empty>}
        <div className="space-y-4">
          {[...groups.entries()].map(([gid, rows]) => {
            const g = rows[0].groomer;
            const total = rows.reduce((t, j) => t + owed(j), 0);
            return (
              <div key={gid} className="card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-lg font-bold">{g?.full_name ?? "Unassigned"}</div>
                    <div className="text-sm text-navy/70">
                      {g?.pay_handle ? (
                        <>
                          {g.pay_method ?? "Pay"}: <b className="select-all">{g.pay_handle}</b>
                        </>
                      ) : (
                        "No payment details yet"
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl font-bold">{fmtPrice(total)}</div>
                    <div className="text-xs text-navy/50">
                      {rows.length} job{rows.length === 1 ? "" : "s"}
                    </div>
                  </div>
                </div>
                <ul className="mt-3 divide-y divide-navy/5 text-sm">
                  {rows.map((j) => (
                    <li key={j.id} className="flex items-center justify-between gap-2 py-1.5">
                      <Link href={`/admin/jobs/${j.id}`} className="hover:underline">
                        {fmtDate(j.confirmed_date ?? j.preferred_date)} · {[j.service, j.dog_name].filter(Boolean).join(" · ")}
                      </Link>
                      <span className="font-bold">{fmtPrice(owed(j)) || "—"}</span>
                    </li>
                  ))}
                </ul>
                <form action={markPaid} className="mt-3 grid gap-2 sm:grid-cols-[9rem_1fr_auto]">
                  {rows.map((j) => (
                    <input key={j.id} type="hidden" name="id" value={j.id} />
                  ))}
                  <select className="field py-2" name="method" defaultValue={g?.pay_method ?? "Zelle"}>
                    {PAY_METHODS.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                  <input className="field py-2" name="note" placeholder="Note (optional), e.g. Zelle conf. #" />
                  <SubmitButton className="btn-navy btn-sm" confirm={`Mark ${fmtPrice(total)} as paid to ${g?.full_name ?? "this groomer"}?`}>
                    I paid all {rows.length}
                  </SubmitButton>
                </form>
                <p className="mt-2 text-xs text-navy/50">To pay a different amount for one job, open the job and use its Payout box.</p>
                {smsLink(g?.phone, "") && (
                  <a className="mt-2 inline-block text-sm font-bold text-brand" href={smsLink(g?.phone, `Hi ${g?.full_name.split(" ")[0]}! I just sent you ${fmtPrice(total)} for ${rows.length} job${rows.length === 1 ? "" : "s"}. Thanks! – Bruno`)!}>
                    💬 Text them that you paid
                  </a>
                )}
              </div>
            );
          })}
        </div>

        <SectionTitle count={paid.length}>Paid recently</SectionTitle>
        {paid.length === 0 ? (
          <Empty>No payments recorded yet.</Empty>
        ) : (
          <div className="card divide-y divide-navy/5 py-2">
            {paid.map((j) => (
              <div key={j.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <div>
                  <b>{j.groomer?.full_name ?? "—"}</b> · {fmtDate(j.confirmed_date ?? j.preferred_date)} · {j.service}
                  <div className="text-xs text-navy/50">
                    Paid{" "}
                    {new Date(j.paid_at!).toLocaleDateString("en-US", { timeZone: TZ, month: "short", day: "numeric" })}
                    {j.paid_method ? ` via ${j.paid_method}` : ""}
                    {j.paid_note ? ` · ${j.paid_note}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{fmtPrice(j.payout_amount)}</span>
                  <form action={unmarkPaid}>
                    <input type="hidden" name="id" value={j.id} />
                    <SubmitButton className="btn-ghost btn-sm" confirm="Remove this payment record?">Undo</SubmitButton>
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
