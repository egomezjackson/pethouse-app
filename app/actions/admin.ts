"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { emailHtml, sendEmail } from "@/lib/email";
import { fmtDateLong, fmtWindow, planningWeek, fmtDate, addDays, jobName, fmtPrice } from "@/lib/format";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";
import type { FormState } from "@/app/actions/auth";
import { pushToUsers } from "@/lib/push";
import { logEvent } from "@/lib/events";
import type { SupabaseClient } from "@supabase/supabase-js";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

type Job = {
  id: string;
  dog_name: string | null;
  dog_breed: string | null;
  dog_size: string | null;
  service: string;
  area: string | null;
  preferred_date: string;
  window_start: string;
  window_end: string;
  notes: string | null;
  status: string;
  price: number | string | null;
};

function jobRows(job: Job): [string, string | null][] {
  return [
    ["When", `${fmtDateLong(job.preferred_date)}, ${fmtWindow(job.window_start, job.window_end)}`],
    ["Service", job.service],
    ["Price", fmtPrice(job.price)],
    ["Dog", [job.dog_name, job.dog_breed, job.dog_size].filter(Boolean).join(" · ")],
    ["Area", job.area],
    ["Notes", job.notes],
  ];
}

async function notifyGroomers(
  supabase: SupabaseClient,
  job: Job,
  groomers: { id: string; email: string }[],
  resend: boolean,
) {
  await pushToUsers(
    supabase,
    groomers.map((g) => g.id),
    {
      title: `${resend ? "Reminder: " : ""}New job ${fmtDate(job.preferred_date)} 🐾`,
      body: `${[fmtPrice(job.price), job.service, fmtWindow(job.window_start, job.window_end), job.area].filter(Boolean).join(" · ")}. Tap to take it.`,
      url: "/groomer",
    },
  );
  await sendEmail({
    bcc: groomers.map((g) => g.email),
    subject: `${resend ? "Reminder: " : ""}New grooming job ${fmtDate(job.preferred_date)}, ${fmtWindow(job.window_start, job.window_end)}${job.price != null ? ` · ${fmtPrice(job.price)}` : ""}`,
    html: emailHtml({
      title: "New grooming job available 🐾",
      intro: "Can you take it? Accept it or propose a time that works for you.",
      rows: jobRows(job),
      cta: { text: "Take it or propose a time", path: "/groomer" },
    }),
  });
}

