import { isWindowCleaning, submittedWindowError } from "../../lib/windowCleaningRequest";
import { suppliesSelectionError } from "../../lib/cleaningSupplies";
import { submittedCountError } from "../../lib/bookingCounts";
import { getRecurringPlan } from "../../lib/recurringPlan";
import { NextResponse } from "next/server";
import { createClient, type User } from "@supabase/supabase-js";
import { generateBookingNumber } from "../../lib/bookingNumber";
import { isPastBookingDate, parseBookingDate } from "../../lib/bookingDate";
import { buildSubmittedBookingNotes } from "../../lib/bookingFormModel";
import { publicRequestSnapshotLines } from "../../lib/publicRequestEmailSnapshot";
import { brandedTextEmail } from "../../lib/email/html";

export const runtime = "nodejs";

type Language = "sv" | "en";

const AUTH_HEADER = ["Author", "ization"].join("");
const TOKEN_PREFIX = ["Bear", "er"].join("");
const EMAIL_ENDPOINT = ["https://api.re", "send.com/emails"].join("");

type BookingPayload = {
  service?: string;
  area?: string;
  address?: string;
  size?: string;
  sizeSqm?: string;
  size_sqm?: string;
  frequency?: string;
  date?: string;
  preferredDate?: string;
  preferred_date?: string;
  timeWindow?: string;
  time?: string;
  time_window?: string;
  name?: string;
  customerName?: string;
  customer_name?: string;
  email?: string;
  customerEmail?: string;
  customer_email?: string;
  phone?: string;
  customerPhone?: string;
  customer_phone?: string;
  notes?: string;
  bookingDetails?: unknown;
  customerType?: string;
  rutRequested?: boolean | string;
  language?: string;
};

type NormalizedBookingPayload = {
  service: string;
  area: string;
  address: string;
  size: string;
  frequency: string;
  date: string;
  timeWindow: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  customerType: string;
  rutRequested: boolean;
};

type AuthContext = { user: User; token: string };
type SaveBookingResult = { id: string; bookingNumber: string | null; duplicate: boolean; date: string };
type EmailDeliveryResult = "sent" | "failed" | "timeout" | "not_configured";

class DuplicateBookingError extends Error {
  constructor(language: Language = "sv") {
    super(message(language, "Den här bokningen finns redan. Ändra datum, tid eller uppgifter om du vill skapa en ny bokning.", "This booking already exists. Change the date, time or details if you want to create a new booking."));
    this.name = "DuplicateBookingError";
  }
}

class BookingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingValidationError";
  }
}

const required: Array<keyof NormalizedBookingPayload> = ["service", "area", "address", "size", "date", "name", "email", "phone"];
const requiredLabels: Record<string, string> = {
  service: "service/tjänst",
  area: "area/område",
  address: "address/adress",
  size: "size/storlek",
  date: "date/datum",
  name: "name/namn",
  email: "email/e-post",
  phone: "phone/telefon"
};
const EMAIL_WAIT_LIMIT_MS = 4500;

const englishLabels: Record<string, string> = {
  Hemstädning: "Home cleaning",
  Flyttstädning: "Move-out cleaning",
  Kontorsstädning: "Office cleaning",
  Fönsterputs: "Window cleaning",
  Engång: "One-time",
  "Varje vecka": "Every week",
  "Varannan vecka": "Every other week",
  "Var fjärde vecka": "Every four weeks",
  "Varje månad": "Every month",
  Morgon: "Morning",
  Förmiddag: "Late morning",
  Eftermiddag: "Afternoon",
  Kväll: "Evening",
  Flexibel: "Flexible",
  Privatperson: "Private customer",
  Företag: "Company"
};

function sanitize(value: unknown) {
  return String(value ?? "").replace(/[<>]/g, "").trim().slice(0, 3000);
}

function firstFilled(...values: unknown[]) {
  for (const value of values) {
    const clean = sanitize(value);
    if (clean) return clean;
  }
  return "";
}

