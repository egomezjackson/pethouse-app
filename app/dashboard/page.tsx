import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";

export default async function Dashboard() {
  const { user, profile } = await getSession();
  if (!user) redirect("/login");
  if (profile?.status === "approved") redirect(profile.role === "admin" ? "/admin" : "/groomer");
  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-md p-4">
        <div className="card mt-4 text-center">
          <div className="text-5xl">🐶</div>
          <h1 className="mt-2 text-2xl font-bold">
            {profile?.status === "inactive" ? "Your account is paused" : "Almost there!"}
          </h1>
          <p className="mt-2 text-navy/70">
            {profile?.status === "inactive"
              ? "Talk to Bruno if you think this is a mistake."
              : "Bruno needs to approve your account. You'll get an email as soon as he does."}
          </p>
        </div>
      </main>
    </>
  );
}
