"use client";
import { useActionState } from "react";
import { setCommissionPercent } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";

export function CommissionSetting({ pct, taxPct }: { pct: number | null; taxPct: number }) {
  const [state, action] = useActionState(setCommissionPercent, undefined);
  const pctInput = (name: string, label: string, value: number | null, hint: string, placeholder: string) => (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <div className="relative">
        <input className="field pr-8" id={name} name={name} type="text" inputMode="decimal" defaultValue={value ?? ""} placeholder={placeholder} />
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-bold text-navy/60">%</span>
      </div>
      <p className="mt-1 text-xs text-navy/50">{hint}</p>
    </div>
  );
  return (
    <form action={action} className="card mt-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {pctInput("percent", "Pet House commission", pct, "Of the service price (before tax).", "50")}
        {pctInput("tax", "Sales tax", taxPct, "Added on top of new jobs. NYC is 8.875%.", "8.875")}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <SubmitButton className="btn-ghost btn-sm">Save</SubmitButton>
        {state?.error && <span className="text-sm font-semibold text-red-700">{state.error}</span>}
        {state?.ok && <span className="text-sm font-semibold text-emerald-700">✅ {state.ok}</span>}
      </div>
      <p className="mt-2 text-xs text-navy/50">
        Changing these only affects new jobs and jobs you edit. Each job keeps the tax rate it was created with.
      </p>
    </form>
  );
}
