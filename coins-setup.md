# 🪙 Galaxy coins: one-time setup for Ko-fi packs

The coins already work in the app (earned in Quests, the daily reward and the games).
These steps switch on **buying** packs. When someone pays on Ko-fi, Ko-fi tells Supabase,
and the buyer collects the coins in the app with the email they paid with (they get a 6-digit code by email).

Packs in the app: **10 for £0.99 · 50 for £3.99 · 150 for £8.99**.

---

## 1. Supabase: the purchases table (2 minutes)

Supabase → your project → **SQL Editor** → New query → paste → **Run**:

```sql
create table if not exists public.coin_purchases (
  id bigint generated always as identity primary key,
  kofi_tx text unique not null,          -- Ko-fi transaction id (stops double counting)
  email text not null,
  coins int not null check (coins > 0),
  amount numeric,
  currency text,
  created_at timestamptz default now(),
  claimed_at timestamptz,
  claimed_by uuid
);
alter table public.coin_purchases enable row level security;   -- no policies: nobody can read it from the app

-- The app calls this after the buyer typed the 6-digit email code.
-- It hands over every unclaimed purchase for that (verified) email, once.
create or replace function public.claim_coins() returns int
language plpgsql security definer set search_path = public as $$
declare total int;
begin
  if auth.uid() is null then return 0; end if;
  if not exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null) then return 0; end if;
  with c as (
    update coin_purchases set claimed_at = now(), claimed_by = auth.uid()
    where lower(email) = lower(auth.jwt() ->> 'email') and claimed_at is null
    returning coins)
  select coalesce(sum(coins), 0) into total from c;
  return total;
end $$;
revoke all on function public.claim_coins() from public, anon;
grant execute on function public.claim_coins() to authenticated;
```

**Email code:** Authentication → Email Templates → **Magic Link**: make sure the message shows the code,
e.g. `Your Space Explorer code: {{ .Token }}` (Quests used this before, so it may already be set).

## 2. Ko-fi: the 3 shop items

Ko-fi → **Shop** → Add item, three times (digital, no file needed):
| Name | Price |
|---|---|
| 🪙 10 Galaxy coins | £0.99 |
| 🪙 50 Galaxy coins | £3.99 |
| 🪙 150 Galaxy coins | £8.99 |

In each item's description write: *"After paying, open Space Explorer → 🪙 → 'I've paid: get my coins' and type the email you used here."*

Each item has a link like `https://ko-fi.com/s/a1b2c3d4e5`. The last part (`a1b2c3d4e5`) is its **code**. Note the 3 codes.

## 3. Supabase: the Ko-fi webhook function

Supabase → **Edge Functions** → Deploy a new function → name it **`kofi-webhook`** → paste:

```ts
import { createClient } from "npm:@supabase/supabase-js@2";

// Ko-fi shop item code -> coins, e.g. {"a1b2c3d4e5":10,"f6g7h8i9j0":50,"k1l2m3n4o5":150}
const PACKS: Record<string, number> = JSON.parse(Deno.env.get("COIN_PACKS") ?? "{}");

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const form = await req.formData();
  const d = JSON.parse(String(form.get("data") ?? "{}"));
  if (d.verification_token !== Deno.env.get("KOFI_TOKEN")) return new Response("bad token", { status: 401 });
  if (d.type !== "Shop Order") return new Response("ignored");
  let coins = 0;
  for (const it of d.shop_items ?? []) coins += (PACKS[it.direct_link_code] ?? 0) * (Number(it.quantity) || 1);
  if (!coins || !d.email) return new Response("no coin pack");
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { error } = await sb.from("coin_purchases").upsert(
    { kofi_tx: d.kofi_transaction_id, email: String(d.email).toLowerCase(), coins, amount: Number(d.amount) || null, currency: d.currency },
    { onConflict: "kofi_tx", ignoreDuplicates: true });
  return new Response(error ? "db error" : "ok", { status: error ? 500 : 200 });
});
```

