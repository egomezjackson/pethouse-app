import * as webpush from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NOTIFY_EMAIL, VAPID_PUBLIC_KEY } from "@/lib/config";

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type PushPayload = { title: string; body: string; url: string };

/** Sends a phone/desktop alert to each device. Needs the VAPID_PRIVATE_KEY env variable. */
export async function sendPush(supabase: SupabaseClient, targets: PushTarget[], payload: PushPayload) {
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!priv || !targets.length) return;
  webpush.setVapidDetails(`mailto:${NOTIFY_EMAIL}`, VAPID_PUBLIC_KEY, priv);
  await Promise.all(
    targets.map(async (t) => {
      try {
        await webpush.sendNotification(
          { endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } },
          JSON.stringify(payload),
          { TTL: 60 * 60 * 24, urgency: "high" },
        );
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await supabase.rpc("remove_push_endpoint", { p_endpoint: t.endpoint });
        else console.error("[push failed]", code, (err as Error).message);
      }
    }),
  );
}

/** Alert specific team members (works from Bruno's session). */
export async function pushToUsers(supabase: SupabaseClient, userIds: string[], payload: PushPayload) {
  if (!userIds.length) return;
  const { data } = await supabase.from("push_subscriptions").select("endpoint,p256dh,auth").in("user_id", userIds);
  await sendPush(supabase, (data ?? []) as PushTarget[], payload);
}

/** Alert Bruno (all admins) — works from any signed-in team member. */
export async function pushToAdmins(supabase: SupabaseClient, payload: PushPayload) {
  const { data } = await supabase.rpc("push_admin_targets");
  await sendPush(supabase, (data ?? []) as PushTarget[], payload);
}
