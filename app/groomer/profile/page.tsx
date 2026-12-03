import { requireGroomer } from "@/lib/auth";
import { Header } from "@/components/Header";
import { ProfileForm } from "@/components/ProfileForm";

export default async function Profile() {
  const { profile } = await requireGroomer();
  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-md px-4 pb-16">
        <h1 className="mb-4 mt-6 text-3xl font-bold">My profile</h1>
        <ProfileForm p={profile} />
      </main>
    </>
  );
}
