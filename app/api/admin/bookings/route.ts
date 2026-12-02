import { searchArguments, searchPage } from "../../../lib/adminSearchPage";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const allowedStatuses = ["new", "confirmed", "completed", "cancelled"];
const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 500;

type AdminBooking = {
  id: string;
  booking_number: string | null;
  user_id: string | null;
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
  notes: string | null;
  admin_notes: string | null;
  cleaners_needed: number;
  status: string | null;
  created_at: string;
};

type StaffStatus = {
  required: number;
  confirmed: number;
  accepted: number;
  offered: number;
};

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

async function verifyAdmin(request: Request) {
  const supabase = getAdminClient();
  if (!supabase) {
    return { ok: false as const, status: 500, message: "Adminmiljön är inte korrekt konfigurerad." };
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (!token) {
    return { ok: false as const, status: 401, message: "Du behöver logga in igen." };
  }

  const { data, error } = await supabase.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();

  if (error || !email) {
    return { ok: false as const, status: 401, message: "Sessionen är inte giltig." };
  }

  const { data: roles, error: roleError } = await supabase
    .from("user_roles")
    .select("role, active")
    .eq("user_id", data.user.id)
    .limit(2);
  if (roleError) return { ok: false as const, status: 500, message: "Kunde inte kontrollera adminåtkomst." };
  const isAdminByRole = Boolean((roles || []).find((row) => row.active && row.role === "admin"));

  if (!isAdminByRole) {
    return { ok: false as const, status: 403, message: "Adminåtkomst krävs." };
  }

  return { ok: true as const, supabase, user: data.user };
}

function duplicateKey(booking: AdminBooking) {
  return [
    booking.user_id || "no-user",
    booking.service || "",
    booking.address || "",
    booking.size_sqm ?? "",
    booking.frequency || "",
    booking.preferred_date || "",
    booking.time_window || "",
    booking.customer_email || ""
  ].map((value) => String(value).trim().toLowerCase()).join("|");
}

function collapseDuplicateBookings(bookings: AdminBooking[]) {
  const kept = new Map<string, AdminBooking>();
  let duplicateCount = 0;

  for (const booking of bookings) {
    if ((booking.status || "new") === "cancelled") {
      kept.set(`cancelled:${booking.id}`, booking);
      continue;
    }

    const key = duplicateKey(booking);
    const existing = kept.get(key);

    if (!existing) {
      kept.set(key, booking);
      continue;
    }

    duplicateCount += 1;

    const existingTime = new Date(existing.created_at).getTime();
    const bookingTime = new Date(booking.created_at).getTime();
    if (bookingTime > existingTime) {
      kept.set(key, booking);
    }
  }

  return { bookings: Array.from(kept.values()), duplicateCount };
}

function numberParam(url: URL, name: string, fallback: number) {
  const value = Number.parseInt(url.searchParams.get(name) || "", 10);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

async function list(request: Request) {
  const admin = await verifyAdmin(request);
  if (!admin.ok) {
    return NextResponse.json({ ok: false, message: admin.message }, { status: admin.status });
  }

  const searching = request.method === "POST";
  const args = searching ? await searchArguments(request) : null;
  if (searching && !args) return NextResponse.json({ ok: false, message: "Ogiltig sökning." }, { status: 400 });

  const url = new URL(request.url);
  const page = Math.max(1, numberParam(url, "page", 1));
  const limit = Math.min(MAX_LIMIT, Math.max(1, numberParam(url, "limit", DEFAULT_LIMIT)));
  const status = url.searchParams.get("status") || "";
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const columns = "id, booking_number, user_id, service, area, address, size_sqm, frequency, preferred_date, time_window, customer_name, customer_email, customer_phone, notes, admin_notes, cleaners_needed, status, created_at";
  const source = args
    ? admin.supabase.rpc("admin_search_bookings", args).select(columns)
    : admin.supabase.from("bookings").select(columns, { count: "exact" });
  let query = source
    .order("created_at", { ascending: false, ...(args && { nullsFirst: false }) })
    .order("id", { ascending: false });
  if (!args) query = query.range(from, to);

  if (allowedStatuses.includes(status)) {
    query = query.eq("status", status);
  }

  const { data, error, count } = await query;

  if (error) {
    console.warn("IBOREN_ADMIN_BOOKINGS_FETCH_FAILED", { code: error.code });
    return NextResponse.json({ ok: false, message: "Kunde inte hämta bokningar just nu." }, { status: 500 });
  }

  const rawBookings = (data ?? []) as AdminBooking[];
  const { page: matches, nextCursor } = searchPage(rawBookings);
  const collapsed = args ? { bookings: matches, duplicateCount: 0 } : collapseDuplicateBookings(rawBookings);
  const bookingIds = collapsed.bookings.map((booking) => booking.id);
  const staffByBooking = new Map<string, Omit<StaffStatus, "required">>();
  let staffStatusAvailable = true;

  if (bookingIds.length) {
    for (let offset = 0; offset < bookingIds.length; offset += 100) {
      const { data: assignments, error: assignmentError } = await admin.supabase
        .from("booking_assignments")
        .select("booking_id, status")
        .in("booking_id", bookingIds.slice(offset, offset + 100))
        .in("status", ["assigned", "accepted", "confirmed", "completed"]);

      if (assignmentError) {
        staffStatusAvailable = false;
        console.warn("IBOREN_ADMIN_BOOKING_STAFF_STATUS_FAILED", { code: assignmentError.code });
        break;
      }

      for (const assignment of assignments || []) {
        const current = staffByBooking.get(assignment.booking_id) || { confirmed: 0, accepted: 0, offered: 0 };
        if (assignment.status === "confirmed" || assignment.status === "completed") current.confirmed += 1;
        if (assignment.status === "accepted") current.accepted += 1;
        if (assignment.status === "assigned") current.offered += 1;
        staffByBooking.set(assignment.booking_id, current);
      }
    }
  }

  return NextResponse.json({
    ok: true,
    bookings: collapsed.bookings.map((booking) => {
      const staff = staffByBooking.get(booking.id);
      return {
        ...booking,
        staff_status: staffStatusAvailable
          ? { required: Math.max(booking.cleaners_needed || 1, 1), confirmed: staff?.confirmed || 0, accepted: staff?.accepted || 0, offered: staff?.offered || 0 }
          : null
      };
    }),
    rawCount: count ?? rawBookings.length,
    duplicateCount: collapsed.duplicateCount,
    nextCursor,
    statuses: allowedStatuses,
    pagination: {
      page,
      limit,
      total: count ?? rawBookings.length,
      hasMore: typeof count === "number" ? to + 1 < count : rawBookings.length === limit
    }
  });
}

export { list as GET, list as POST };
