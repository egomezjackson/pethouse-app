import { breakdown } from "@/lib/money";

/** Commission Pet House is owed for a job (before sales tax). Kept for older call sites; see lib/money.ts. */
export function commissionOf(
  job: { price?: number | string | null; payout_amount?: number | string | null; tax_percent?: number | string | null },
  pct: number | null,
): number | null {
  return breakdown(job, pct).commission;
}
