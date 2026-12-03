"use client";
import { useActionState } from "react";
import { createJob } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";
import { SERVICES, SIZES } from "@/lib/config";

export function JobForm({ today }: { today: string }) {
  const [state, action] = useActionState(createJob, undefined);
  return (
    <form action={action} className="space-y-5">
      <div className="card space-y-4">
        <h2 className="text-lg font-bold">When</h2>
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input className="field" type="date" id="date" name="date" min={today} defaultValue={today} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="start">From</label>
            <input className="field" type="time" id="start" name="start" step={900} defaultValue="09:00" required />
          </div>
          <div>
            <label className="label" htmlFor="end">To</label>
            <input className="field" type="time" id="end" name="end" step={900} defaultValue="12:00" required />
          </div>
        </div>
        <p className="text-xs text-navy/60">The window the client gave you. Groomers can take it or propose another time.</p>
      </div>

      <div className="card space-y-4">
        <h2 className="text-lg font-bold">The job</h2>
        <div>
          <label className="label" htmlFor="service">Service</label>
          <select className="field" id="service" name="service" required defaultValue="">
            <option value="" disabled>Choose…</option>
            {SERVICES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="price">Price</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-navy/60">$</span>
            <input className="field pl-8" id="price" name="price" type="number" inputMode="decimal" min={0} step="0.01" placeholder="65" />
          </div>
          <p className="mt-1 text-xs text-navy/60">Shown to groomers in the alert and on the job.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="dog_name">Dog&apos;s name <span className="font-normal text-navy/50">(optional)</span></label>
            <input className="field" id="dog_name" name="dog_name" placeholder="Luna" />
          </div>
          <div>
            <label className="label" htmlFor="dog_breed">Breed <span className="font-normal text-navy/50">(optional)</span></label>
            <input className="field" id="dog_breed" name="dog_breed" placeholder="Goldendoodle" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="dog_size">Size</label>
          <select className="field" id="dog_size" name="dog_size" defaultValue="">
            <option value="">Not sure</option>
            {SIZES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="area">Area / neighborhood</label>
          <input className="field" id="area" name="area" placeholder="e.g. Upper West Side, or ZIP" />
        </div>
        <div>
          <label className="label" htmlFor="notes">Notes for groomers</label>
          <textarea className="field" id="notes" name="notes" rows={3} placeholder="Anxious with dryers, matted coat…" />
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <label className="label" htmlFor="client">Client (only you see this)</label>
          <input className="field" id="client" name="client" placeholder="Optional, e.g. Sarah · Instagram" />
        </div>
        <label className="flex items-center gap-3 rounded-2xl bg-sky p-3 font-bold">
          <input type="checkbox" name="send_now" defaultChecked className="h-5 w-5 accent-brand" />
          Send to all my groomers right away
        </label>
      </div>

      {state?.error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{state.error}</p>}
      <SubmitButton className="btn-sun w-full py-3.5 text-lg" pendingText="Saving…">
        Save job
      </SubmitButton>
    </form>
  );
}