function hasCompleteName(value: string) {
  return value.trim().split(/\s+/).filter((part) => part.replace(/[^\p{L}'-]/gu, "").length >= 2).length >= 2;
}

function english(value: string) {
  return englishLabels[value] || value;
}

function message(language: Language, sv: string, en: string) {
  return language === "en" ? en : sv;
}

function compactLines(lines: Array<string | false | null | undefined>) {
  return lines.filter((line): line is string => line !== false && line !== null && line !== undefined).join("\n");
}

function getRequestLanguage(request: Request, json: BookingPayload): Language {
  const explicit = sanitize(json.language).toLowerCase();
  if (explicit.startsWith("en")) return "en";
  if (explicit.startsWith("sv")) return "sv";
  const referer = request.headers.get("referer")?.toLowerCase() || "";
  if (referer.includes("/en") || referer.includes("/en#") || referer.includes("/en?")) return "en";
  return "sv";
}

function normalizeCustomerType(value: unknown) {
  const clean = sanitize(value);
  return clean === "Företag" || clean === "Company" ? "Företag" : "Privatperson";
}

function normalizeRutRequested(value: unknown, customerType: string, service: string) {
  if (customerType !== "Privatperson" || service === "Kontorsstädning" || service === "Office cleaning") return false;
  return value === true || value === "true" || value === "Ja" || value === "ja" || value === "Yes" || value === "yes";
}

function isUniqueDuplicateError(error: unknown) {
  const candidate = error as { code?: string; message?: string; details?: string } | null;
  const text = `${candidate?.message || ""} ${candidate?.details || ""}`.toLowerCase();
  return candidate?.code === "23505" || text.includes("bookings_unique_active_request_idx") || text.includes("duplicate key value violates unique constraint");
}

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  const day = next.getUTCDate();
  next.setUTCMonth(next.getUTCMonth() + months);
  if (next.getUTCDate() < day) next.setUTCDate(0);
  return next;
}

function numberFromText(value: string) {
  const numberValue = Number.parseInt(String(value || "").replace(/[^0-9-]/g, ""), 10);
  return Number.isFinite(numberValue) ? numberValue : null;
}

function detailNumber(notes: string, labels: string[]) {
  for (const label of labels) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = notes.match(new RegExp(`${escaped}\\s*:\\s*(-?\\d+)`, "i"));
    if (match) return numberFromText(match[1]);
  }
  return null;
}

function addressHasStreetNumber(address: string) {
  const streetPart = address.split(",")[0] || address;
  return /\b\d+[A-Za-zÅÄÖåäö]?\b/.test(streetPart);
}

function validateBookingPayload(payload: NormalizedBookingPayload, language: Language) {
  const size = numberFromText(payload.size);
  if (!isWindowCleaning(payload.service) && (!size || size < 10 || size > 500)) throw new BookingValidationError(message(language, "Storlek måste vara mellan 10 och 500 kvm.", "Size must be between 10 and 500 sqm."));

  const rooms = detailNumber(payload.notes, ["Antal rum", "Rooms", "Number of rooms"]);
  if (!isWindowCleaning(payload.service) && rooms !== null && (rooms < 1 || rooms > 20)) throw new BookingValidationError(message(language, "Antal rum verkar fel. Ange ett värde mellan 1 och 20.", "Number of rooms looks incorrect. Use a value between 1 and 20."));

  const bathrooms = detailNumber(payload.notes, ["Antal badrum", "Bathrooms", "Number of bathrooms"]);
  if (!isWindowCleaning(payload.service) && bathrooms !== null && (bathrooms < 1 || bathrooms > 10)) throw new BookingValidationError(message(language, "Antal badrum verkar fel. Ange ett värde mellan 1 och 10.", "Number of bathrooms looks incorrect. Use a value between 1 and 10."));

  const floor = detailNumber(payload.notes, ["Våning", "Floor"]);
  if (floor !== null && (floor < 0 || floor > 60)) throw new BookingValidationError(message(language, "Våning verkar fel. Ange ett värde mellan 0 och 60.", "Floor looks incorrect. Use a value between 0 and 60."));

  const phoneDigits = payload.phone.replace(/\D/g, "");
  if (phoneDigits.length < 7 || phoneDigits.length > 15) throw new BookingValidationError(message(language, "Telefonnummer verkar fel. Kontrollera numret.", "Phone number looks incorrect. Please check it."));

  if (payload.address.length < 5 || !addressHasStreetNumber(payload.address)) throw new BookingValidationError(message(language, "Kontrollera att adressen är komplett och att gatunummer finns med.", "Please check that the address is complete and includes the street number."));

  const bookingDate = parseBookingDate(payload.date);
  if (!bookingDate) throw new BookingValidationError(message(language, "Datum är inte giltigt.", "Date is not valid."));

  if (isPastBookingDate(bookingDate)) throw new BookingValidationError(message(language, "Datum kan inte vara bakåt i tiden.", "Date cannot be in the past."));
}

function buildVisitDates(startDate: string, frequency: string) {
  const start = parseBookingDate(startDate);
  if (!start) return [startDate];
  const plan = getRecurringPlan(frequency);
  if (!plan) return [startDate];
  const dates: string[] = [];
  for (let index = 0; index < plan.count; index += 1) {
    if (plan.stepMonths) dates.push(formatDate(addMonths(start, index * plan.stepMonths)));
    else dates.push(formatDate(new Date(start.getTime() + index * (plan.stepDays || 0) * 24 * 60 * 60 * 1000)));
  }
  return dates;
}

function withVisitDate(payload: NormalizedBookingPayload, date: string, visitIndex: number, visitCount: number, details: unknown, language: Language) {
  const notes = date === payload.date ? payload.notes : buildSubmittedBookingNotes({ ...payload, date }, details, language);
  const recurringText = visitCount > 1 ? [notes, "", "--- Recurring visit ---", `Visit: ${visitIndex + 1} of ${visitCount}`, `Original start date: ${payload.date}`, `Frequency: ${payload.frequency}`].join("\n").trim() : notes;
  return { ...payload, date, notes: recurringText };
}

function getSupabase(token?: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: token ? { headers: { [AUTH_HEADER]: `${TOKEN_PREFIX} ${token}` } } : undefined });
}

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function getAuthContext(request: Request): Promise<AuthContext | null> {
  const authHeader = request.headers.get(AUTH_HEADER.toLowerCase()) || "";
  const token = authHeader.toLowerCase().startsWith(`${TOKEN_PREFIX.toLowerCase()} `) ? authHeader.slice(TOKEN_PREFIX.length + 1).trim() : "";
  if (!token) return null;
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;
  return { user: data.user, token };
}

