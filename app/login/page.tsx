import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Log in to see grooming jobs.">
      <AuthForm mode="login" />
      <p className="mt-5 text-center text-sm text-navy/70">
        New groomer?{" "}
        <Link className="font-bold text-brand underline" href="/signup">
          Create an account
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-navy/50">Forgot your password? Ask Bruno to reset it for you.</p>
    </AuthShell>
  );
}
