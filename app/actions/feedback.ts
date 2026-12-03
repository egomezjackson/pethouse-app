"use server";

import { revalidatePath } from "next/cache";
import { getSession, requireAdmin } from "@/lib/auth";
import { emailHtml, sendEmail } from "@/lib/email";
import { pushToAdmins } from "@/lib/push";
import { NOTIFY_EMAIL } from "@/lib/config";
import type { FormState } from "@/app/actions/auth";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function submitFeedback(_: FormState, f: FormData): Promise<FormState> {
  const { supabase, user, profile } = await getSession();
  const kind = s(f, "kind") === "problem" ? "problem" : "suggestion";
  const message = s(f, "message");
  if (!message) return { error: "Please write a message." };
  const { error } = await supabase.rpc("submit_feedback", {
    p_kind: kind,
    p_message: message,
    p_name: s(f, "name"),
    p_contact: s(f, "contact"),
    p_page: s(f, "page"),
  });
  if (error) return { error: error.message };

  const who = profile?.full_name || s(f, "name") || "Someone";
  const label = kind === "problem" ? "Problem reported" : "New suggestion";
  if (user) {
    await pushToAdmins(supabase, { title: `${label} 💬`, body: `${who}: ${message.slice(0, 120)}`, url: "/admin/feedback" });
  }
  await sendEmail({
    to: NOTIFY_EMAIL,
    subject: `${label} from ${who}`,
    html: emailHtml({
      title: label,
      rows: [
        ["From", who],
        ["Contact", profile?.email || s(f, "contact")],
        ["Phone", profile?.phone],
        ["Page", s(f, "page")],
        ["Message", message],
      ],
      cta: { text: "Open feedback", path: "/admin/feedback" },
    }),
  });
  return { ok: "Sent to Bruno. Thank you!" };
}

export async function setFeedbackStatus(f: FormData) {
  const { supabase } = await requireAdmin();
  await supabase
    .from("feedback")
    .update({ status: s(f, "status") === "resolved" ? "resolved" : "open" })
    .eq("id", s(f, "id"));
  revalidatePath("/admin/feedback");
}
