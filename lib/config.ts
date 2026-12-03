// Public values (safe to share). Can be overridden with environment variables in Vercel.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://xznfrnvwqrujvpzoqzdx.supabase.co";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_UApWk5BbidP8bSVJLlhHnA_QgBZJdnN";

// Who gets "new request" / "groomer responded" emails.
export const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || "brunofgjj@gmail.com";

// Business time zone (used for "today" and the weekly calendar).
export const TZ = process.env.APP_TIMEZONE || "America/New_York";

export const BUSINESS_NAME = "Pet House";

export function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export const SERVICES = [
  "Bath & brush",
  "Full groom (bath + haircut)",
  "Puppy groom",
  "Nails & ears",
  "De-shedding",
  "Other (explain in notes)",
];

export const SIZES = ["Small (under 25 lb)", "Medium (25–50 lb)", "Large (50–90 lb)", "Extra large (90+ lb)"];

// Public key for phone push alerts (the matching private key is the VAPID_PRIVATE_KEY env variable).
export const VAPID_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
  "BGMatwpHrGJRbY-gYSy-kZiZ_nh1T-jdqCX_q7QRETp_NtD8TQ6utMIG8DtlrPYihH1gKY4bzlOIiiEvDWD5AWY";

export const PAY_METHODS = ["Zelle", "Venmo", "Cash App", "PayPal", "Cash", "Other"];
