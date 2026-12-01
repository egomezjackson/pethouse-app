import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Header } from "@/components/Header";
import { JobForm } from "@/components/JobForm";
import { todayISO } from "@/lib/format";

export default async function NewJob() {
  const { profile } = await requireAdmin();
  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-xl px-4 pb-16">
        <Link href="/admin" className="mt-4 inline-block text-sm font-bold text-brand">
          ← Jobs
        </Link>
        <h1 className="mb-4 mt-1 text-3xl font-bold">New job</h1>
        <JobForm today={todayISO()} />
      </main>
    </>
  );
}
