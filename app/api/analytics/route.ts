import { NextResponse } from "next/server";
import { getReviewAdminClient } from "../../lib/reviews";
import { publicAnalyticsPath } from "../../lib/siteMetadata";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const allowedEvents = new Set([
  "page_view",
  "quote_cta_click",
  "booking_cta_click",
  "booking_form_started",
  "booking_request_submitted"
]);
const noStoreHeaders = { "Cache-Control": "no-store, max-age=0" };

export async function POST(request: Request) {
  // Preview deployments may share the production database. Browser smoke tests
  // must not be recorded as customer traffic. VERCEL_ENV is server-controlled.
  if (process.env.VERCEL_ENV === "preview") {
    return NextResponse.json({ ok: true, ignored: true }, { headers: noStoreHeaders });
  }
  const body = await request.json().catch(() => null) as { event?: unknown; path?: unknown } | null;
  const event = String(body?.event || "");
  const path = publicAnalyticsPath(body?.path);
  if (!allowedEvents.has(event) || !path) return NextResponse.json({ ok: false }, { status: 400, headers: noStoreHeaders });
  const language = path === "/en" || path.startsWith("/en/") ? "en" : "sv";

  const supabase = getReviewAdminClient();
  if (!supabase) return NextResponse.json({ ok: false }, { status: 503, headers: noStoreHeaders });

  const { error } = await supabase.from("site_events").insert({ event_name: event, path, language });
  if (error) {
    console.warn("IBOREN_ANALYTICS_EVENT_FAILED", { code: error.code });
    return NextResponse.json({ ok: false }, { status: 503, headers: noStoreHeaders });
  }
  return NextResponse.json({ ok: true }, { headers: noStoreHeaders });
}
