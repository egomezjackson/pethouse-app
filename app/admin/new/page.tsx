import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { JobForm } from "@/components/JobForm";
import { todayISO } from "@/lib/format";
import { getMoneySettings } from "@/lib/settings";

export default async function NewJob() {
  const { supabase, profile } = await requireAdmin();
  const { taxPct, commissionPct } = await getMoneySettings(supabase);
  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-xl px-4 pb-16">
        <Link href="/admin" className="mt-4 inline-block text-sm font-bold text-brand">
          ← Jobs
        </Link>
        <h1 className="mb-4 mt-1 text-3xl font-bold">New job</h1>
        <JobForm today={todayISO()} taxPct={taxPct} commissionPct={commissionPct} />
      </main>
    </>
  );
}