Then in the function's settings:
- **Turn OFF "Verify JWT"** (Ko-fi can't send one).
- **Secrets** (Edge Functions → Secrets):
  - `KOFI_TOKEN` = the verification token from Ko-fi → Settings → **API** (Webhooks)
  - `COIN_PACKS` = `{"e42d9d46ab":10,"b8ea56e93f":50,"5b99b4cfc7":150}` (your 3 Ko-fi items, already filled in)

Copy the function URL: `https://ymsrxdfpnuoarbyoxdxk.supabase.co/functions/v1/kofi-webhook`

## 4. Ko-fi: point the webhook at Supabase

Ko-fi → Settings → **API** → Webhook URL → paste the function URL → **Update**.
Use "Send Single Shop Order Test" to check: a test row should appear in the `coin_purchases` table
(delete it afterwards).

## 5. Tell Claude the 3 shop links (done 16 Dec 2026)

Send the 3 links (`https://ko-fi.com/s/...`). They go into `docs/coins.js` (`PACKS`), and the buttons switch
from "Coming soon" to the prices.

---

**Notes**
- Free Supabase projects pause after a week with no activity: if purchases stop arriving, open Supabase and press *Restore*.
- Coins are kept on the device. A grown-up login (optional, kids still play without it) can later keep coins and scores on any device.
- A grown-up check (a times-table question) appears before the Ko-fi page opens.


## 6. Supabase: the Players' Galaxy (2 minutes)

Every player who joins becomes a ⭐ star (grown-ups) or a 🚀 spaceship (kids) on the page **players.html**.
Only a space name made of two word numbers (e.g. "Brave Comet 42") and the month's points are stored. No emails, no real names, nothing typed by the player.

In Supabase, open **SQL Editor → New query**, paste this, press **Run**:

```sql
create table if not exists galaxy_players (
  id uuid not null,
  month text not null,
  adj smallint not null check (adj between 0 and 31),
  noun smallint not null check (noun between 0 and 31),
  num smallint not null check (num between 1 and 99),
  kind text not null check (kind in ('star','ship')),
  points int not null default 0 check (points between 0 and 20000),
  updated_at timestamptz not null default now(),
  primary key (id, month)
);
alter table galaxy_players enable row level security;
revoke all on galaxy_players from anon, authenticated;

-- the public list: the private id is replaced by a scrambled one, so nobody can take over someone's star
create or replace view galaxy_public as
  select encode(sha256(id::text::bytea), 'hex') as id, month, adj, noun, num, kind, points
  from galaxy_players;
grant select on galaxy_public to anon, authenticated;

-- the only way to add or update a star: this month only, points can only go up, and not too fast
create or replace function galaxy_submit(p_id uuid, p_month text, p_adj int, p_noun int, p_num int, p_kind text, p_points int)
returns void language plpgsql security definer set search_path = public as $$
declare old galaxy_players;
begin
  if p_month <> to_char(now() at time zone 'utc', 'YYYY-MM') then return; end if;
  select * into old from galaxy_players where id = p_id and month = p_month;
  if found then
    if now() - old.updated_at < interval '3 seconds' then return; end if;
    update galaxy_players set adj = p_adj, noun = p_noun, num = p_num, kind = p_kind,
      points = greatest(old.points, least(p_points, old.points + 1500, 20000)), updated_at = now()
      where id = p_id and month = p_month;
  else
    insert into galaxy_players (id, month, adj, noun, num, kind, points)
      values (p_id, p_month, p_adj, p_noun, p_num, p_kind, least(greatest(p_points, 0), 1500));
  end if;
end $$;
revoke all on function galaxy_submit from public;
grant execute on function galaxy_submit to anon, authenticated;
```

That's it: players.html starts showing stars as soon as people join. Until then it shows an empty galaxy with a "be the first" message (never fake players).
To remove a rude or broken entry: **Table editor → galaxy_players → delete the row**.


## 7. One-tap packs with Stripe (Apple Pay / Google Pay), added 17 Dec 2026

Paying through Stripe Payment Links instead of the Ko-fi Shop: one tap with Apple Pay / Google Pay / card,
only Stripe's card fee (no Ko-fi 5% shop fee), and the coins arrive in the app by themselves (no email or code).
Until the 3 links are pasted into `docs/coins.js`, the app keeps using the Ko-fi Shop as before.

**a) Supabase, SQL Editor → New query → Run:**

```sql
alter table public.coin_purchases add column if not exists ref text;
alter table public.coin_purchases alter column email drop not null;
create unique index if not exists coin_purchases_ref on public.coin_purchases (ref) where ref is not null;

-- The app swaps its long random ticket for the coins, once.
create or replace function public.claim_ref(p_ref text) returns int
language plpgsql security definer set search_path = public as $$
declare total int;
begin
  if p_ref is null or length(p_ref) < 30 then return 0; end if;
  with c as (
    update coin_purchases set claimed_at = now()
    where ref = p_ref and claimed_at is null
    returning coins)
  select coalesce(sum(coins), 0) into total from c;
  return total;
end $$;
revoke all on function public.claim_ref(text) from public;
grant execute on function public.claim_ref(text) to anon, authenticated;
-- the webhooks write with the service role: it needs table rights (missing at first → "42501 permission denied")
grant select, insert, update on table public.coin_purchases to service_role;
grant usage, select on all sequences in schema public to service_role;
```

**b) Stripe → Payment Links → New**, three times (one-time, GBP):
| Product | Price |
|---|---|
| 10 Galaxy coins | £0.99 |
| 50 Galaxy coins | £3.99 |
| 150 Galaxy coins | £8.99 |
- Leave "Let customers adjust quantity" **off**.
- After payment → **Don't show confirmation page** → redirect to `https://midnightsatellite.space/space/paid.html`
- Apple Pay and Google Pay show by themselves when they're on in Stripe → Settings → Payment methods.
- Note each link's URL (`https://buy.stripe.com/...`) and its ID (`plink_...`, shown on the link's page).

**c) Supabase → Edge Functions → Deploy a new function `stripe-webhook`**: paste `supabase/functions/stripe-webhook/index.ts`
from this repo. Turn **off "Verify JWT"**. URL: `https://ymsrxdfpnuoarbyoxdxk.supabase.co/functions/v1/stripe-webhook`

**d) Stripe → Developers → Webhooks → Add endpoint**: that URL, events `checkout.session.completed` and
`checkout.session.async_payment_succeeded`. Copy its **signing secret** (`whsec_...`).

**e) Supabase → Edge Functions → Secrets:**
- `STRIPE_WEBHOOK_SECRET` = the `whsec_...` from step d
- `STRIPE_PACKS` = `{"plink_AAA":10,"plink_BBB":50,"plink_CCC":150}` with your 3 link IDs

**f) Tell Claude the 3 `buy.stripe.com` links**: they go into `docs/coins.js` (`stripe:` on each pack).
