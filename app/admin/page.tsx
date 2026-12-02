"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, User } from "@supabase/supabase-js";
import { ArrowDownUp, ArrowLeft, ChevronDown, CheckCircle2, Loader2, RefreshCw, Search, ShieldCheck, XCircle } from "lucide-react";
import AdminCsvExport from "./AdminCsvExport";
import AdminNoteBox from "./AdminNoteBox";
import AdminRecurringGroupView from "./AdminRecurringGroupView";
import AdminRoleManager from "./AdminRoleManager";
import AvailableCleanersBox from "./AvailableCleanersBox";
import styles from "./admin.module.css";

type StaffStatus = { required: number; confirmed: number; accepted: number; offered: number; names?: string[] };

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
  staff_status: StaffStatus | null;
  status: string | null;
  created_at: string;
};

const statuses = ["all", "new", "confirmed", "completed", "cancelled"];
const workflowFilters = [
  { id: "needs_action", label: "Att göra", hint: "Aktiva bokningar" },
  { id: "this_week", label: "Denna vecka", hint: "Kommande 7 dagar" },
  { id: "next_30", label: "Nästa 30 dagar", hint: "Kommande bokningar" },
  { id: "recurring", label: "Återkommande", hint: "Upprepade besök" },
  { id: "all", label: "Alla", hint: "Alla bokningar" }
] as const;

type SortMode = "newest" | "oldest" | "booking_date" | "customer";
type WorkflowFilter = typeof workflowFilters[number]["id"];

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false
    }
  });
}

function statusLabel(status: string | null) {
  if (status === "cancelled") return "Avbokad";
  if (status === "confirmed") return "Bekräftad";
  if (status === "completed") return "Klar";
  return "Ny";
}

function staffLabel(booking: AdminBooking) {
  const staff = booking.staff_status;
  if (!staff) return "Status okänd";
  if (staff.confirmed > 0) return `${staff.confirmed}/${staff.required} ${staff.confirmed === 1 ? "bekräftad" : "bekräftade"}`;
  if (staff.accepted > 0) return `${staff.accepted} har svarat ja`;
  if (staff.offered > 0) return `${staff.offered} väntar på svar`;
  return booking.status === "cancelled" || booking.status === "completed" ? "Ingen tilldelad" : "Behöver bemannas";
}

function statusPillClass(status: string | null) {
  if (status === "cancelled") return "bg-red-100 text-red-800 ring-1 ring-red-200";
  if (status === "confirmed") return "bg-green-100 text-green-800 ring-1 ring-green-200";
  if (status === "completed") return "bg-ink text-porcelain ring-1 ring-ink/20";
  return "bg-burgundy text-porcelain ring-1 ring-burgundy/20";
}

function statusCardClass(status: string | null) {
  if (status === "cancelled") return "border-red-200 bg-red-50/70 opacity-80";
  if (status === "confirmed") return "border-green-200 bg-green-50/70";
  if (status === "completed") return "border-ink/15 bg-porcelain";
  return "border-burgundy/20 bg-cream";
}

function statusAccentClass(status: string | null) {
  if (status === "cancelled") return "bg-red-500";
  if (status === "confirmed") return "bg-green-500";
  if (status === "completed") return "bg-ink";
  return "bg-burgundy";
}

function statusCount(bookings: AdminBooking[], status: string) {
  if (status === "all") return bookings.length;
  return bookings.filter((booking) => (booking.status || "new") === status).length;
}

function bookingReference(booking: Pick<AdminBooking, "id" | "booking_number">) {
  if (booking.booking_number) return { label: "Bokningsnummer", value: booking.booking_number };
  return { label: "Boknings-ID", value: booking.id ? booking.id.slice(0, 8).toUpperCase() : "—" };
}

function searchableText(booking: AdminBooking) {
  return [
    booking.booking_number,
    booking.id,
    booking.service,
    booking.area,
    booking.address,
    booking.customer_name,
    booking.customer_email,
    booking.customer_phone,
    booking.preferred_date,
    booking.frequency,
    booking.time_window,
    booking.notes,
    booking.admin_notes,
    statusLabel(booking.status)
  ].filter(Boolean).join(" ").toLowerCase();
}

