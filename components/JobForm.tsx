"use client";
import { useActionState } from "react";
import { createJob, updateJob } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";
import { SERVICES, SIZES } from "@/lib/config";

export type JobDefaults = {
  id: string;
  status: string;
  date: string;
  start: string;
  end: string;
  service: string;
  price: string;
  dog_name: string;
  dog_breed: string;
  dog_size: string;
  area: string;
  address: string;
  unit: string;
  city: string;
  state: string;
  zip: string;
  notes: string;
  client: string;
  client_phone: string;
};

export function JobForm({ today, job }: { today: string; job?: JobDefaults }) {
  const [state, action] = useActionState(job ? updateJob : createJob, undefined);
  const notifyLabel =
    job?.status === "confirmed"
      ? "Let the confirmed groomer know about the change"
      : job?.status === "open"
        ? "Let my groomers know about the change"
        : null;
  return (
    <form action={action} className="space-y-5">
      {job && <input type="hidden" name="id" value={job.id} />}
      <div className="card space-y-4">
        <h2 className="text-lg font-bold">When</h2>
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input className="field" type="date" id="date" name="date" min={job ? undefined : today} defaultValue={job?.date ?? today} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="start">From</label>
            <input className="field" type="time" id="start" name="start" step={900} defaultValue={job?.start ?? "09:00"} required />
          </div>
          <div>
            <label className="label" htmlFor="end">To</label>
            <input className="field" type="time" id="end" name="end" step={900} defaultValue={job?.end ?? "12:00"} required />
          </div>
        </div>
        <p className="text-xs text-navy/60">The window the client gave you. Groomers can take it or propose another time.</p>
      </div>

      <div className="card space-y-4">
        <h2 className="text-lg font-bold">The job</h2>
        <div>
          <label className="label" htmlFor="service">Service</label>
          <select className="field" id="service" name="service" required defaultValue={job?.service ?? ""}>
            <option value="" disabled>Choose…</option>
            {[...SERVICES, ...(job && !SERVICES.includes(job.service) ? [job.service] : [])].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="price">Price</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-navy/60">$</span>
            <input className="field pl-8" id="price" name="price" type="text" inputMode="decimal" autoComplete="off" placeholder="89.99" defaultValue={job?.price ?? ""} />
          </div>
          <p className="mt-1 text-xs text-navy/60">Shown to groomers in the alert and on the job.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="dog_name">Dog&apos;s name <span className="font-normal text-navy/50">(optional)</span></label>
            <input className="field" id="dog_name" name="dog_name" placeholder="Luna" defaultValue={job?.dog_name ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="dog_breed">Breed <span className="font-normal text-navy/50">(optional)</span></label>
            <input className="field" id="dog_breed" name="dog_breed" placeholder="Goldendoodle" defaultValue={job?.dog_breed ?? ""} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="dog_size">Size</label>
          <select className="field" id="dog_size" name="dog_size" defaultValue={job?.dog_size ?? ""}>
            <option value="">Not sure</option>
            {SIZES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="area">Area / neighborhood</label>
          <input className="field" id="area" name="area" placeholder="e.g. Upper West Side, or ZIP" defaultValue={job?.area ?? ""} />
          <p className="mt-1 text-xs text-navy/60">All groomers see this, so they know roughly where it is.</p>
        </div>
        <div>
          <label className="label" htmlFor="notes">Notes for groomers</label>
          <textarea className="field" id="notes" name="notes" rows={3} placeholder="Anxious with dryers, matted coat…" defaultValue={job?.notes ?? ""} />
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <h2 className="text-lg font-bold">Client</h2>
          <p className="text-xs text-navy/60">🔒 Hidden from groomers. Only the groomer you confirm sees the client&apos;s name, phone and address.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="client">Name</label>
            <input className="field" id="client" name="client" autoComplete="off" placeholder="Sarah" defaultValue={job?.client ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="client_phone">Phone</label>
            <input className="field" id="client_phone" name="client_phone" type="tel" autoComplete="off" placeholder="(212) 555-0123" defaultValue={job?.client_phone ?? ""} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="address">Street address</label>
          <input className="field" id="address" name="address" autoComplete="off" placeholder="123 W 87th St" defaultValue={job?.address ?? ""} />
        </div>
        <div className="grid grid-cols-[1fr_1fr] gap-3">
          <div>
            <label className="label" htmlFor="unit">Apt / unit</label>
            <input className="field" id="unit" name="unit" autoComplete="off" placeholder="4B" defaultValue={job?.unit ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="city">City</label>
            <input className="field" id="city" name="city" autoComplete="off" placeholder="New York" defaultValue={job?.city ?? ""} />
          </div>
        </div>
        <div className="grid grid-cols-[1fr_1fr] gap-3">
          <div>
            <label className="label" htmlFor="state">State</label>
            <input className="field" id="state" name="state" autoComplete="off" placeholder="NY" maxLength={20} defaultValue={job?.state ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="zip">ZIP code</label>
            <input className="field" id="zip" name="zip" inputMode="numeric" autoComplete="off" placeholder="10024" maxLength={10} defaultValue={job?.zip ?? ""} />
          </div>
        </div>
        {!job && (
          <label className="flex items-center gap-3 rounded-2xl bg-sky p-3 font-bold">
            <input type="checkbox" name="send_now" defaultChecked className="h-5 w-5 accent-brand" />
            Send to all my groomers right away
          </label>
        )}
        {notifyLabel && (
          <label className="flex items-center gap-3 rounded-2xl bg-sky p-3 font-bold">
            <input type="checkbox" name="notify" defaultChecked className="h-5 w-5 accent-brand" />
            {notifyLabel}
          </label>
        )}
      </div>

      {state?.error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{state.error}</p>}
      <SubmitButton className="btn-sun w-full py-3.5 text-lg" pendingText="Saving…">
        {job ? "Save changes" : "Save job"}
      </SubmitButton>
    </form>
  );
}
