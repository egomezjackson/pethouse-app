import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { SubmitButton } from "@/components/SubmitButton";
import { WeekNav } from "@/components/ui";
import { sendAvailabilityReminder } from "@/app/actions/admin";
import { addDays, fmtDate, fmtWindow, jobName, planningWeek, todayISO, weekStart } from "@/lib/format";

export default async function Schedule({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const { supabase, profile } = await requireAdmin();
  const sp = await searchParams;
  const week = sp.week && /^\d{4}-\d{2}-\d{2}$/.test(sp.week) ? weekStart(sp.week) : planningWeek();
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const today = todayISO();

  const [{ data: groomers }, { data: slots }, { data: jobs }] = await Promise.all([
    supabase.from("profiles").select("id,full_name").eq("role", "groomer").eq("status", "approved").order("full_name"),
    supabase.from("availability").select("*").gte("day", days[0]).lte("day", days[6]).order("start_time"),
    supabase
      .from("requests")
      .select("id,confirmed_date,confirmed_start,confirmed_end,dog_name,service,assigned_groomer_id")
      .eq("status", "confirmed")
      .gte("confirmed_date", days[0])
      .lte("confirmed_date", days[6]),
  ]);
  const team = groomers ?? [];
  const name = (id: string) => team.find((g) => g.id === id)?.full_name ?? "Former groomer";
  const posted = new Set((slots ?? []).map((s) => s.groomer_id));
  const missing = team.filter((g) => !posted.has(g.id));

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-5xl px-4 pb-16">
        <h1 className="mt-6 text-3xl font-bold">Team availability</h1>
        <p className="mb-4 text-navy/60">Groomers get an email every Sunday asking for their times for the coming week.</p>
        <WeekNav base="/admin/schedule" week={week} label={`${fmtDate(days[0])} – ${fmtDate(days[6])}`} />

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {days.map((day) => {
            const daySlots = (slots ?? []).filter((s) => s.day === day);
            const dayJobs = (jobs ?? []).filter((j) => j.confirmed_date === day);
            return (
              <div key={day} className={`card ${day === today ? "ring-2 ring-sun" : ""}`}>
                <div className="font-display text-lg font-bold">{fmtDate(day)}</div>
                {daySlots.length === 0 && dayJobs.length === 0 && <p className="mt-1 text-sm text-navy/40">Nobody yet</p>}
                <ul className="mt-2 space-y-1.5">
                  {daySlots.map((s) => (
                    <li key={s.id} className="rounded-xl bg-emerald-50 px-2.5 py-1.5 text-sm">
                      <span className="font-bold">{name(s.groomer_id)}</span>
                      <span className="text-navy/70"> · {fmtWindow(s.start_time, s.end_time)}</span>
                    </li>
                  ))}
                  {dayJobs.map((j) => (
                    <li key={j.id} className="rounded-xl bg-sun/25 px-2.5 py-1.5 text-sm">
                      ✂️ <span className="font-bold">{j.assigned_groomer_id ? name(j.assigned_groomer_id) : ""}</span>
                      <span className="text-navy/70"> · {jobName(j)} {fmtWindow(j.confirmed_start, j.confirmed_end)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="card mt-6">
          <div className="font-bold">Haven&apos;t shared times for this week</div>
          <p className="mt-1 text-sm text-navy/70">{missing.length ? missing.map((m) => m.full_name).join(", ") : "Everyone has 🎉"}</p>
          <form action={sendAvailabilityReminder} className="mt-3">
            <SubmitButton className="btn-ghost btn-sm" pendingText="Sending…">
              📣 Send availability reminder now
            </SubmitButton>
          </form>
        </div>
      </main>
    </>
  );
}
