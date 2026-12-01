"use server";

import { getSession } from "@/lib/auth";
import { sendPush } from "@/lib/push";

type Sub = { endpoint: string; keys: { p256dh: string; auth: string } };

export async function saveSubscription(sub: Sub) {
  const { supabase, user } = await getSession();
  if (!user) throw new Error("Please log in again.");
  await supabase.rpc("remove_push_endpoint", { p_endpoint: sub.endpoint });
  const { error } = await supabase
    .from("push_subscriptions")
    .insert({ user_id: user.id, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth });
  if (error) throw new Error(error.message);
  await sendPush(supabase, [{ endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth }], {
    title: "Alerts are on 🐾",
    body: "You'll get Pet House updates on this device.",
    url: "/dashboard",
  });
}

export async function removeSubscription(endpoint: string) {
  const { supabase, user } = await getSession();
  if (!user) return;
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint).eq("user_id", user.id);
}
