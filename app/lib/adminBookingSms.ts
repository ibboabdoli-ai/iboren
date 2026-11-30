import type { SupabaseClient } from "@supabase/supabase-js";

type Alert = {
  supabase: SupabaseClient | null;
  kind: "public" | "booking";
  id: string;
  bookingNumber: string | null;
};

const SMS_ENDPOINT = "https://api.brevo.com/v3/transactionalSMS/sms";

export async function notifyAdminBookingSms(input: Alert): Promise<void> {
  // Explicit opt-in; previews and local development must never send real SMS.
  if (process.env.VERCEL_ENV !== "production" || process.env.IBOREN_ADMIN_SMS_ENABLED !== "true") return;

  const apiKey = process.env.IBOREN_BREVO_API_KEY?.trim();
  const sender = process.env.IBOREN_ADMIN_SMS_SENDER?.trim();
  const recipient = process.env.IBOREN_ADMIN_SMS_TO?.trim();
  const reference = `${input.kind}:${input.id}`;
  if (!apiKey || !sender || !/^[A-Za-z0-9]{3,11}$/.test(sender) ||
      !recipient || !/^\+[1-9]\d{7,14}$/.test(recipient) ||
      !input.supabase || !/^[A-Za-z0-9:_-]{1,120}$/.test(reference)) {
    console.warn("IBOREN_ADMIN_SMS_CONFIG_MISSING");
    return;
  }

  const db = input.supabase;
  // Atomic reservation prevents duplicate sends and caps public-form abuse.
  try {
    const { data, error } = await db.rpc("reserve_iboren_admin_sms", { p_reference: reference })
      .abortSignal(AbortSignal.timeout(2000));
    if (error || data !== "reserved") {
      console.warn("IBOREN_ADMIN_SMS_NOT_RESERVED", { reference, reason: error ? "store_error" : String(data) });
      return;
    }
  } catch {
    console.warn("IBOREN_ADMIN_SMS_RESERVATION_FAILED", { reference });
    return;
  }

  const bookingRef = input.bookingNumber && /^[A-Za-z0-9_-]{1,60}$/.test(input.bookingNumber)
    ? input.bookingNumber : input.id.slice(0, 60);
  // No customer names, phone numbers, addresses or notes leave the booking system.
  const content = `Iboren: Ny stadforfragan ${bookingRef}. Kontrollera adminpanelen pa iboren.se.`;
  let status: "accepted" | "failed" | "unknown" = "unknown";
  try {
    const response = await fetch(SMS_ENDPOINT, {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ sender, recipient, content, type: "transactional" }),
      signal: AbortSignal.timeout(3000)
    });
    status = response.ok ? "accepted" : "failed";
    if (!response.ok) console.warn("IBOREN_ADMIN_SMS_PROVIDER_FAILED", { reference, status: response.status });
  } catch {
    // The provider may have accepted the message before a timeout; do not retry blindly.
    console.warn("IBOREN_ADMIN_SMS_PROVIDER_UNKNOWN", { reference });
  }

  try {
    const { error } = await db.from("admin_sms_alerts").update({ status }).eq("reference", reference)
      .abortSignal(AbortSignal.timeout(2000));
    if (error) console.warn("IBOREN_ADMIN_SMS_STATUS_FAILED", { reference });
  } catch {
    console.warn("IBOREN_ADMIN_SMS_STATUS_FAILED", { reference });
  }
}
