import { fmtPrice } from "@/lib/format";
import { taxLabel, type Breakdown } from "@/lib/money";

/** One-line summary: "Service $89.99 + tax $7.99 = client pays $97.98". */
export function PriceLine({ b }: { b: Breakdown }) {
  if (b.price == null) return null;
  if (!b.tax) {
    return (
      <div className="text-xs text-navy/60">
        Client pays <b className="text-navy">{fmtPrice(b.clientPays)}</b>
        {b.taxPct === 0 ? " · tax-exempt" : b.taxPct == null ? " · no tax" : ""}
      </div>
    );
  }
  return (
    <div className="text-xs text-navy/60">
      Service {fmtPrice(b.price)} + tax {fmtPrice(b.tax)} = client pays <b className="text-navy">{fmtPrice(b.clientPays)}</b>
    </div>
  );
}

/**
 * Full breakdown table.
 * view="groomer": what to collect, what to send Pet House, what they keep.
 * view="admin": same numbers, worded for Bruno.
 */
export function PriceBreakdown({ b, view, commissionPct }: { b: Breakdown; view: "groomer" | "admin"; commissionPct: number | null }) {
  if (b.price == null) return null;
  const row = (label: React.ReactNode, value: string, strong = false, cls = "") => (
    <div className={`flex items-center justify-between gap-3 py-1 ${cls}`}>
      <span className={strong ? "font-bold" : "text-navy/70"}>{label}</span>
      <span className={strong ? "font-display text-base font-bold" : "font-semibold"}>{value}</span>
    </div>
  );
  const pctTxt = b.commission != null && commissionPct != null ? ` (${commissionPct}%)` : "";
  return (
    <div className="mt-3 rounded-2xl bg-white p-3 text-sm ring-1 ring-navy/10">
      {row("Service price", fmtPrice(b.price))}
      {b.taxPct != null && row(taxLabel(b.taxPct), b.taxPct === 0 ? "$0.00" : `+ ${fmtPrice(b.tax)}`)}
      {row(view === "groomer" ? "Collect from client" : "Client pays", fmtPrice(b.clientPays), true, "border-t border-navy/10")}
      {b.commission != null && (
        <div className="mt-2 rounded-xl bg-sky p-2">
          {row(`Pet House commission${pctTxt}`, fmtPrice(b.commission))}
          {b.tax > 0 && row("Sales tax (goes to Pet House)", fmtPrice(b.tax))}
          {row(view === "groomer" ? "You send Pet House" : "Groomer sends Pet House", fmtPrice(b.toPetHouse), true, "border-t border-navy/10")}
          {row(view === "groomer" ? "You keep" : "Groomer keeps", fmtPrice(b.groomerKeeps), true)}
        </div>
      )}
    </div>
  );
}