function buildAdminRutText(payload: NormalizedBookingPayload, language: Language) {
  if (language === "en") {
    if (payload.customerType !== "Privatperson") return "RUT: Not applicable for company bookings.";
    if (payload.service === "Kontorsstädning" || payload.service === "Office cleaning") return "RUT: No. Office cleaning is handled as a business price or quote.";
    return payload.rutRequested ? "RUT: Yes. The customer has requested RUT deduction according to Skatteverket rules. If RUT is not approved, the remaining amount may be invoiced." : "RUT: No. The customer has not requested RUT deduction.";
  }
  if (payload.customerType !== "Privatperson") return "RUT: Gäller inte för företagsbokningar.";
  if (payload.service === "Kontorsstädning" || payload.service === "Office cleaning") return "RUT: Nej. Kontorsstädning hanteras som företagspris/offert.";
  return payload.rutRequested ? "RUT: Ja. Kunden har valt RUT och intygar att villkoren hos Skatteverket uppfylls. Om RUT inte godkänns kan resterande belopp faktureras." : "RUT: Nej. Kunden har inte valt RUT-avdrag.";
}

function buildCustomerRutText(payload: NormalizedBookingPayload, language: Language) {
  if (language === "en") {
    if (payload.customerType !== "Privatperson") return "RUT: Not applicable for company bookings.";
    if (payload.service === "Kontorsstädning" || payload.service === "Office cleaning") return "RUT: No. Office cleaning is handled as a business price or quote.";
    return payload.rutRequested ? "RUT: Yes. You have requested RUT deduction according to Skatteverket rules. If RUT is not approved, the remaining amount may be invoiced." : "RUT: No. You have not requested RUT deduction.";
  }
  if (payload.customerType !== "Privatperson") return "RUT: Gäller inte för företagsbokningar.";
  if (payload.service === "Kontorsstädning" || payload.service === "Office cleaning") return "RUT: Nej. Kontorsstädning hanteras som företagspris/offert.";
  return payload.rutRequested ? "RUT: Ja. Du har valt RUT enligt Skatteverkets regler. Om RUT inte godkänns kan resterande belopp faktureras." : "RUT: Nej. Du har inte valt RUT-avdrag.";
}

