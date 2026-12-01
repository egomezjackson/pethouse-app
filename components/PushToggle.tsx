"use client";
import { useEffect, useState } from "react";
import { removeSubscription, saveSubscription } from "@/app/actions/push";
import { VAPID_PUBLIC_KEY } from "@/lib/config";

type State = "loading" | "unsupported" | "ios-install" | "off" | "on" | "blocked" | "working";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function PushToggle() {
  const [state, setState] = useState<State>("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        setState(isIOS && !standalone ? "ios-install" : "unsupported");
        return;
      }
      if (isIOS && !standalone) {
        setState("ios-install");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js");
      if (Notification.permission === "denied") return setState("blocked");
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  async function turnOn() {
    setError("");
    setState("working");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return setState(permission === "denied" ? "blocked" : "off");
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) }));
      await saveSubscription(JSON.parse(JSON.stringify(sub)));
      setState("on");
    } catch (e) {
      setError((e as Error).message || "Could not turn on alerts.");
      setState("off");
    }
  }

  async function turnOff() {
    setState("working");
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await removeSubscription(sub.endpoint);
      await sub.unsubscribe();
    }
    setState("off");
  }

  if (state === "loading" || state === "unsupported") return null;

  if (state === "on")
    return (
      <div className="mt-4 flex items-center justify-between gap-3 rounded-3xl bg-white/70 px-4 py-2.5 text-sm ring-1 ring-navy/5">
        <span className="font-semibold">🔔 Phone alerts are on for this device</span>
        <button onClick={turnOff} className="text-navy/50 underline">Turn off</button>
      </div>
    );

  return (
    <div className="card mt-4 bg-navy text-white ring-0">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-3xl">🔔</span>
        <div className="min-w-0 flex-1">
          <div className="font-display text-lg font-bold">Get instant alerts on this phone</div>
          {state === "ios-install" ? (
            <p className="text-sm text-white/80">
              On iPhone: tap the <b>Share</b> button <span aria-hidden>⎋</span>, choose <b>Add to Home Screen</b>, then open Pet House
              from the new icon and come back here.
            </p>
          ) : state === "blocked" ? (
            <p className="text-sm text-white/80">
              Alerts are blocked for this site. Allow notifications in your browser or phone settings, then reload.
            </p>
          ) : (
            <p className="text-sm text-white/80">New jobs, confirmations and reminders, even when the app is closed.</p>
          )}
          {error && <p className="mt-1 text-sm text-sun">{error}</p>}
        </div>
        {(state === "off" || state === "working") && (
          <button onClick={turnOn} disabled={state === "working"} className="btn-sun">
            {state === "working" ? "Turning on…" : "Turn on alerts"}
          </button>
        )}
      </div>
    </div>
  );
}
