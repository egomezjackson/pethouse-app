# Pet House: groomer jobs app

A small web app for Bruno (Pet House) to send grooming jobs to his groomers, collect their answers, confirm one, and collect weekly availability.

## How it works

**Bruno (admin)**
1. A client messages Bruno with a time window. Bruno taps **+ New job** and enters the date, window, service, dog and area. The client's name is optional and only Bruno sees it.
2. Bruno taps **Notify groomers**. Every approved groomer (or the ones he picks) gets an email. Groomers who said they're free in that window are shown first.
3. Groomers answer **I can take it** or **Propose a different time**. Bruno gets an email for each answer.
4. Bruno taps **Confirm [name]**. The chosen groomer gets a confirmation email and alert. Groomers who weren't chosen just see "went to another groomer" in the app (no email). Bruno gets a one-tap **Text** button to message the groomer.
4b. On the day, the groomer taps **I've arrived** (reminded to take a BEFORE photo), then **Mark job complete** (confirms before/after photos, optional note). Bruno gets an alert and the job moves to **Done — to review**.
4c. **Pricing:** Bruno enters the service price before tax; NYC sales tax (8.875%, setting) is added on top unless the job is marked tax-exempt (e.g. service dogs). The client pays the groomer price + tax. The groomer sends Pet House the commission (50% of the price) + the sales tax, and keeps the rest. Every screen and email shows this breakdown.
4d. **Commissions & sales tax** page: clients pay the groomer directly; each groomer then owes Pet House a commission (default % set on that page, or a custom amount per job). Bruno taps **Received** when it arrives. Groomers see what they owe on their past jobs.
5. **Edit job** changes the date, time, price or details (with an option to alert the groomers). **Cancel job** tells everyone who answered and the confirmed groomer.
6. **Team** page: approve new sign-ups, pause groomers, reset passwords, copy the sign-up link.
7. **History** page: every job by month with totals (jobs done, money, per groomer). Each job page has a timeline of everything that happened to it.
8. **Feedback** page: problems and suggestions sent with the floating **Help & ideas** button (on every page, even the login page). Bruno also gets each one by email and phone alert.
9. **Availability** page: everyone's times for the week, plus confirmed jobs.

**Groomers**
- Once confirmed for a job they see the client's name, phone (Call/Text) and full address with **Open in Maps** and **Directions**. Nobody else sees these.
- Sign up at `/signup`. They can't see anything until Bruno approves them.
- **Jobs**: open jobs (take it or propose a time) and their confirmed jobs.
- **My availability**: tick days, set hours, or tap "Same as last week".
- Every **Sunday at 9am Eastern** they get an email asking for next week's availability. Bruno gets a summary of who has and hasn't shared.

**Phone alerts (push notifications)**: each person taps **Turn on alerts** on their Jobs screen.
- Android and computers: works right away in the browser.
- iPhone: first Share → **Add to Home Screen**, open Pet House from that icon, then tap Turn on alerts (needs iOS 16.4 or newer).

Every alert also goes out by email, so nobody misses a job if alerts are off.

Admin accounts are `brunofgjj@gmail.com` and `egomezjackson@gmail.com`. Signing up with either email makes you an admin automatically.

## Turning on emails (one time, about 5 minutes)

Emails are sent from Bruno's Gmail. Until this is set up, the app still works but no emails go out.

1. Bruno turns on 2-Step Verification on his Google account (if it isn't already).
2. He goes to https://myaccount.google.com/apppasswords, creates one called "Pet House", and copies the 16-letter password.
3. In Vercel → project **pethouse** → Settings → Environment Variables, add:
   - `GMAIL_USER` = `brunofgjj@gmail.com`
   - `GMAIL_APP_PASSWORD` = the 16-letter password
4. Redeploy (Deployments → ⋯ → Redeploy).

## Where things live

| Piece | Service | Notes |
|---|---|---|
| Code | GitHub repo `pethouse-app` | Any change pushed to `main` deploys automatically |
| Website + Sunday job | Vercel project `pethouse` | Sunday job is in `vercel.json` |
| Database + logins | Supabase project "Pet House" | Free plan |

### Settings (Vercel → Environment Variables)
- `CRON_SECRET`: protects the Sunday job (must match the value stored in the database)
- `GMAIL_USER`, `GMAIL_APP_PASSWORD`: email sending
- `VAPID_PRIVATE_KEY`: needed for phone alerts (its public half is in `lib/config.ts`)
- Optional: `NOTIFY_EMAIL` (who gets Bruno's alerts, default brunofgjj@gmail.com), `APP_TIMEZONE` (default America/New_York), `APP_URL`

## Moving everything to Bruno's accounts

1. **GitHub**: Repo → Settings → General → Danger Zone → *Transfer ownership* → Bruno's username. Enrique stays as a collaborator if Bruno adds him back.
2. **Supabase**: Bruno creates a free organization. Enrique invites/joins it, then Project "Pet House" → Settings → General → *Transfer project* → Bruno's org. Add Enrique with the **Developer** role (not Admin), so it doesn't count against Enrique's 2 free projects. Nothing in the app needs changing; the URL and keys stay the same.
3. **Vercel**: Project → Settings → General → *Transfer project* → Bruno's account, then reconnect the GitHub repo under Settings → Git. Environment variables move with the project.
   Note: Vercel's free "Hobby" plan is meant for non-commercial use. Once Pet House relies on it for business, Vercel asks you to be on Pro ($20/month).

## Good to know (free-plan limits)
- Supabase pauses free projects after about a week with no activity. Normal weekly use (and the Sunday job) keeps it awake. If it ever pauses, open the Supabase dashboard and click **Resume**.
- Gmail allows about 500 emails per day, which is plenty for this.

## For developers
Next.js 16 (App Router) + Supabase (Postgres, Auth, row-level security) + Tailwind 4 + Nodemailer + Web Push (`public/sw.js`, `lib/push.ts`).
- `app/admin/*`: Bruno's screens. `app/groomer/*`: groomer screens. `app/actions/*`: server actions.
- Supabase edge function `account`: creates accounts without email confirmation and lets admins reset passwords.
- Database functions: `create_job` (admin only), `weekly_recipients` (Sunday job, needs the cron secret).

## Next steps (not built yet)
- Upload the before/after photos in the app (needs file storage, e.g. Supabase Storage).
- Upload a payment receipt/screenshot when marking a payout.
- Real commission payments through a payment provider (today it's a manual record only).
- Address suggestions use Photon (komoot, free, no key, fair use). If it ever gets slow, switch to a paid provider (Google Places, Geoapify).
