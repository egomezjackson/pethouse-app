"use client";
import { useActionState, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { submitFeedback } from "@/app/actions/feedback";
import { SubmitButton } from "@/components/SubmitButton";

export function FeedbackButton({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const pathname = usePathname();
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-navy px-4 py-3 text-sm font-bold text-white shadow-lg ring-2 ring-white/70 hover:bg-navy/90 print:hidden"
        aria-label="Report a problem or send a suggestion"
      >
        <span aria-hidden>💬</span> Help & ideas
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 p-3 sm:items-center" onClick={() => setOpen(false)}>
          <div className="card w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-bold">Help & ideas</h2>
              <button type="button" onClick={() => setOpen(false)} className="h-8 w-8 rounded-full text-xl text-navy/50 hover:bg-sky" aria-label="Close">
                ×
              </button>
            </div>
            <FeedbackForm
              key={formKey}
              page={pathname}
              signedIn={signedIn}
              onDone={() => {
                setTimeout(() => {
                  setOpen(false);
                  setFormKey((k) => k + 1);
                }, 1800);
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}

function FeedbackForm({ page, signedIn, onDone }: { page: string; signedIn: boolean; onDone: () => void }) {
  const [state, action] = useActionState(submitFeedback, undefined);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  if (state?.ok) return <p className="rounded-2xl bg-emerald-50 p-4 text-center font-bold text-emerald-800">✅ {state.ok}</p>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="page" value={page} />
      <div className="grid grid-cols-2 gap-2">
        {[
          ["problem", "🛠️ Something's wrong"],
          ["suggestion", "💡 Suggestion"],
        ].map(([v, label], i) => (
          <label key={v} className="cursor-pointer">
            <input type="radio" name="kind" value={v} defaultChecked={i === 0} className="peer sr-only" />
            <span className="block rounded-2xl bg-sky px-3 py-2.5 text-center text-sm font-bold ring-1 ring-navy/10 peer-checked:bg-brand peer-checked:text-white">
              {label}
            </span>
          </label>
        ))}
      </div>
      <textarea className="field" name="message" rows={4} required placeholder="Tell Bruno what happened or what would make this better…" />
      {!signedIn && (
        <div className="grid grid-cols-2 gap-2">
          <input className="field" name="name" placeholder="Your name" />
          <input className="field" name="contact" placeholder="Phone or email" />
        </div>
      )}
      {state?.error && <p className="text-sm font-semibold text-red-700">{state.error}</p>}
      <SubmitButton className="btn-sun w-full" pendingText="Sending…">
        Send to Bruno
      </SubmitButton>
    </form>
  );
}