function parseBookingDate(value: string | null) {
  if (!value) return null;
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function daysFromToday(value: string | null) {
  const date = parseBookingDate(value);
  if (!date) return null;
  const today = startOfToday();
  return Math.floor((date.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

function isUpcomingWithin(value: string | null, days: number) {
  const diff = daysFromToday(value);
  return diff !== null && diff >= 0 && diff <= days;
}

function getRecurringInfo(booking: AdminBooking) {
  const notes = booking.notes || "";
  const match = notes.match(/Visit:\s*(\d+)\s*of\s*(\d+)/i);
  if (match) return { current: Number(match[1]), total: Number(match[2]) };

  const frequency = (booking.frequency || "").toLowerCase();
  const recurringFrequency = ["varje vecka", "every week", "varannan vecka", "every other week", "varje månad", "every month", "weekly", "biweekly", "monthly"];
  if (recurringFrequency.includes(frequency)) return { current: null, total: null };

  return null;
}

function isRecurringBooking(booking: AdminBooking) {
  return Boolean(getRecurringInfo(booking));
}

function workflowMatches(booking: AdminBooking, view: WorkflowFilter) {
  const status = booking.status || "new";
  if (view === "all") return true;
  if (view === "needs_action") return status !== "completed" && status !== "cancelled";
  if (view === "this_week") return isUpcomingWithin(booking.preferred_date, 7) && status !== "completed" && status !== "cancelled";
  if (view === "next_30") return isUpcomingWithin(booking.preferred_date, 30) && status !== "completed" && status !== "cancelled";
  if (view === "recurring") return isRecurringBooking(booking) && status !== "completed" && status !== "cancelled";
  return true;
}

function workflowCount(bookings: AdminBooking[], view: WorkflowFilter) {
  return bookings.filter((booking) => workflowMatches(booking, view)).length;
}

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [rawCount, setRawCount] = useState<number | null>(null);
  const [duplicateCount, setDuplicateCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [workflowFilter, setWorkflowFilter] = useState<WorkflowFilter>("needs_action");
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("booking_date");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredBookings = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = bookings.filter((booking) => {
      const workflowOk = workflowMatches(booking, workflowFilter);
      const statusOk = filter === "all" || (booking.status || "new") === filter;
      const searchOk = !query || searchableText(booking).includes(query);
      return workflowOk && statusOk && searchOk;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === "oldest") return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sortMode === "booking_date") return String(a.preferred_date || "9999-12-31").localeCompare(String(b.preferred_date || "9999-12-31"));
      if (sortMode === "customer") return a.customer_name.localeCompare(b.customer_name, "sv");
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [bookings, filter, workflowFilter, search, sortMode]);

  const quickStats = useMemo(() => statuses.map((status) => ({ status, count: statusCount(bookings, status) })), [bookings]);
  const workflowStats = useMemo(() => workflowFilters.map((item) => ({ ...item, count: workflowCount(bookings, item.id) })), [bookings]);

  async function getToken() {
    const supabase = getSupabase();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }

  async function loadBookings() {
    setBookingsLoading(true);
    setMessage("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Du behöver logga in igen.");
      const response = await fetch("/api/admin/bookings", { cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.message || "Kunde inte hämta bokningar.");
      const nextBookings = result.bookings || [];
      setBookings(nextBookings);
      setRawCount(typeof result.rawCount === "number" ? result.rawCount : null);
      setDuplicateCount(typeof result.duplicateCount === "number" ? result.duplicateCount : 0);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Något gick fel.");
    }
    setBookingsLoading(false);
  }

  const updateStaffStatus = useCallback((bookingId: string, staffStatus: StaffStatus) => {
    setBookings((current) => {
      const booking = current.find((item) => item.id === bookingId);
      const previous = booking?.staff_status;
      if (!booking || (previous && previous.required === staffStatus.required &&
        previous.confirmed === staffStatus.confirmed && previous.accepted === staffStatus.accepted &&
        previous.offered === staffStatus.offered && previous.names === staffStatus.names)) return current;
      return current.map((item) => item.id === bookingId ? { ...item, staff_status: staffStatus } : item);
    });
  }, []);

  async function updateStatus(bookingId: string, status: string) {
    setUpdatingId(bookingId);
    setMessage("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Du behöver logga in igen.");
      const response = await fetch(`/api/admin/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.message || "Kunde inte uppdatera status.");
      setBookings((current) => current.map((booking) => booking.id === bookingId ? { ...booking, status } : booking));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Något gick fel.");
    }
    setUpdatingId(null);
  }

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const supabase = getSupabase();
      if (!supabase) {
        setMessage("Supabase environment variables saknas.");
        setLoading(false);
        return;
      }

      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      setUser(data.user ?? null);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (token) {
          const roleResponse = await fetch("/api/me/role", { headers: { Authorization: `Bearer ${token}` } });
          const roleResult = await roleResponse.json().catch(() => null);
          if (!cancelled) setIsAdmin(Boolean(roleResponse.ok && roleResult?.ok && roleResult.role === "admin" && roleResult.active));
        }
      } catch {
        if (!cancelled) setMessage("Kunde inte kontrollera adminåtkomst just nu.");
      }
      if (!cancelled) setLoading(false);
    }

    void init();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (user && isAdmin) void loadBookings();
  }, [user, isAdmin]);

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-cream text-burgundy"><Loader2 className="h-8 w-8 animate-spin" /></main>;
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-cream py-16 text-ink">
        <section className="luxe-container max-w-2xl rounded-[2rem] bg-porcelain p-8 shadow-soft">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-burgundy"><ArrowLeft size={17} /> Tillbaka</Link>
          <h1 className="display text-5xl font-bold text-burgundy">Admin</h1>
          <p className="mt-4 leading-8 text-ink/70">Du behöver logga in som admin för att se den här sidan.</p>
          <Link href="/login" className="btn-primary mt-7">Logga in</Link>
        </section>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="min-h-screen bg-cream py-16 text-ink">
        <section className="luxe-container max-w-2xl rounded-[2rem] bg-porcelain p-8 shadow-soft">
          <Link href="/profile" className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-burgundy"><ArrowLeft size={17} /> Tillbaka</Link>
          <h1 className="display text-5xl font-bold text-burgundy">Ingen adminåtkomst</h1>
          <p className="mt-4 leading-8 text-ink/70">Inloggad som {user.email}. Den här sidan är bara för admin.</p>
        </section>
      </main>
    );
  }

  return (
    <main className={`min-h-screen bg-cream text-ink ${styles.workspacePage}`}>
      <section className="luxe-container">
        <div className={styles.deskHeading}>
          <h1>Bokningar</h1>
          <div className={styles.workspaceActions}>
            <AdminCsvExport bookings={filteredBookings} />
            <button type="button" onClick={loadBookings} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-porcelain px-3 py-2 text-sm font-bold text-burgundy">
              {bookingsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Uppdatera
            </button>
          </div>
        </div>

        <div className={`mt-3 ${styles.filterPanel}`}>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <label className="relative block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-burgundy/70" aria-hidden="true" />
              <input aria-label="Sök bokningar" value={search} onChange={(event) => setSearch(event.target.value)} className="min-h-11 w-full rounded-xl border border-burgundy/20 bg-cream py-2 pl-9 pr-3 text-sm font-semibold text-ink" placeholder="Sök kund, adress eller bokningsnummer" />
            </label>
            <select aria-label="Filtrera bokningsstatus" value={filter} onChange={(event) => setFilter(event.target.value)} className="min-h-11 rounded-xl border border-burgundy/20 bg-cream px-3 text-sm font-semibold">
              {quickStats.map(({ status, count }) => <option key={status} value={status}>{status === "all" ? "Alla statusar" : statusLabel(status)} ({count})</option>)}
            </select>
            <label className="relative block">
              <ArrowDownUp className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-burgundy/70" aria-hidden="true" />
              <select aria-label="Sortera bokningar" value={sortMode} onChange={(event) => setSortMode(event.target.value as SortMode)} className="min-h-11 w-full rounded-xl border border-burgundy/20 bg-cream py-2 pl-9 pr-3 text-sm font-bold text-ink">
                <option value="booking_date">Sortera: bokningsdatum</option>
                <option value="newest">Sortera: nyast först</option>
                <option value="oldest">Sortera: äldst först</option>
                <option value="customer">Sortera: kundnamn</option>
              </select>
            </label>
          </div>
          <label className="flex items-center justify-between gap-2 text-sm font-bold text-burgundy sm:hidden">
            Arbetsflöde
            <select aria-label="Välj arbetsflöde" value={workflowFilter} onChange={(event) => setWorkflowFilter(event.target.value as WorkflowFilter)} className="min-w-0 rounded-xl border border-burgundy/20 bg-cream px-3">
              {workflowStats.map(({ id, label, count }) => <option key={id} value={id}>{label} ({count})</option>)}
            </select>
          </label>
          <div className={`${styles.filterGroup} ${styles.desktopWorkflow}`} role="group" aria-labelledby="booking-workflow-label">
            <span className={styles.filterLabel} id="booking-workflow-label">Arbetsflöde</span>
            {workflowStats.map(({ id, label, hint, count }) => (
              <button type="button" key={id} onClick={() => setWorkflowFilter(id)} aria-pressed={workflowFilter === id} title={hint} className={styles.filterChoice}>
                <span>{label}</span><span className={styles.filterCount}>{count}</span>
              </button>
            ))}
          </div>
          <p role="status" className="text-sm text-ink/70">
            Visar {filteredBookings.length} av {bookings.length} bokningar
            {rawCount !== null && rawCount !== bookings.length && ` · Totalt i databasen: ${rawCount}`}
            {duplicateCount > 0 && ` · Dolda dubletter: ${duplicateCount}`}
          </p>
        </div>

        <div className="mt-3">
          {message && <p role="status" className="mb-3 rounded-xl bg-burgundy/10 p-3 text-sm text-burgundy">{message}</p>}

          <div className="grid gap-3" aria-busy={bookingsLoading}>
            {bookingsLoading ? (
              <div className="grid min-h-40 place-items-center text-burgundy"><Loader2 className="h-7 w-7 animate-spin" /></div>
            ) : filteredBookings.length === 0 ? (
              <div className="rounded-[2rem] border border-dashed border-burgundy/20 bg-cream p-6 text-ink/65">Inga bokningar matchar filter/sökning.</div>
            ) : workflowFilter === "recurring" ? (
              <AdminRecurringGroupView bookings={filteredBookings} updatingId={updatingId} updateStatus={updateStatus} getToken={getToken} />
            ) : (
              filteredBookings.map((booking) => {
                const currentStatus = booking.status || "new";
                const isUpdating = updatingId === booking.id;
                const recurring = getRecurringInfo(booking);
                const reference = bookingReference(booking);

                return (
                  <article key={booking.id} className={`${styles.bookingCard} relative min-w-0 overflow-hidden rounded-2xl border shadow-sm ${statusCardClass(currentStatus)}`}>
                    <span className={`absolute inset-y-0 left-0 w-1.5 ${statusAccentClass(currentStatus)}`} />
                    <details className="group">
                      <summary className={styles.bookingSummary}>
                        <span className={styles.visitColumn}>
                          <strong>{booking.service} · {booking.area}</strong>
                          <span>{booking.customer_name}{booking.address ? ` · ${booking.address}` : ""}</span>
                          <span className={styles.bookingReference}>{reference.label}: {reference.value}</span>
                        </span>
                        <span className={styles.summaryColumn}>
                          <span className={styles.columnLabel}>Besöksdatum</span>
                          <strong>{booking.preferred_date || "Datum saknas"}</strong>
                          {recurring && <span>Återkommande {recurring.current && recurring.total ? `${recurring.current}/${recurring.total}` : "besök"}</span>}
                        </span>
                        <span className={styles.summaryColumn}>
                          <span className={styles.columnLabel}>Bokning</span>
                          <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-1 text-xs font-bold ${statusPillClass(currentStatus)}`}><ShieldCheck size={14} aria-hidden="true" />{currentStatus === "new" ? "Ny (ej bekräftad)" : statusLabel(currentStatus)}</span>
                        </span>
                        <span className={styles.summaryColumn}>
                          <span className={styles.columnLabel}>Personal</span>
                          {booking.staff_status?.names?.map((name, i) => <strong key={i}>{name}</strong>)}
                          <span>{staffLabel(booking)}</span>
                        </span>
                        <ChevronDown className={styles.rowChevron} size={18} aria-hidden="true" />
                      </summary>

                      <div className="border-t border-burgundy/10 px-4 pb-4 pt-3 pl-5">
                        <div className={styles.bookingActions}>
                          <span className={styles.columnLabel}>Ändra bokningen</span>
                          <select aria-label={`Status för ${reference.value}`} value={currentStatus} onChange={(event) => updateStatus(booking.id, event.target.value)} disabled={isUpdating} className="w-full rounded-xl border border-burgundy/10 bg-porcelain px-3 py-2 text-sm font-bold text-ink outline-none disabled:opacity-50 sm:w-auto">
                            <option value="new">Ny</option>
                            <option value="confirmed">Bekräftad</option>
                            <option value="completed">Klar</option>
                            <option value="cancelled">Avbokad</option>
                          </select>
                          <button disabled={isUpdating || currentStatus === "confirmed"} onClick={() => updateStatus(booking.id, "confirmed")} className="inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-2 text-sm font-bold text-green-800 ring-1 ring-green-200 disabled:opacity-40"><CheckCircle2 className="h-4 w-4" /> Bekräfta</button>
                          <button disabled={isUpdating || currentStatus === "completed"} onClick={() => updateStatus(booking.id, "completed")} className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-porcelain ring-1 ring-ink/15 disabled:opacity-40"><CheckCircle2 className="h-4 w-4" /> Klar</button>
                          <button disabled={isUpdating || currentStatus === "cancelled"} onClick={() => updateStatus(booking.id, "cancelled")} className="inline-flex items-center gap-2 rounded-full bg-red-100 px-4 py-2 text-sm font-bold text-red-800 ring-1 ring-red-200 disabled:opacity-40"><XCircle className="h-4 w-4" /> Avboka bokning</button>
                          {isUpdating && <span className="inline-flex items-center gap-2 rounded-full bg-porcelain px-4 py-2 text-sm font-bold text-burgundy"><Loader2 className="h-4 w-4 animate-spin" /> Uppdaterar</span>}
                        </div>

                        {currentStatus === "new" && Boolean(booking.staff_status?.confirmed) && (
                          <p className="mt-3 rounded-xl bg-gold/15 p-3 text-sm text-ink/80">Personal är bekräftad, men bokningen har fortfarande status Ny. Bekräfta bokningen separat när den ska bekräftas för kunden.</p>
                        )}

                        <div className="mt-3 grid gap-2 rounded-xl bg-porcelain/70 p-3 text-sm text-ink/68 md:grid-cols-2 xl:grid-cols-4">
                          <p><strong className="text-ink">Kund:</strong> {booking.customer_name}</p>
                          <p className="break-words"><strong className="text-ink">E-post:</strong> {booking.customer_email}</p>
                          <p><strong className="text-ink">Telefon:</strong> {booking.customer_phone || "—"}</p>
                          <p><strong className="text-ink">Datum:</strong> {booking.preferred_date || "—"}</p>
                          <p><strong className="text-ink">Storlek:</strong> {booking.size_sqm ? `${booking.size_sqm} kvm` : "—"}</p>
                          <p><strong className="text-ink">Frekvens:</strong> {booking.frequency || "—"}</p>
                          <p><strong className="text-ink">Tid:</strong> {booking.time_window || "—"}</p>
                          <p><strong className="text-ink">Skapad:</strong> {new Date(booking.created_at).toLocaleDateString("sv-SE")}</p>
                        </div>

                        <details className="mt-3 rounded-xl border border-burgundy/10 bg-porcelain p-3">
                          <summary className="cursor-pointer text-sm font-bold text-burgundy">Personal och erbjudanden</summary>
                          <AvailableCleanersBox bookingId={booking.id} getToken={getToken} onStaffChange={updateStaffStatus} />
                        </details>
                        {booking.notes && (
                          <details className="mt-3 rounded-xl border border-burgundy/10 bg-porcelain p-3">
                            <summary className="cursor-pointer text-sm font-bold text-burgundy">Förfrågans detaljer och prisunderlag</summary>
                            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-ink/70">{booking.notes}</p>
                          </details>
                        )}
                        <details className="mt-3 rounded-xl border border-burgundy/10 bg-porcelain p-3">
                          <summary className="cursor-pointer text-sm font-bold text-burgundy">Intern adminanteckning</summary>
                          <AdminNoteBox bookingId={booking.id} initialNote={booking.admin_notes || ""} />
                        </details>
                      </div>
                    </details>
                  </article>
                );
              })
            )}
          </div>
        </div>
        <div className="mt-3">
          <AdminRoleManager getToken={getToken} />
        </div>
      </section>
    </main>
  );
}
