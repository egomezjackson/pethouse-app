"use server";

import { revalidatePath } from "next/cache";
import { requireGroomer } from "@/lib/auth";
import { emailHtml, sendEmail } from "@/lib/email";
import { NOTIFY_EMAIL } from "@/lib/config";
import { pushToAdmins } from "@/lib/push";
import { logEvent } from "@/lib/events";
import { addDays, fmtDate, fmtDateLong, fmtWindow, jobName } from "@/lib/format";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function respond(f: FormData) {
  const { supabase, profile } = await requireGroomer();
  const request_id = s(f, "request_id");
  const kind = s(f, "kind") === "propose" ? "propose" : "accept";
  const row = {
    request_id,
    groomer_id: profile.id,
    kind,
    proposed_date: kind === "propose" ? s(f, "date") : null,
    proposed_start: kind === "propose" ? s(f, "start") : null,
    proposed_end: kind === "propose" ? s(f, "end") : null,
    message: s(f, "message") || null,
  };
  if (kind === "propose" && (!row.proposed_date || !row.proposed_start || !row.proposed_end)) {
    throw new Error("Please pick a date, start and end time for your proposal.");
  }
  if (kind === "propose" && row.proposed_end! <= row.proposed_start!) {
    throw new Error("The end time must be after the start time.");
  }
  const { error } = await supabase.from("responses").upsert(row, { onConflict: "request_id,groomer_id" });
  if (error) throw new Error(error.message.includes("row-level") ? "This job is no longer open." : error.message);

  await logEvent(
    supabase,
    request_id,
    kind === "accept" ? "answered" : "proposed",
    kind === "accept"
      ? `${profile.full_name} said yes`
      : `${profile.full_name} proposed ${fmtDate(row.proposed_date)}, ${fmtWindow(row.proposed_start, row.proposed_end)}${row.message ? ` — “${row.message}”` : ""}`,
  );
  const { data: job } = await supabase.from("requests").select("*").eq("id", request_id).single();
  if (job) {
    const when =
      kind === "accept"
        ? `${fmtDateLong(job.preferred_date)}, ${fmtWindow(job.window_start, job.window_end)}`
        : `${fmtDateLong(row.proposed_date)}, ${fmtWindow(row.proposed_start, row.proposed_end)}`;
    await pushToAdmins(supabase, {
      title: kind === "accept" ? `${profile.full_name} can take it ✅` : `${profile.full_name} proposed a time 🕑`,
      body: `${jobName(job)} · ${when}`,
      url: `/admin/jobs/${request_id}`,
    });
    await sendEmail({
      to: NOTIFY_EMAIL,
      subject: `${profile.full_name} ${kind === "accept" ? "can take" : "proposed a time for"} ${jobName(job)} (${fmtDate(job.preferred_date)})`,
      html: emailHtml({
        title: kind === "accept" ? `${profile.full_name} can take it ✅` : `${profile.full_name} proposed another time`,
        rows: [
          ["Job", [job.service, job.dog_name].filter(Boolean).join(" · ")],
          ["Requested", `${fmtDateLong(job.preferred_date)}, ${fmtWindow(job.window_start, job.window_end)}`],
          [kind === "accept" ? "Can do" : "Proposed", when],
          ["Message", row.message],
          ["Phone", profile.phone],
        ],
        cta: { text: "Review and confirm", path: `/admin/jobs/${request_id}` },
      }),
    });
  }
  revalidatePath("/groomer");
}

export async function withdraw(f: FormData) {
  const { supabase, profile } = await requireGroomer();
  await supabase.from("responses").delete().eq("request_id", s(f, "request_id")).eq("groomer_id", profile.id);
  await logEvent(supabase, s(f, "request_id"), "withdrew", `${profile.full_name} withdrew their answer`);
  revalidatePath("/groomer");
}

export async function addAvailability(f: FormData) {
  const { supabase, profile } = await requireGroomer();
  const start = s(f, "start");
  const end = s(f, "end");
  if (!start || !end || end <= start) throw new Error("The end time must be after the start time.");
  const days = f.getAll("day").map(String).filter(Boolean);
  if (!days.length) throw new Error("Pick at least one day.");
  const { error } = await supabase
    .from("availability")
    .insert(days.map((day) => ({ groomer_id: profile.id, day, start_time: start, end_time: end, note: s(f, "note") || null })));
  if (error) throw new Error(error.message);
  revalidatePath("/groomer/availability");
}

export async function deleteAvailability(f: FormData) {
  const { supabase, profile } = await requireGroomer();
  await supabase.from("availability").delete().eq("id", s(f, "id")).eq("groomer_id", profile.id);
  revalidatePath("/groomer/availability");
}

export async function copyPreviousWeek(f: FormData) {
  const { supabase, profile } = await requireGroomer();
  const week = s(f, "week");
  const { data: prev } = await supabase
    .from("availability")
    .select("day,start_time,end_time,note")
    .eq("groomer_id", profile.id)
    .gte("day", addDays(week, -7))
    .lte("day", addDays(week, -1));
  if (!prev?.length) throw new Error("You didn't have any times last week to copy.");
  const { error } = await supabase.from("availability").insert(
    prev.map((a) => ({ groomer_id: profile.id, day: addDays(a.day, 7), start_time: a.start_time, end_time: a.end_time, note: a.note })),
  );
  if (error) throw new Error(error.message);
  revalidatePath("/groomer/availability");
}

export async function checkIn(f: FormData) {
  const { supabase } = await requireGroomer();
  const { error } = await supabase.rpc("groomer_check_in", { p_request: s(f, "request_id") });
  if (error) throw new Error(error.message);
  revalidatePath("/groomer");
}

export async function completeJob(f: FormData) {
  const { supabase, profile } = await requireGroomer();
  const id = s(f, "request_id");
  const photos = f.get("photos") === "on";
  const { error } = await supabase.rpc("groomer_complete", { p_request: id, p_note: s(f, "note"), p_photos: photos });
  if (error) throw new Error(error.message);
  const { data: job } = await supabase.from("requests").select("*").eq("id", id).single();
  if (job) {
    await pushToAdmins(supabase, {
      title: `Job done ✅ ${profile.full_name}`,
      body: `${jobName(job)} · ${fmtDate(job.confirmed_date ?? job.preferred_date)}${photos ? " · photos taken" : " · no photos"}`,
      url: `/admin/jobs/${id}`,
    });
  }
  revalidatePath("/groomer");
}

export async function updateProfile(_: { error?: string; ok?: string } | undefined, f: FormData) {
  const { supabase, profile } = await requireGroomer();
  const full_name = s(f, "full_name");
  if (!full_name) return { error: "Please enter your name." };
  const { error } = await supabase
    .from("profiles")
    .update({ full_name, phone: s(f, "phone") || null, pay_method: s(f, "pay_method") || null, pay_handle: s(f, "pay_handle") || null })
    .eq("id", profile.id);
  if (error) return { error: error.message };
  revalidatePath("/groomer/profile");
  return { ok: "Saved." };
}
