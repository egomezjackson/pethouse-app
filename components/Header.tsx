import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import type { Profile } from "@/lib/auth";

export function Header({ profile }: { profile?: Profile | null }) {
  const admin = profile?.role === "admin" && profile.status === "approved";
  const groomer = profile?.role === "groomer" && profile.status === "approved";
  const links = admin
    ? [
        ["/admin", "Jobs"],
        ["/admin/schedule", "Availability"],
        ["/admin/history", "History"],
        ["/admin/payouts", "Commissions"],
        ["/admin/team", "Team"],
        ["/admin/feedback", "Feedback"],
      ]
    : groomer
      ? [
          ["/groomer", "Jobs"],
          ["/groomer/availability", "My availability"],
          ["/groomer/profile", "Profile"],
        ]
      : [];
  return (
    <header className="bg-brand text-white">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Image src="/icon-192.png" alt="Pet House" width={44} height={44} className="rounded-xl" />
          <span className="font-display text-xl font-bold">Pet House</span>
        </Link>
        {profile && (
          <form action={signOut} className="ml-auto">
            <button className="rounded-full px-3 py-1.5 text-sm font-bold text-white/90 hover:bg-white/15">Log out</button>
          </form>
        )}
      </div>
      {links.length > 0 && (
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2">
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-bold text-white/90 hover:bg-white/15"
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