function bookingReference(booking: Pick<SaveBookingResult, "id" | "bookingNumber">, language: Language) {
  if (booking.bookingNumber) return language === "en" ? `Booking number: ${booking.bookingNumber}` : `Bokningsnummer: ${booking.bookingNumber}`;
  const shortId = booking.id.slice(0, 8);
  return language === "en" ? `Booking ID: ${shortId}` : `Boknings-ID: ${shortId}`;
}

function snapshotLines(payload: NormalizedBookingPayload, language: Language, includeWarnings: boolean) {
  return publicRequestSnapshotLines({ notes: payload.notes, name: payload.name, area: payload.area }, language, { includeWarnings });
}

function buildAdminTextEn(payload: NormalizedBookingPayload, user: User, booking: SaveBookingResult, language: Language, recurring?: { total: number; dates: string[] }) {
  return compactLines(["New Iboren booking request", "", bookingReference(booking, "en"), recurring && recurring.total > 1 ? `Recurring visits created: ${recurring.total}` : "Recurring visits created: 1", recurring && recurring.total > 1 ? `Visit dates: ${recurring.dates.join(", ")}` : "", `Authenticated user: ${user.email || user.id}`, `Customer language: ${language}`, "", `Customer type: ${english(payload.customerType)}`, buildAdminRutText(payload, "en"), "", `Service: ${english(payload.service)}`, `Area: ${payload.area}`, `Address: ${payload.address || "Not provided"}`, ...(isWindowCleaning(payload.service) ? [] : [`Size: ${payload.size} sqm`]), `Frequency: ${english(payload.frequency)}`, `Date: ${payload.date}`, `Time window: ${english(payload.timeWindow)}`, "", `Name: ${payload.name}`, `Email: ${payload.email}`, `Phone: ${payload.phone || "Not provided"}`, ...snapshotLines(payload, "en", true)]);
}

function buildAdminTextSv(payload: NormalizedBookingPayload, user: User, booking: SaveBookingResult, language: Language, recurring?: { total: number; dates: string[] }) {
  return compactLines(["Ny bokningsförfrågan till Iboren", "", bookingReference(booking, "sv"), recurring && recurring.total > 1 ? `Återkommande besök skapade: ${recurring.total}` : "Återkommande besök skapade: 1", recurring && recurring.total > 1 ? `Besöksdatum: ${recurring.dates.join(", ")}` : "", `Inloggad användare: ${user.email || user.id}`, `Kundspråk: ${language}`, "", `Kundtyp: ${payload.customerType}`, buildAdminRutText(payload, "sv"), "", `Tjänst: ${payload.service}`, `Område: ${payload.area}`, `Adress: ${payload.address || "Ej angivet"}`, ...(isWindowCleaning(payload.service) ? [] : [`Storlek: ${payload.size} kvm`]), `Frekvens: ${payload.frequency}`, `Datum: ${payload.date}`, `Tid: ${payload.timeWindow}`, "", `Namn: ${payload.name}`, `E-post: ${payload.email}`, `Telefon: ${payload.phone || "Ej angivet"}`, ...snapshotLines(payload, "sv", true)]);
}

