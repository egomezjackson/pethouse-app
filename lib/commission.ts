/** Commission Pet House is owed for a job: a per-job override, otherwise price × default %. Rounded to cents. */
export function commissionOf(
  job: { price?: number | string | null; payout_amount?: number | string | null },
  pct: number | null,
): number | null {
  if (job.payout_amount != null && job.payout_amount !== "") return Number(job.payout_amount);
  if (pct == null || job.price == null || job.price === "") return null;
  return Math.round(Number(job.price) * pct) / 100;
}
