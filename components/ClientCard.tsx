import { directionsLink, fullAddress, mapsLink, smsLink, telLink, type Address } from "@/lib/format";

export type ClientInfo = Address & { owner_name?: string | null; owner_phone?: string | null };

/** Client name, phone (Call / Text) and address (Maps / Directions). */
export function ClientCard({ c, note, smsText }: { c: ClientInfo | null | undefined; note?: string; smsText?: string }) {
  if (!c) return null;
  const addr = fullAddress(c);
  if (!c.owner_name && !c.owner_phone && !addr) return null;
  return (
    <div className="mt-3 rounded-2xl bg-sky p-3 text-sm">
      {(c.owner_name || c.owner_phone) && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold">👤 {c.owner_name || "Client"}</span>
          {c.owner_phone && <span className="text-navy/70">{c.owner_phone}</span>}
          {telLink(c.owner_phone) && (
            <a className="btn-ghost btn-sm ml-auto" href={telLink(c.owner_phone)!}>📞 Call</a>
          )}
          {smsLink(c.owner_phone, smsText ?? "") && (
            <a className="btn-ghost btn-sm" href={smsLink(c.owner_phone, smsText ?? "")!}>💬 Text</a>
          )}
        </div>
      )}
      {addr && (
        <div className={`flex flex-wrap items-center gap-2 ${c.owner_name || c.owner_phone ? "mt-2 border-t border-navy/10 pt-2" : ""}`}>
          <span className="font-semibold">📍 {addr}</span>
          <a className="btn-ghost btn-sm ml-auto" target="_blank" rel="noreferrer" href={mapsLink(c)}>Open in Maps</a>
          <a className="btn-navy btn-sm" target="_blank" rel="noreferrer" href={directionsLink(c)}>🧭 Directions</a>
        </div>
      )}
      {note && <p className="mt-2 text-xs text-navy/50">{note}</p>}
    </div>
  );
}
