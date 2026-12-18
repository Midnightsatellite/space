// Supabase Edge Function: stripe-webhook
// Stripe calls this when a Galaxy coin pack is paid through a Stripe Payment Link.
// It records the purchase with the app's ticket (client_reference_id) so the app can collect the coins by itself.
// Secrets: STRIPE_WEBHOOK_SECRET (whsec_...) and STRIPE_PACKS ({"plink_...":10,"plink_...":50,"plink_...":150}).
// Settings: turn OFF "Verify JWT" (Stripe can't send one). No Stripe secret key is needed.
import { createClient } from "npm:@supabase/supabase-js@2";

const PACKS: Record<string, number> = JSON.parse(Deno.env.get("STRIPE_PACKS") ?? "{}");
const enc = new TextEncoder();

// Checks Stripe's signature (Stripe-Signature: t=...,v1=...) with the webhook signing secret, within 5 minutes.
async function verify(body: string, header: string, secret: string): Promise<boolean> {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = Number(parts.t); const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${t}.${body}`)));
  const hex = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  return sigs.some((s) => s.length === hex.length && [...s].reduce((d, c, i) => d | (c.charCodeAt(0) ^ hex.charCodeAt(i)), 0) === 0);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const body = await req.text();
  if (!(await verify(body, req.headers.get("stripe-signature") ?? "", Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? ""))) {
    return new Response("bad signature", { status: 400 });
  }
  const ev = JSON.parse(body);
  if (ev.type !== "checkout.session.completed" && ev.type !== "checkout.session.async_payment_succeeded") return new Response("ignored");
  const s = ev.data?.object ?? {};
  if (s.payment_status !== "paid") return new Response("not paid yet");
  const coins = PACKS[s.payment_link] ?? 0;
  if (!coins) return new Response("not a coin pack");
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { error } = await sb.from("coin_purchases").upsert({
    kofi_tx: `stripe:${s.id}`,
    email: s.customer_details?.email ? String(s.customer_details.email).toLowerCase() : null,
    coins,
    amount: typeof s.amount_total === "number" ? s.amount_total / 100 : null,
    currency: s.currency ?? null,
    ref: s.client_reference_id ?? null,
  }, { onConflict: "kofi_tx", ignoreDuplicates: true });
  if (error) console.error("coin_purchases upsert", error);
  return new Response(error ? `db error: ${error.code ?? ""} ${error.message ?? ""}` : "ok", { status: error ? 500 : 200 });
});
