import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { NOTIFY_EMAIL, SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";
import { emailHtml, sendEmail } from "@/lib/email";
import { addDays, fmtDate, planningWeek } from "@/lib/format";
import { sendPush, type PushTarget } from "@/lib/push";

// Runs every Sunday (see vercel.json). Vercel sends "Authorization: Bearer <CRON_SECRET>".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("weekly_recipients", { p_secret: secret });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const groomers = (data ?? []) as { email: string; full_name: string; has_next_week: boolean }[];
  const week = planningWeek();
  const range = `${fmtDate(week)} – ${fmtDate(addDays(week, 6))}`;

  const { data: devices } = await supabase.rpc("weekly_push_targets", { p_secret: secret });
  await sendPush(supabase, (devices ?? []) as PushTarget[], {
    title: "When can you groom this week? 📅",
    body: `Add your times for ${range}.`,
    url: `/groomer/availability?week=${week}`,
  });

  await sendEmail({
    bcc: groomers.map((g) => g.email),
    subject: `When can you groom this week? (${range})`,
    html: emailHtml({
      title: "Share your availability for the week 🐾",
      intro: `Happy Sunday! Please add the days and times you can work ${range}. Bruno uses it to send you jobs.`,
      cta: { text: "Add my availability", path: `/groomer/availability?week=${week}` },
    }),
  });

  await sendEmail({
    to: NOTIFY_EMAIL,
    subject: `Weekly availability reminder sent (${groomers.length} groomers)`,
    html: emailHtml({
      title: "Sunday reminder sent",
      intro: `Your groomers were asked for their availability for ${range}.`,
      rows: [
        ["Already shared", groomers.filter((g) => g.has_next_week).map((g) => g.full_name).join(", ") || "Nobody yet"],
        ["Not yet", groomers.filter((g) => !g.has_next_week).map((g) => g.full_name).join(", ") || "Everyone has"],
      ],
      cta: { text: "See team availability", path: `/admin/schedule?week=${week}` },
    }),
  });

  return NextResponse.json({ ok: true, groomers: groomers.length });
}
