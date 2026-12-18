import type { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_TAX_PERCENT = 8.875; // NYC combined sales tax (4% state + 4.5% city + 0.375% MCTD)

/** Bruno's money settings. Admin session only (groomers get the commission % via the commission_percent() function). */
export async function getMoneySettings(supabase: SupabaseClient) {
  const { data } = await supabase.from("app_settings").select("key,value").in("key", ["commission_percent", "tax_percent"]);
  const get = (k: string) => data?.find((r) => r.key === k)?.value;
  const c = get("commission_percent");
  const t = get("tax_percent");
  return {
    commissionPct: c ? Number(c) : null,
    taxPct: t ? Number(t) : DEFAULT_TAX_PERCENT,
  };
}