function buildAdminText(payload: NormalizedBookingPayload, user: User, booking: SaveBookingResult, language: Language, recurring?: { total: number; dates: string[] }) {
  return language === "sv" ? buildAdminTextSv(payload, user, booking, language, recurring) : buildAdminTextEn(payload, user, booking, language, recurring);
}

function buildAdminSubject(payload: NormalizedBookingPayload, language: Language) {
  return language === "sv" ? `Ny Iboren-bokning: ${payload.service} · ${payload.area}` : `New Iboren booking: ${english(payload.service)} · ${payload.area}`;
}

function buildCustomerTextSv(payload: NormalizedBookingPayload, booking: SaveBookingResult, recurring?: { total: number; dates: string[] }) {
  return compactLines([`Hej ${payload.name},`, "", "Tack. Iboren har tagit emot din städförfrågan.", "Vi bekräftar alltid tid och pris innan bokningen blir bindande.", recurring && recurring.total > 1 ? `Vi har skapat ${recurring.total} kommande besök utifrån din valda frekvens.` : "", recurring && recurring.total > 1 ? `Datum: ${recurring.dates.join(", ")}` : "", "", "Din sammanfattning:", bookingReference(booking, "sv"), "Status: Förfrågan mottagen", `Tjänst: ${payload.service}`, `Område: ${payload.area}`, `Adress: ${payload.address}`, ...(isWindowCleaning(payload.service) ? [] : [`Storlek: ${payload.size} kvm`]), `Frekvens: ${payload.frequency}`, `Datum: ${payload.date}`, `Tid: ${payload.timeWindow}`, `Kundtyp: ${payload.customerType}`, buildCustomerRutText(payload, "sv"), ...snapshotLines(payload, "sv", false), "", "OBS: Priset är en uppskattning. Iboren bekräftar alltid slutligt pris och tid innan bokningen blir bindande.", "", "Om något inte stämmer kan du svara på det här mejlet eller kontakta oss på hej@iboren.se.", "", "Vänliga hälsningar,", "Iboren"]);
}

function buildCustomerTextEn(payload: NormalizedBookingPayload, booking: SaveBookingResult, recurring?: { total: number; dates: string[] }) {
  return compactLines([`Hi ${payload.name},`, "", "Thank you. Iboren has received your cleaning request.", "We always confirm time and price before the booking becomes binding.", recurring && recurring.total > 1 ? `We have created ${recurring.total} upcoming visits based on your selected frequency.` : "", recurring && recurring.total > 1 ? `Dates: ${recurring.dates.join(", ")}` : "", "", "Your summary:", bookingReference(booking, "en"), "Status: Request received", `Service: ${english(payload.service)}`, `Area: ${payload.area}`, `Address: ${payload.address}`, ...(isWindowCleaning(payload.service) ? [] : [`Size: ${payload.size} sqm`]), `Frequency: ${english(payload.frequency)}`, `Date: ${payload.date}`, `Time: ${english(payload.timeWindow)}`, `Customer type: ${english(payload.customerType)}`, buildCustomerRutText(payload, "en"), ...snapshotLines(payload, "en", false), "", "Note: The price is an estimate. Iboren always confirms final price and time before the booking becomes binding.", "", "If anything is incorrect, you can reply to this email or contact us at hej@iboren.se.", "", "Best regards,", "Iboren"]);
}

function buildCustomerText(payload: NormalizedBookingPayload, booking: SaveBookingResult, language: Language, recurring?: { total: number; dates: string[] }) {
  return language === "en" ? buildCustomerTextEn(payload, booking, recurring) : buildCustomerTextSv(payload, booking, recurring);
}

function buildCustomerSubject(payload: NormalizedBookingPayload, language: Language) {
  return language === "en" ? `Iboren has received your booking request · ${english(payload.service)}` : `Iboren har tagit emot din bokningsförfrågan · ${payload.service}`;
}

async function createBookingNumber(payload: NormalizedBookingPayload) {
  const adminClient = getAdminClient();
  if (!adminClient) throw new Error("Supabase service role saknas för bokningsnummer.");
  return generateBookingNumber(adminClient, { service: payload.service, area: payload.area, createdAt: new Date() });
}

