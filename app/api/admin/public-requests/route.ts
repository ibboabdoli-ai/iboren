import { searchArguments, searchPage } from "../../../lib/adminSearchPage";
import { isActiveAdmin } from "@/app/lib/serverRole";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const allowedStatuses = ["new", "reviewed", "rejected", "converted"];

type AdminPublicRequest = {
  id: string;
  external_id: string;
  booking_number: string | null;
  status: string | null;
  language: string | null;
  service: string;
  area: string;
  address: string | null;
  size_sqm: number | null;
  frequency: string | null;
  preferred_date: string | null;
  time_window: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  customer_type: string | null;
  rut_requested: boolean | null;
  notes: string | null;
  admin_notes: string | null;
  converted_booking_id: string | null;
  source: string | null;
  created_at: string;
  updated_at: string | null;
};

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function verifyAdmin(request: Request) {
  const supabase = getAdminClient();
  if (!supabase) return { ok: false as const, status: 500, message: "Missing Supabase admin environment variables." };

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) return { ok: false as const, status: 401, message: "Missing access token." };

  const { data, error } = await supabase.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (error || !email) return { ok: false as const, status: 401, message: "Invalid session." };
  if (!(await isActiveAdmin(supabase, data.user?.id || ""))) return { ok: false as const, status: 403, message: "Admin access required." };

  return { ok: true as const, supabase, user: data.user };
}

function statusCount(requests: AdminPublicRequest[], status: string) {
  return requests.filter((request) => (request.status || "new") === status).length;
}

async function list(request: Request) {
  const admin = await verifyAdmin(request);
  if (!admin.ok) return NextResponse.json({ ok: false, message: admin.message }, { status: admin.status });

  const searching = request.method === "POST";
  const args = searching ? await searchArguments(request) : null;
  if (searching && !args) return NextResponse.json({ ok: false, message: "Ogiltig sökning." }, { status: 400 });

  const source = args ? admin.supabase.rpc("admin_search_public_booking_requests", args) : admin.supabase.from("public_booking_requests");
  const query = source
    .select("id, external_id, booking_number, status, language, service, area, address, size_sqm, frequency, preferred_date, time_window, customer_name, customer_email, customer_phone, customer_type, rut_requested, notes, admin_notes, converted_booking_id, source, created_at, updated_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  const { data, error } = await (args ? query : query.limit(200));

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });

  const { page: requests, nextCursor } = searchPage((data ?? []) as AdminPublicRequest[]);
  return NextResponse.json({
    ok: true,
    requests,
    nextCursor,
    rawCount: requests.length,
    statuses: allowedStatuses,
    counts: {
      new: statusCount(requests, "new"),
      reviewed: statusCount(requests, "reviewed"),
      rejected: statusCount(requests, "rejected"),
      converted: statusCount(requests, "converted")
    }
  });
}

export { list as GET, list as POST };
