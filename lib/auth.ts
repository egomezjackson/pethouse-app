import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: "admin" | "groomer";
  status: "pending" | "approved" | "inactive";
  created_at: string;
  pay_method: string | null;
  pay_handle: string | null;
};

export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null as Profile | null };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return { supabase, user, profile: (profile as Profile) ?? null };
}

export async function requireAdmin() {
  const s = await getSession();
  if (!s.user) redirect("/login");
  if (s.profile?.role !== "admin" || s.profile.status !== "approved") redirect("/dashboard");
  return s as typeof s & { profile: Profile };
}

export async function requireGroomer() {
  const s = await getSession();
  if (!s.user) redirect("/login");
  if (s.profile?.role !== "groomer" || s.profile.status !== "approved") redirect("/dashboard");
  return s as typeof s & { profile: Profile };
}
