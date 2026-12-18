/**
 * Money breakdown for a job. All math is done in whole cents so totals never drift by a penny.
 *
 *   price (what Bruno enters, before tax)
 * + sales tax (price × job's tax %)          → collected by the groomer, sent to Pet House
 * = client pays the groomer
 *
 *   commission (price × commission %, or a per-job override) → sent to Pet House
 *   groomer keeps = price − commission
 *   groomer sends Pet House = commission + sales tax
 */
export type Priced = {
  price?: number | string | null;
  tax_percent?: number | string | null;
  payout_amount?: number | string | null;
};

export type Breakdown = {
  price: number | null;
  taxPct: number | null; // null = no tax recorded, 0 = tax-exempt
  tax: number;
  clientPays: number | null;
  commission: number | null;
  groomerKeeps: number | null;
  toPetHouse: number | null;
};

const num = (v: number | string | null | undefined) => (v === null || v === undefined || v === "" ? null : Number(v));
const toCents = (n: number) => Math.round(n * 100);

export function breakdown(job: Priced, commissionPct: number | null): Breakdown {
  const price = num(job.price);
  const taxPct = num(job.tax_percent);
  const priceC = price == null ? null : toCents(price);
  const taxC = priceC != null && taxPct ? Math.round((priceC * taxPct) / 100) : 0;
  const override = num(job.payout_amount);
  const commC = override != null ? toCents(override) : priceC != null && commissionPct != null ? Math.round((priceC * commissionPct) / 100) : null;
  return {
    price,
    taxPct,
    tax: taxC / 100,
    clientPays: priceC == null ? null : (priceC + taxC) / 100,
    commission: commC == null ? null : commC / 100,
    groomerKeeps: priceC != null && commC != null ? (priceC - commC) / 100 : null,
    toPetHouse: commC != null ? (commC + taxC) / 100 : taxC ? taxC / 100 : null,
  };
}

/** "NYC sales tax (8.875%)" / "Tax-exempt" / "" */
export function taxLabel(taxPct: number | null) {
  if (taxPct == null) return "";
  if (taxPct === 0) return "Tax-exempt";
  return `NYC sales tax (${Number(taxPct.toFixed(3))}%)`;
}