export async function createJob(_: FormState, f: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const { data: id, error } = await supabase.rpc("create_job", {
    p_client: s(f, "client"),
    p_dog_name: s(f, "dog_name"),
    p_dog_breed: s(f, "dog_breed"),
    p_dog_size: s(f, "dog_size"),
    p_service: s(f, "service"),
    p_area: s(f, "area"),
    p_date: s(f, "date"),
    p_start: s(f, "start"),
    p_end: s(f, "end"),
    p_notes: s(f, "notes"),
    p_price: s(f, "price") === "" ? null : Number(s(f, "price")),
    p_address: s(f, "address"),
  });
  if (error) return { error: error.message };
  const priceIn = s(f, "price");
  await logEvent(supabase, id as string, "created", `Job created${priceIn ? ` · ${fmtPrice(priceIn)}` : ""}`);

  if (f.get("send_now") === "on") {
    const { data: groomers } = await supabase
      .from("profiles")
      .select("id,email")
      .eq("role", "groomer")
      .eq("status", "approved");
    const { data: job } = await supabase
      .from("requests")
      .update({ status: "open", sent_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    if (job) {
      await notifyGroomers(supabase, job as Job, groomers ?? [], false);
      await logEvent(supabase, id as string, "sent", `Sent to ${(groomers ?? []).length} groomer${(groomers ?? []).length === 1 ? "" : "s"}`);
    }
  }
  revalidatePath("/admin");
  redirect(`/admin/jobs/${id}`);
}

export async function sendJob(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = s(f, "id");
  const chosen = f.getAll("groomer").map(String);
  let q = supabase.from("profiles").select("id,email").eq("role", "groomer").eq("status", "approved");
  if (chosen.length) q = q.in("id", chosen);
  const { data: groomers } = await q;
  const { data: before } = await supabase.from("requests").select("status").eq("id", id).single();
  const { data: job, error } = await supabase
    .from("requests")
    .update({ status: "open", sent_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  await notifyGroomers(supabase, job as Job, groomers ?? [], before?.status === "open");
  const n = (groomers ?? []).length;
  await logEvent(supabase, id, "sent", `${before?.status === "open" ? "Sent again" : "Sent"} to ${n} groomer${n === 1 ? "" : "s"}`);
  revalidatePath(`/admin/jobs/${id}`);
  revalidatePath("/admin");
}

async function finalize(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  id: string,
  groomerId: string,
  date: string,
  start: string,
  end: string,
) {
  const { data: job, error } = await supabase
    .from("requests")
    .update({
      status: "confirmed",
      assigned_groomer_id: groomerId,
      confirmed_date: date,
      confirmed_start: start,
      confirmed_end: end,
      confirmed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);

  await supabase.from("responses").update({ status: "selected" }).eq("request_id", id).eq("groomer_id", groomerId);
  const { data: others } = await supabase
    .from("responses")
    .update({ status: "declined" })
    .eq("request_id", id)
    .neq("groomer_id", groomerId)
    .select("groomer_id");

  const ids = [groomerId, ...(others ?? []).map((o) => o.groomer_id)];
  const { data: people } = await supabase.from("profiles").select("id,email,full_name").in("id", ids);
  const chosen = people?.find((p) => p.id === groomerId);
  const { data: contact } = await supabase.from("request_contacts").select("address").eq("request_id", id).maybeSingle();
  await logEvent(supabase, id, "confirmed", `Confirmed with ${chosen?.full_name ?? "a groomer"} for ${fmtDate(date)}, ${fmtWindow(start, end)}`);
  const j = job as Job;
  if (chosen) {
    await pushToUsers(supabase, [groomerId], {
      title: "✅ You're confirmed!",
      body: `${[fmtPrice(j.price), j.service, j.dog_name].filter(Boolean).join(" · ")} · ${fmtDate(date)}, ${fmtWindow(start, end)}`,
      url: "/groomer",
    });
    await sendEmail({
      to: chosen.email,
      subject: `✅ Confirmed: ${jobName(j)} on ${fmtDate(date)}, ${fmtWindow(start, end)}`,
      html: emailHtml({
        title: `You're confirmed, ${chosen.full_name.split(" ")[0]}!`,
        intro: "Bruno confirmed this job for you. Details below.",
        rows: [
          ["Confirmed time", `${fmtDateLong(date)}, ${fmtWindow(start, end)}`],
          ["Address", contact?.address],
          ...jobRows(j).slice(1),
        ],
        cta: { text: "See my jobs", path: "/groomer" },
      }),
    });
  }
  const otherEmails = (people ?? []).filter((p) => p.id !== groomerId).map((p) => p.email);
  revalidatePath(`/admin/jobs/${id}`);
  revalidatePath("/admin");
}

export async function confirmResponse(f: FormData) {
  const { supabase } = await requireAdmin();
  const { data: r, error } = await supabase
    .from("responses")
    .select("*, request:requests(*)")
    .eq("id", s(f, "response_id"))
    .single();
  if (error || !r) throw new Error("Response not found");
  const job = r.request as Job;
  const date = r.kind === "propose" ? r.proposed_date : job.preferred_date;
  const start = r.kind === "propose" ? r.proposed_start : job.window_start;
  const end = r.kind === "propose" ? r.proposed_end : job.window_end;
  await finalize(supabase, job.id, r.groomer_id, date, start, end);
}

export async function assignDirect(f: FormData) {
  const { supabase } = await requireAdmin();
  await finalize(supabase, s(f, "id"), s(f, "groomer_id"), s(f, "date"), s(f, "start"), s(f, "end"));
}

export async function setJobStatus(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = s(f, "id");
  const status = s(f, "status");
  if (!["new", "open", "cancelled", "completed"].includes(status)) throw new Error("Bad status");
  const { data: before } = await supabase.from("requests").select("*").eq("id", id).single();
  const patch: Record<string, unknown> = { status };
  if (status === "new" || status === "open") {
    Object.assign(patch, { assigned_groomer_id: null, confirmed_date: null, confirmed_start: null, confirmed_end: null, confirmed_at: null });
    await supabase.from("responses").update({ status: "pending" }).eq("request_id", id);
  }
  const { error } = await supabase.from("requests").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
  const label: Record<string, string> = {
    cancelled: "Job cancelled",
    completed: "Marked as done",
    open: "Reopened (confirmation undone)",
    new: "Moved back to not sent",
  };
  await logEvent(supabase, id, status, label[status]);

  // Tell the assigned groomer (only) when a confirmed job is cancelled. Others see it in the app.
  if (status === "cancelled" && before?.status === "confirmed" && before.assigned_groomer_id) {
    const job = before as Job & { confirmed_date: string | null };
    const { data: g } = await supabase.from("profiles").select("id,email").eq("id", before.assigned_groomer_id).single();
    const when = fmtDate(job.confirmed_date ?? job.preferred_date);
    await pushToUsers(supabase, [before.assigned_groomer_id], { title: "Job cancelled", body: `${jobName(job)} on ${when} was cancelled.`, url: "/groomer" });
    if (g) {
      await sendEmail({
        to: g.email,
        subject: `Cancelled: ${jobName(job)} on ${when}`,
        html: emailHtml({ title: "This job was cancelled", intro: "No need to go. Thanks for being ready!", rows: jobRows(job).slice(0, 3) }),
      });
    }
  }
  revalidatePath(`/admin/jobs/${id}`);
  revalidatePath("/admin");
}

export async function updateJob(_: FormState, f: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = s(f, "id");
  const date = s(f, "date");
  const start = s(f, "start");
  const end = s(f, "end");
  const service = s(f, "service");
  const price = s(f, "price") === "" ? null : Number(s(f, "price"));
  if (!service) return { error: "Please choose a service." };
  if (!date || !start || !end || end <= start) return { error: "The end of the time window must be after the start." };
  if (price !== null && (!Number.isFinite(price) || price < 0)) return { error: "Please enter a valid price." };

  const { data: before } = await supabase.from("requests").select("*").eq("id", id).single();
  if (!before) return { error: "Job not found." };
  const patch: Record<string, unknown> = {
    preferred_date: date,
    window_start: start,
    window_end: end,
    service,
    price,
    dog_name: s(f, "dog_name") || null,
    dog_breed: s(f, "dog_breed") || null,
    dog_size: s(f, "dog_size") || null,
    area: s(f, "area") || null,
    notes: s(f, "notes") || null,
  };
  // For a confirmed job, the times Bruno edits are the appointment itself.
  if (before.status === "confirmed") Object.assign(patch, { confirmed_date: date, confirmed_start: start, confirmed_end: end });
  const { data: job, error } = await supabase.from("requests").update(patch).eq("id", id).select().single();
  if (error) return { error: error.message };

  const oldDate = before.status === "confirmed" ? before.confirmed_date : before.preferred_date;
  const oldStart = String(before.status === "confirmed" ? before.confirmed_start : before.window_start).slice(0, 5);
  const oldEnd = String(before.status === "confirmed" ? before.confirmed_end : before.window_end).slice(0, 5);
  const changes: string[] = [];
  if (oldDate !== date || oldStart !== start.slice(0, 5) || oldEnd !== end.slice(0, 5))
    changes.push(`time ${fmtDate(oldDate)} ${fmtWindow(oldStart, oldEnd)} → ${fmtDate(date)} ${fmtWindow(start, end)}`);
  const oldPrice = before.price == null ? null : Number(before.price);
  if (oldPrice !== price) changes.push(`price ${fmtPrice(oldPrice) || "none"} → ${fmtPrice(price) || "none"}`);
  if (before.service !== service) changes.push(`service → ${service}`);
  for (const [k, lbl] of [["dog_name", "dog's name"], ["dog_breed", "breed"], ["dog_size", "size"], ["area", "area"], ["notes", "notes"]] as const) {
    if ((before[k] ?? "") !== (patch[k] ?? "")) changes.push(lbl);
  }
  if (changes.length) await logEvent(supabase, id, "edited", `Edited: ${changes.join("; ")}`);

  const client = s(f, "client");
  const address = s(f, "address");
  const { data: oldContact } = await supabase.from("request_contacts").select("address").eq("request_id", id).maybeSingle();
  if (client || address) await supabase.from("request_contacts").upsert({ request_id: id, owner_name: client, address: address || null });
  else await supabase.from("request_contacts").delete().eq("request_id", id);
  if ((oldContact?.address ?? "") !== address) {
    await logEvent(supabase, id, "edited", address ? "Address updated" : "Address removed");
  }

  const canNotify = before.status === "open" || (before.status === "confirmed" && !!before.assigned_groomer_id);
  if (f.get("notify") === "on" && canNotify) {
    let q = supabase.from("profiles").select("id,email").eq("status", "approved").eq("role", "groomer");
    q = before.status === "confirmed" ? q.eq("id", before.assigned_groomer_id!) : q;
    const { data: people } = await q;
    const j = job as Job;
    const summary = [fmtPrice(j.price), j.service, `${fmtDate(date)} ${fmtWindow(start, end)}`].filter(Boolean).join(" · ");
    await pushToUsers(
      supabase,
      (people ?? []).map((p) => p.id),
      { title: `Job updated: ${jobName(j)}`, body: summary, url: "/groomer" },
    );
    await sendEmail({
      bcc: (people ?? []).map((p) => p.email),
      subject: `Updated: ${jobName(j)} on ${fmtDate(date)}`,
      html: emailHtml({
        title: "A job was updated",
        intro: "Bruno changed some details. Here's the latest.",
        rows: before.status === "confirmed" && address ? [...jobRows(j), ["Address", address]] : jobRows(j),
        cta: { text: "See the job", path: "/groomer" },
      }),
    });
  }
  revalidatePath(`/admin/jobs/${id}`);
  revalidatePath("/admin");
  revalidatePath("/groomer");
  redirect(`/admin/jobs/${id}`);
}

export async function deleteJob(f: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("requests").delete().eq("id", s(f, "id"));
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
  redirect("/admin");
}

export async function setGroomerStatus(f: FormData) {
  const { supabase } = await requireAdmin();
  const status = s(f, "status");
  if (!["approved", "inactive", "pending"].includes(status)) throw new Error("Bad status");
  const { data: p, error } = await supabase
    .from("profiles")
    .update({ status })
    .eq("id", s(f, "id"))
    .select()
    .single();
  if (error) throw new Error(error.message);
  if (status === "approved" && p) {
    await pushToUsers(supabase, [p.id], { title: "You're approved 🎉", body: "Welcome to the Pet House team!", url: "/groomer" });
    await sendEmail({
      to: p.email,
      subject: "You're approved on Pet House 🎉",
      html: emailHtml({
        title: `Welcome to the team, ${String(p.full_name).split(" ")[0]}!`,
        intro:
          "Bruno approved your account. You'll get an email when there's a new job, and every Sunday a reminder to share your availability for the week.",
        cta: { text: "Share my availability", path: "/groomer/availability" },
      }),
    });
  }
  revalidatePath("/admin/team");
}

export async function resetPassword(_: FormState, f: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/account`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${session?.access_token ?? ""}`,
    },
    body: JSON.stringify({ action: "reset_password", user_id: s(f, "id"), password: s(f, "password") }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) return { error: body.error || "Could not reset the password." };
  return { ok: "Password changed. Send it to them privately." };
}

export async function sendAvailabilityReminder() {
  const { supabase } = await requireAdmin();
  const week = planningWeek();
  const { data: groomers } = await supabase.from("profiles").select("id,email").eq("role", "groomer").eq("status", "approved");
  await pushToUsers(
    supabase,
    (groomers ?? []).map((g) => g.id),
    { title: "When can you groom this week? 📅", body: `Add your times for the week of ${fmtDate(week)}.`, url: `/groomer/availability?week=${week}` },
  );
  await sendEmail({
    bcc: (groomers ?? []).map((g) => g.email),
    subject: `Share your availability for the week of ${fmtDate(week)}`,
    html: emailHtml({
      title: "When can you groom this week? 🐾",
      intro: `Please add the days and times you can work between ${fmtDate(week)} and ${fmtDate(addDays(week, 6))}. It only takes a minute and helps Bruno send you the right jobs.`,
      cta: { text: "Add my availability", path: `/groomer/availability?week=${week}` },
    }),
  });
  revalidatePath("/admin/schedule");
}

export async function markReviewed(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = s(f, "id");
  const undo = s(f, "undo") === "1";
  await supabase.from("requests").update({ reviewed_at: undo ? null : new Date().toISOString() }).eq("id", id);
  await logEvent(supabase, id, "reviewed", undo ? "Review undone" : "Bruno reviewed the job");
  revalidatePath(`/admin/jobs/${id}`);
  revalidatePath("/admin");
}

/** Mark one or more completed jobs as paid (manual record — no money moves). */
export async function markPaid(f: FormData) {
  const { supabase } = await requireAdmin();
  const ids = f.getAll("id").map(String).filter(Boolean);
  const method = s(f, "method") || null;
  const note = s(f, "note") || null;
  const amountRaw = s(f, "amount");
  if (!ids.length) return;
  for (const id of ids) {
    const { data: job } = await supabase.from("requests").select("price,payout_amount").eq("id", id).single();
    const amount =
      ids.length === 1 && amountRaw !== "" ? Number(amountRaw) : job?.payout_amount ?? (job?.price == null ? null : Number(job.price));
    await supabase
      .from("requests")
      .update({ paid_at: new Date().toISOString(), paid_method: method, paid_note: note, payout_amount: amount })
      .eq("id", id);
    await logEvent(supabase, id, "paid", `Marked as paid${amount != null ? ` ${fmtPrice(amount)}` : ""}${method ? ` via ${method}` : ""}${note ? ` — ${note}` : ""}`);
  }
  revalidatePath("/admin/payouts");
  revalidatePath("/admin");
  ids.forEach((id) => revalidatePath(`/admin/jobs/${id}`));
}

export async function unmarkPaid(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = s(f, "id");
  await supabase.from("requests").update({ paid_at: null, paid_method: null, paid_note: null }).eq("id", id);
  await logEvent(supabase, id, "unpaid", "Payment record removed");
  revalidatePath("/admin/payouts");
  revalidatePath(`/admin/jobs/${id}`);
}
