import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

// Address suggestions for Bruno's job form. Proxies Photon (komoot's free OpenStreetMap geocoder, no API key),
// so the browser never hits a cross-site request. Admin-only to keep usage small (fair use).
export async function GET(req: Request) {
  const { profile } = await getSession();
  if (profile?.role !== "admin" || profile.status !== "approved") return NextResponse.json({ features: [] }, { status: 401 });
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 4 || q.length > 200) return NextResponse.json({ features: [] });
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lang=en&lat=40.75&lon=-73.98`;
    const res = await fetch(url, {
      headers: { "User-Agent": "PetHouseApp/1.0 (brunofgjj@gmail.com)" },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return NextResponse.json({ features: [] });
    const data = await res.json();
    return NextResponse.json({ features: data.features ?? [] }, { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch {
    return NextResponse.json({ features: [] });
  }
}
