import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { AuthForm } from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <AuthShell title="Join the Pet House team" subtitle="Bruno will approve your account, then you'll start getting jobs.">
      <AuthForm mode="signup" />
      <p className="mt-5 text-center text-sm text-navy/70">
        Already have an account?{" "}
        <Link className="font-bold text-brand underline" href="/login">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
