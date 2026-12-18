"use client";
import { useState } from "react";
import { parseMoney } from "@/lib/format";
import { breakdown } from "@/lib/money";
import { PriceBreakdown } from "@/components/PriceBreakdown";

/** Price (before tax) + "add NYC sales tax" toggle, with a live breakdown preview. */
export function PricingFields({
  defaultPrice,
  defaultTaxed,
  taxPct,
  commissionPct,
}: {
  defaultPrice: string;
  defaultTaxed: boolean;
  taxPct: number;
  commissionPct: number | null;
}) {
  const [price, setPrice] = useState(defaultPrice);
  const [taxed, setTaxed] = useState(defaultTaxed);
  const parsed = parseMoney(price);
  const b = parsed != null && !Number.isNaN(parsed) ? breakdown({ price: parsed, tax_percent: taxed ? taxPct : 0 }, commissionPct) : null;
  return (
    <div>
      <label className="label" htmlFor="price">Service price <span className="font-normal text-navy/50">(before tax)</span></label>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-navy/60">$</span>
        <input
          className="field pl-8"
          id="price"
          name="price"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="89.99"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </div>
      <label className="mt-2 flex items-center gap-3 rounded-2xl bg-sky p-3 text-sm font-bold">
        <input type="checkbox" name="taxed" checked={taxed} onChange={(e) => setTaxed(e.target.checked)} className="h-5 w-5 accent-brand" />
        Add NYC sales tax ({taxPct}%)
        <span className="font-normal text-navy/50">— untick only for tax-exempt jobs, e.g. service dogs</span>
      </label>
      {b && <PriceBreakdown b={b} view="admin" commissionPct={commissionPct} />}
      {parsed != null && Number.isNaN(parsed) && <p className="mt-1 text-sm font-semibold text-red-700">Use a price like 89.99</p>}
      <p className="mt-1 text-xs text-navy/60">Groomers see this breakdown in the alert and on the job.</p>
    </div>
  );
}
