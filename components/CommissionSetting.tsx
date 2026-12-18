"use client";
import { useActionState } from "react";
import { setCommissionPercent } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";

export function CommissionSetting({ pct }: { pct: number | null }) {
  const [state, action] = useActionState(setCommissionPercent, undefined);
  return (
    <form action={action} className="card mt-4">
      <label className="label" htmlFor="percent">Pet House commission per job</label>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-28">
          <input className="field pr-8" id="percent" name="percent" type="text" inputMode="decimal" defaultValue={pct ?? ""} placeholder="20" />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-bold text-navy/60">%</span>
        </div>
        <span className="text-sm text-navy/60">of the job price</span>
        <SubmitButton className="btn-ghost btn-sm ml-auto">Save</SubmitButton>
      </div>
      {pct == null && !state?.ok && (
        <p className="mt-2 text-sm font-semibold text-red-700">Set this first so the app can work out what each groomer owes.</p>
      )}
      {state?.error && <p className="mt-2 text-sm font-semibold text-red-700">{state.error}</p>}
      {state?.ok && <p className="mt-2 text-sm font-semibold text-emerald-700">✅ {state.ok}</p>}
      <p className="mt-2 text-xs text-navy/50">You can still set a different amount on any single job.</p>
    </form>
  );
}
