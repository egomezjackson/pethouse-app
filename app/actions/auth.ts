"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SUPABASE_KEY, SUPABASE_URL, NOTIFY_EMAIL } from "@/lib/config";
import { emailHtml, sendEmail } from "@/lib/email";
import { pushToAdmins } from "@/lib/push";

export type FormState = { error?: string; ok?: string } | undefined;

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  });
  if (error) return { error: "Wrong email or password." };
  redirect("/dashboard");
}

export async function signUp(_: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const full_name = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  const res = await fetch(`${SUPABASE_URL}/functions/v1/account`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
    body: JSON.stringify({ action: "signup", email, password, full_name, phone }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) return { error: body.error || "Could not create the account." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Account created. Please log in." };

  const pay_method = String(formData.get("pay_method") ?? "").trim();
  const pay_handle = String(formData.get("pay_handle") ?? "").trim();
  if (pay_method || pay_handle) {
    const { data: me } = await supabase.auth.getUser();
    if (me.user) await supabase.from("profiles").update({ pay_method: pay_method || null, pay_handle: pay_handle || null }).eq("id", me.user.id);
  }

  await pushToAdmins(supabase, { title: "New groomer sign-up", body: `${full_name} wants to join. Tap to approve.`, url: "/admin/team" });

  await sendEmail({
    to: NOTIFY_EMAIL,
    subject: `New groomer sign-up: ${full_name}`,
    html: emailHtml({
      title: "A new groomer signed up",
      intro: "Approve them so they can see jobs and share availability.",
      rows: [
        ["Name", full_name],
        ["Email", email],
        ["Phone", phone],
        ["Gets paid by", [String(formData.get("pay_method") ?? ""), String(formData.get("pay_handle") ?? "")].filter(Boolean).join(": ")],
      ],
      cta: { text: "Review team", path: "/admin/team" },
    }),
  });
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