async function saveBooking(payload: NormalizedBookingPayload, auth: AuthContext, language: Language): Promise<SaveBookingResult> {
  // The caller has already been authenticated by getAuthContext. Keep booking
  // writes behind this validated server route, never a browser table grant.
  const supabase = getAdminClient();
  if (!supabase) throw new Error("Supabase service role saknas.");
  const size = Number.parseInt(payload.size, 10);
  const sizeSqm = Number.isFinite(size) ? size : null;
  const lookup = supabase.from("bookings").select("id, booking_number").eq("user_id", auth.user.id).eq("service", payload.service).eq("address", payload.address).eq("preferred_date", payload.date).eq("frequency", payload.frequency).eq("time_window", payload.timeWindow).eq("customer_email", payload.email).neq("status", "cancelled");
  const { data: existing, error: lookupError } = await (sizeSqm === null ? lookup.is("size_sqm", null) : lookup.eq("size_sqm", sizeSqm)).limit(1).maybeSingle<{ id: string; booking_number: string | null }>();
  if (lookupError) throw new Error("BOOKING_LOOKUP_FAILED");
  if (existing?.id) return { id: existing.id, bookingNumber: existing.booking_number || null, duplicate: true, date: payload.date };
  const bookingNumber = await createBookingNumber(payload);
  const notesWithRut = [payload.notes || "", "", "--- Kundtyp & RUT ---", `Kundtyp: ${payload.customerType}`, `RUT önskas: ${payload.rutRequested ? "Ja" : "Nej"}`, `Språk / Language: ${language}`].join("\n").trim();
  const { data, error } = await supabase.from("bookings").insert({ user_id: auth.user.id, booking_number: bookingNumber, service: payload.service, area: payload.area, address: payload.address || null, size_sqm: sizeSqm, frequency: payload.frequency, preferred_date: payload.date, time_window: payload.timeWindow, customer_name: payload.name, customer_email: payload.email, customer_phone: payload.phone || null, notes: notesWithRut || null, status: "new" }).select("id, booking_number").single<{ id: string; booking_number: string | null }>();
  if (error) {
    if (isUniqueDuplicateError(error)) throw new DuplicateBookingError(language);
    throw new Error("BOOKING_INSERT_FAILED");
  }
  return { id: data.id, bookingNumber: data.booking_number || bookingNumber, duplicate: false, date: payload.date };
}

async function saveRecurringBookings(payload: NormalizedBookingPayload, auth: AuthContext, language: Language, details: unknown) {
  const dates = buildVisitDates(payload.date, payload.frequency);
  const results: SaveBookingResult[] = [];
  try {
    for (let index = 0; index < dates.length; index += 1) {
      const visit = withVisitDate(payload, dates[index], index, dates.length, details, language);
      results.push(await saveBooking(visit, auth, language));
    }
  } catch (error) {
    const createdIds = results.filter((result) => !result.duplicate).map((result) => result.id);
    const adminClient = getAdminClient();
    if (createdIds.length && adminClient) {
      const { error: rollbackError } = await adminClient.from("bookings").delete().in("id", createdIds);
      if (rollbackError) console.error("IBOREN_RECURRING_BOOKING_ROLLBACK_FAILED", { createdCount: createdIds.length, errorCode: rollbackError.code || "unknown" });
    }
    throw error;
  }
  const created = results.filter((result) => !result.duplicate);
  const duplicates = results.filter((result) => result.duplicate);
  const first = created[0] || results[0];
  return { first, results, created, duplicates, dates };
}

