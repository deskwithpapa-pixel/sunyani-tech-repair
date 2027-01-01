// Supabase "Send SMS" Auth Hook. Supabase creates the 6-digit code and calls this
// function; we send it through Arkesel (Ghana). Secrets (set by the owner, never in files):
//   SEND_SMS_HOOK_SECRET  - from Supabase > Authentication > Hooks
//   ARKESEL_API_KEY       - from the Arkesel dashboard
//   ARKESEL_SENDER_ID     - optional, registered sender name (max 11 characters)
import { Webhook } from "npm:standardwebhooks@1.0.0";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: { message: "Method not allowed" } });

  const hookSecret = (Deno.env.get("SEND_SMS_HOOK_SECRET") ?? "").replace("v1,whsec_", "");
  const apiKey = Deno.env.get("ARKESEL_API_KEY");
  if (!hookSecret || !apiKey) return json(500, { error: { message: "SMS is not configured" } });

  const payload = await req.text();
  let event: { user?: { phone?: string }; sms?: { otp?: string } };
  try {
    event = new Webhook(hookSecret).verify(payload, Object.fromEntries(req.headers)) as typeof event;
  } catch {
    return json(401, { error: { message: "Invalid signature" } });
  }

  const phone = (event.user?.phone ?? "").replace(/\D/g, "");
  const otp = event.sms?.otp ?? "";
  if (!/^233\d{9}$/.test(phone) || !/^\d{4,8}$/.test(otp)) {
    return json(400, { error: { message: "Only Ghana numbers are supported" } });
  }

  try {
    const res = await fetch("https://sms.arkesel.com/api/v2/sms/send", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: Deno.env.get("ARKESEL_SENDER_ID") || "iAura",
        message: `Your iAura code is ${otp}. It expires in 10 minutes. Never share it with anyone.`,
        recipients: [phone],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || (out as { status?: string }).status === "error") {
      console.error("[sms-hook] provider refused", res.status, JSON.stringify(out).slice(0, 300));
      return json(502, { error: { message: "Could not send the SMS" } });
    }
  } catch (e) {
    console.error("[sms-hook] send failed", e instanceof Error ? e.message : e);
    return json(502, { error: { message: "Could not send the SMS" } });
  }
  return json(200, {});
});
