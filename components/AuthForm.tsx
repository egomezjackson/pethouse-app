"use client";
import { useActionState } from "react";
import { signIn, signUp } from "@/app/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";
import { PAY_METHODS } from "@/lib/config";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [state, action] = useActionState(mode === "login" ? signIn : signUp, undefined);
  return (
    <form action={action} className="space-y-4">
      {mode === "signup" && (
        <>
          <div>
            <label className="label" htmlFor="full_name">Full name</label>
            <input className="field" id="full_name" name="full_name" required autoComplete="name" />
          </div>
          <div>
            <label className="label" htmlFor="phone">Mobile phone</label>
            <input className="field" id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="(210) 555-0123" />
          </div>
          <div>
            <label className="label" htmlFor="pay_handle">How Bruno pays you <span className="font-normal text-navy/50">(optional)</span></label>
            <div className="grid grid-cols-[7.5rem_1fr] gap-2">
              <select className="field" name="pay_method" defaultValue="Zelle" aria-label="Payment app">
                {PAY_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
              <input className="field" id="pay_handle" name="pay_handle" placeholder="Phone, email or @username" />
            </div>
          </div>
        </>
      )}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="field" id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input
          className="field"
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
        {mode === "signup" && <p className="mt-1 text-xs text-navy/60">At least 8 characters.</p>}
      </div>
      {state?.error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{state.error}</p>}
      <SubmitButton className="btn-sun w-full" pendingText={mode === "login" ? "Logging in…" : "Creating account…"}>
        {mode === "login" ? "Log in" : "Create my account"}
      </SubmitButton>
    </form>
  );
}
