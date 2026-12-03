"use client";
import { useActionState } from "react";
import { updateProfile } from "@/app/actions/groomer";
import { SubmitButton } from "@/components/SubmitButton";
import { PAY_METHODS } from "@/lib/config";

export function ProfileForm({ p }: { p: { full_name: string; phone: string | null; email: string; pay_method: string | null; pay_handle: string | null } }) {
  const [state, action] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="card space-y-4">
      <div>
        <label className="label" htmlFor="full_name">Full name</label>
        <input className="field" id="full_name" name="full_name" defaultValue={p.full_name} required />
      </div>
      <div>
        <label className="label" htmlFor="phone">Mobile phone</label>
        <input className="field" id="phone" name="phone" type="tel" defaultValue={p.phone ?? ""} />
      </div>
      <div>
        <label className="label">Email</label>
        <div className="rounded-2xl bg-sky px-4 py-3 text-navy/70">{p.email}</div>
      </div>
      <div>
        <label className="label" htmlFor="pay_handle">How Bruno pays you</label>
        <div className="grid grid-cols-[7.5rem_1fr] gap-2">
          <select className="field" name="pay_method" defaultValue={p.pay_method ?? "Zelle"} aria-label="Payment app">
            {PAY_METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <input className="field" id="pay_handle" name="pay_handle" defaultValue={p.pay_handle ?? ""} placeholder="Phone, email or @username" />
        </div>
        <p className="mt-1 text-xs text-navy/60">Only Bruno can see this.</p>
      </div>
      {state?.error && <p className="text-sm font-semibold text-red-700">{state.error}</p>}
      {state?.ok && <p className="text-sm font-semibold text-emerald-700">✅ {state.ok}</p>}
      <SubmitButton className="btn-sun w-full">Save</SubmitButton>
    </form>
  );
}
