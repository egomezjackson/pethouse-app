import { TZ } from "@/lib/config";

export type JobEvent = { id: string; created_at: string; kind: string; detail: string | null };

const ICON: Record<string, string> = {
  created: "📝",
  sent: "📣",
  answered: "✅",
  proposed: "🕑",
  withdrew: "↩️",
  confirmed: "🤝",
  edited: "✏️",
  cancelled: "✖️",
  completed: "🏁",
  open: "↺",
  new: "↺",
  arrived: "📍",
  reviewed: "👍",
  paid: "💵",
  unpaid: "↩️",
};

export function Timeline({ events }: { events: JobEvent[] }) {
  if (!events.length) return <p className="text-sm text-navy/50">Nothing recorded yet.</p>;
  return (
    <ol className="relative ml-3 border-l-2 border-navy/10">
      {events.map((e) => (
        <li key={e.id} className="relative mb-3 pl-6 last:mb-0">
          <span className="absolute -left-[13px] top-0 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs ring-2 ring-navy/10">
            {ICON[e.kind] ?? "•"}
          </span>
          <div className="text-sm font-semibold">{e.detail ?? e.kind}</div>
          <div className="text-xs text-navy/50">
            {new Date(e.created_at).toLocaleString("en-US", {
              timeZone: TZ,
              weekday: "short",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </div>
        </li>
      ))}
    </ol>
  );
}
