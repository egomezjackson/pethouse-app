import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { JobForm } from "@/components/JobForm";
import { todayISO } from "@/lib/format";
import { getMoneySettings } from "@/lib/settings";

export default async function EditJob({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireAdmin();
  const { data: j } = await supabase.from("requests").select("*, contact:request_contacts(owner_name,owner_phone,address,unit,city,state,zip)").eq("id", id).maybeSingle();
  if (!j) notFound();
  const { taxPct, commissionPct } = await getMoneySettings(supabase);
  const confirmed = j.status === "confirmed";
  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-xl px-4 pb-16">
        <Link href={`/admin/jobs/${id}`} className="mt-4 inline-block text-sm font-bold text-brand">
          ← Back to job
        </Link>
        <h1 className="mb-4 mt-1 text-3xl font-bold">Edit job</h1>
        <JobForm
          today={todayISO()}
          taxPct={j.tax_percent != null && Number(j.tax_percent) > 0 ? Number(j.tax_percent) : taxPct}
          commissionPct={commissionPct}
          job={{
            id,
            status: j.status,
            date: (confirmed ? j.confirmed_date : j.preferred_date) ?? j.preferred_date,
            start: String((confirmed ? j.confirmed_start : j.window_start) ?? j.window_start).slice(0, 5),
            end: String((confirmed ? j.confirmed_end : j.window_end) ?? j.window_end).slice(0, 5),
            service: j.service,
            price: j.price == null ? "" : Number(j.price).toFixed(2),
            dog_name: j.dog_name ?? "",
            dog_breed: j.dog_breed ?? "",
            dog_size: j.dog_size ?? "",
            area: j.area ?? "",
            address: j.contact?.address ?? "",
            unit: j.contact?.unit ?? "",
            city: j.contact?.city ?? "",
            state: j.contact?.state ?? "",
            zip: j.contact?.zip ?? "",
            client_phone: j.contact?.owner_phone ?? "",
            taxed: j.tax_percent != null && Number(j.tax_percent) > 0,
            notes: j.notes ?? "",
            client: j.contact?.owner_name ?? "",
          }}
        />
      </main>
    </>
  );
}
