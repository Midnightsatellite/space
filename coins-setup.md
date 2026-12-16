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
  - `COIN_PACKS` = `{"<code1>":10,"<code2>":50,"<code3>":150}` with your 3 codes

Copy the function URL: `https://ymsrxdfpnuoarbyoxdxk.supabase.co/functions/v1/kofi-webhook`

## 4. Ko-fi: point the webhook at Supabase

Ko-fi → Settings → **API** → Webhook URL → paste the function URL → **Update**.
Use "Send Single Shop Order Test" to check: a test row should appear in the `coin_purchases` table
(delete it afterwards).

## 5. Tell Claude the 3 shop links

Send the 3 links (`https://ko-fi.com/s/...`). They go into `docs/coins.js` (`PACKS`), and the buttons switch
from "Coming soon" to the prices.

---

**Notes**
- Free Supabase projects pause after a week with no activity: if purchases stop arriving, open Supabase and press *Restore*.
- Coins are kept on the device. A grown-up login (optional, kids still play without it) can later keep coins and scores on any device.
- A grown-up check (a times-table question) appears before the Ko-fi page opens.
