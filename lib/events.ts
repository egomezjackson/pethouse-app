import type { SupabaseClient } from "@supabase/supabase-js";

/** Records one line in a job's history. Never blocks the action if it fails. */
export async function logEvent(supabase: SupabaseClient, requestId: string, kind: string, detail: string) {
  try {
    await supabase.rpc("log_job_event", { p_request: requestId, p_kind: kind, p_detail: detail });
  } catch (err) {
    console.error("[history log failed]", err);
  }
}
