"use client";
import { useActionState } from "react";
import { resetPassword } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";

export function ResetPassword({ id }: { id: string }) {
  const [state, action] = useActionState(resetPassword, undefined);
  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input className="field max-w-[220px] py-2" name="password" placeholder="New password (8+ chars)" minLength={8} required />
      <SubmitButton className="btn-ghost btn-sm" pendingText="Saving…">Set password</SubmitButton>
      {state?.error && <span className="text-sm font-semibold text-red-700">{state.error}</span>}
      {state?.ok && <span className="text-sm font-semibold text-emerald-700">{state.ok}</span>}
    </form>
  );
}
