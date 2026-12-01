import { requireGroomer } from "@/lib/auth";
import { Header } from "@/components/Header";
import { SubmitButton } from "@/components/SubmitButton";
import { WeekNav } from "@/components/ui";
import { addAvailability, copyPreviousWeek, deleteAvailability } from "@/app/actions/groomer";
import { addDays, fmtDate, fmtWindow, planningWeek, todayISO, weekStart } from "@/lib/format";

export default async function MyAvailability({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const { supabase, profile } = await requireGroomer();
  const sp = await searchParams;
  const week = sp.week && /^\d{4}-\d{2}-\d{2}$/.test(sp.week) ? weekStart(sp.week) : planningWeek();
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const today = todayISO();
  const { data: slots } = await supabase
    .from("availability")
    .select("*")
    .eq("groomer_id", profile.id)
    .gte("day", days[0])
    .lte("day", days[6])
    .order("start_time");

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-3xl px-4 pb-16">
        <h1 className="mt-6 text-3xl font-bold">My availability</h1>
        <p className="mb-4 text-navy/60">Add the times you can work. Bruno sees this when he sends out jobs.</p>
        <WeekNav base="/groomer/availability" week={week} label={`${fmtDate(days[0])} – ${fmtDate(days[6])}`} />

        <form action={addAvailability} className="card mt-4">
          <div className="font-bold">Add times</div>
          <p className="mb-3 text-sm text-navy/60">Tick one or more days, then set the hours.</p>
          <div className="flex flex-wrap gap-2">
            {days.map((d) => (
              <label key={d} className={`cursor-pointer ${d < today ? "pointer-events-none opacity-40" : ""}`}>
                <input type="checkbox" name="day" value={d} className="peer sr-only" disabled={d < today} />
                <span className="inline-block rounded-full bg-sky px-3.5 py-2 text-sm font-bold ring-1 ring-navy/10 peer-checked:bg-brand peer-checked:text-white">
                  {fmtDate(d).split(",")[0]} {new Date(d + "T12:00:00Z").getUTCDate()}
                </span>
              </label>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div>
              <label className="label">From</label>
              <input className="field" type="time" name="start" step={900} defaultValue="09:00" required />
            </div>
            <div>
              <label className="label">To</label>
              <input className="field" type="time" name="end" step={900} defaultValue="17:00" required />
            </div>
          </div>
          <input className="field mt-2" name="note" placeholder="Note (optional), e.g. only small dogs" />
          <SubmitButton className="btn-sun mt-3 w-full">Add</SubmitButton>
        </form>

        <div className="mt-4 space-y-2">
          {days.map((d) => {
            const daySlots = (slots ?? []).filter((s) => s.day === d);
            return (
              <div key={d} className="card flex flex-wrap items-center gap-3 py-3">
                <div className="w-28 font-display font-bold">{fmtDate(d)}</div>
                <div className="flex flex-1 flex-wrap gap-2">
                  {daySlots.length === 0 && <span className="text-sm text-navy/40">Not available</span>}
                  {daySlots.map((s) => (
                    <form key={s.id} action={deleteAvailability} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 py-1 pl-3 pr-1 text-sm font-semibold">
                      {fmtWindow(s.start_time, s.end_time)}
                      {s.note && <span className="font-normal text-navy/60">· {s.note}</span>}
                      <input type="hidden" name="id" value={s.id} />
                      <button className="ml-1 h-6 w-6 rounded-full text-navy/50 hover:bg-white" aria-label="Remove">×</button>
                    </form>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {(slots ?? []).length === 0 && (
          <form action={copyPreviousWeek} className="mt-4">
            <input type="hidden" name="week" value={week} />
            <SubmitButton className="btn-ghost btn-sm" pendingText="Copying…">↻ Same as last week</SubmitButton>
          </form>
        )}
      </main>
    </>
  );
}