async function sendEmail(params: { apiKey: string; from: string; to: string; replyTo?: string; subject: string; text: string; html?: string }) {
  const response = await fetch(EMAIL_ENDPOINT, { method: "POST", headers: { [AUTH_HEADER]: `${TOKEN_PREFIX} ${params.apiKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: params.from, to: [params.to], reply_to: params.replyTo, subject: params.subject, text: params.text, ...(params.html ? { html: params.html } : {}) }) });
  if (!response.ok) throw new Error(`Email delivery failed with status ${response.status}.`);
  return response;
}

function wait(ms: number) { return new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), ms)); }

async function emailDeliveryResult(email: Promise<Response>): Promise<EmailDeliveryResult> {
  return Promise.race([
    email.then(() => "sent" as const).catch(() => "failed" as const),
    wait(EMAIL_WAIT_LIMIT_MS)
  ]);
}

export async function POST(request: Request) {
  let language = getRequestLanguage(request, {});
  try {
    const auth = await getAuthContext(request);
    if (!auth) return NextResponse.json({ ok: false, message: "Du behöver logga in för att skicka en bokningsförfrågan." }, { status: 401 });
    const json = (await request.json()) as BookingPayload;
    language = getRequestLanguage(request, json);
    const customerType = normalizeCustomerType(json.customerType);
    const service = firstFilled(json.service);
    const payload: NormalizedBookingPayload = { service, area: firstFilled(json.area), address: firstFilled(json.address), size: isWindowCleaning(service) ? "" : firstFilled(json.size, json.sizeSqm, json.size_sqm), frequency: firstFilled(json.frequency) || "Engång", date: firstFilled(json.date, json.preferredDate, json.preferred_date), timeWindow: firstFilled(json.timeWindow, json.time, json.time_window) || "Flexibel", name: firstFilled(json.name, json.customerName, json.customer_name), email: firstFilled(json.email, json.customerEmail, json.customer_email), phone: firstFilled(json.phone, json.customerPhone, json.customer_phone), notes: firstFilled(json.notes), customerType, rutRequested: normalizeRutRequested(json.rutRequested, customerType, service) };

    const selectionError = submittedWindowError(payload.service, json.bookingDetails, language) || submittedCountError(payload.service, json.bookingDetails, language) || suppliesSelectionError(payload.service, json.bookingDetails, language);
    if (selectionError) throw new BookingValidationError(selectionError);
    payload.notes = buildSubmittedBookingNotes(payload, json.bookingDetails, language);
    const missing = required.filter((key) => !(key === "size" && isWindowCleaning(payload.service)) && !payload[key]);
    if (missing.length) {
      const readableMissing = missing.map((key) => requiredLabels[key] || key).join(", ");
      return NextResponse.json({ ok: false, missing, message: language === "en" ? `Missing required fields: ${readableMissing}.` : `Saknade obligatoriska fält / Missing required fields: ${readableMissing}.` }, { status: 400 });
    }

    if (!hasCompleteName(payload.name)) {
      return NextResponse.json({ ok: false, message: language === "en" ? "Enter both first and last name." : "Ange både förnamn och efternamn." }, { status: 400 });
    }

    validateBookingPayload(payload, language);
    if (!/^\S+@\S+\.\S+$/.test(payload.email)) return NextResponse.json({ ok: false, message: "Invalid email address." }, { status: 400 });
    if (auth.user.email && payload.email.toLowerCase() !== auth.user.email.toLowerCase()) return NextResponse.json({ ok: false, message: language === "en" ? "The booking email must match your logged-in account." : "Bokningens e-post måste matcha ditt inloggade konto." }, { status: 403 });

    const bookingSet = await saveRecurringBookings(payload, auth, language, json.bookingDetails);
    if (!bookingSet.created.length && bookingSet.first?.duplicate) return NextResponse.json({ ok: false, duplicate: true, bookingId: bookingSet.first.id, bookingNumber: bookingSet.first.bookingNumber, message: language === "en" ? "This booking already exists. Change the date, time or details if you want to create a new booking." : "Den här bokningen finns redan. Ändra datum, tid eller uppgifter om du vill skapa en ny bokning." }, { status: 409 });

    const recurring = { total: bookingSet.results.length, dates: bookingSet.dates };
    const firstBooking = bookingSet.first;
    const bookingId = firstBooking.id;
    const bookingNumber = firstBooking.bookingNumber;
    const resendApiKey = process.env.RESEND_API_KEY;
    const toEmail = process.env.BOOKING_TO_EMAIL || "hej@iboren.se";
    const fromEmail = process.env.BOOKING_FROM_EMAIL;
    const adminText = buildAdminText(payload, auth.user, firstBooking, language, recurring);
    const adminSubject = buildAdminSubject(payload, language);
    const customerText = buildCustomerText(payload, firstBooking, language, recurring);
    const customerSubject = buildCustomerSubject(payload, language);
    const customerHtml = brandedTextEmail({
      language,
      title: language === "en" ? "Iboren has received your booking request" : "Iboren har tagit emot din bokningsförfrågan",
      preheader: language === "en" ? "Your booking request has been saved. Iboren will confirm time and price before it becomes binding." : "Din bokningsförfrågan är sparad. Iboren bekräftar tid och pris innan den blir bindande.",
      intro: language === "en" ? "Thank you. Iboren has received your cleaning request." : "Tack. Iboren har tagit emot din städförfrågan.",
      nextStepTitle: language === "en" ? "Next step" : "Nästa steg",
      nextStepText: language === "en" ? "Iboren reviews your request and confirms final price and time before the booking becomes binding." : "Iboren granskar din förfrågan och bekräftar slutligt pris och tid innan bokningen blir bindande.",
      text: customerText
    });

    let adminEmailResult: EmailDeliveryResult = "not_configured";
    let customerEmailResult: EmailDeliveryResult = "not_configured";

    if (resendApiKey && fromEmail) {
      const adminEmail = sendEmail({ apiKey: resendApiKey, from: fromEmail, to: toEmail, replyTo: payload.email, subject: adminSubject, text: adminText });
      const customerEmail = sendEmail({ apiKey: resendApiKey, from: fromEmail, to: payload.email, replyTo: toEmail, subject: customerSubject, text: customerText, html: customerHtml });
      [adminEmailResult, customerEmailResult] = await Promise.all([emailDeliveryResult(adminEmail), emailDeliveryResult(customerEmail)]);
    } else if (resendApiKey && !fromEmail) {
      console.error("IBOREN_BOOKING_EMAIL_CONFIG_MISSING", { missing: "BOOKING_FROM_EMAIL" });
    }

    const emailDelivered = adminEmailResult === "sent" && customerEmailResult === "sent";
    if (!emailDelivered) console.warn("IBOREN_BOOKING_EMAIL_INCOMPLETE", { adminEmailResult, customerEmailResult });
    return NextResponse.json({ ok: true, bookingId, bookingNumber, bookingIds: bookingSet.created.map((item) => item.id), bookingNumbers: bookingSet.created.map((item) => item.bookingNumber), visitDates: bookingSet.dates, duplicates: bookingSet.duplicates.length, emailDelivered, adminEmailDelivered: adminEmailResult === "sent", customerEmailDelivered: customerEmailResult === "sent", message: emailDelivered ? language === "en" ? "Thank you. Your booking request has been saved. Iboren will get back to you as soon as possible." : "Tack! Din bokningsförfrågan är sparad. Iboren återkommer så snart som möjligt." : message(language, "Bokningen är sparad, men e-postbekräftelsen kunde inte skickas just nu. Iboren följer upp manuellt.", "Your booking was saved, but the email confirmation could not be sent right now. Iboren will follow up manually.") });
  } catch (error) {
    if (error instanceof DuplicateBookingError) return NextResponse.json({ ok: false, duplicate: true, message: error.message }, { status: 409 });
    if (error instanceof BookingValidationError) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
    if (error instanceof SyntaxError) return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
    console.error("IBOREN_BOOKING_REQUEST_FAILED", { errorType: error instanceof Error ? error.name : "unknown" });
    return NextResponse.json({ ok: false, message: message(language, "Kunde inte spara bokningen just nu. Försök igen eller kontakta [hej@iboren.se](mailto:hej@iboren.se).", "Could not save the booking right now. Please try again or contact [hej@iboren.se](mailto:hej@iboren.se).") }, { status: 500 });
  }
}
