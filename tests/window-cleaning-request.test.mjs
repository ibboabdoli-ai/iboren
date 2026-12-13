import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const appUrl = new URL("../app/", import.meta.url).href;
const hook = registerHooks({ resolve(specifier, context, nextResolve) {
  if (context.parentURL?.startsWith(appUrl)) {
    if (specifier === "next/server") return nextResolve("next/server.js", context);
    if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(`${specifier}.ts`, context);
  }
  return nextResolve(specifier, context);
} });
const { bookingFormVisibility, bookingDetailsForSubmission, buildBookingSummary, createBookingFormDraft } = await import("../app/lib/bookingFormModel.ts");
const { windowCountError, submittedWindowError } = await import("../app/lib/windowCleaningRequest.ts");
const { POST: guestPost } = await import("../app/api/public-booking-request/route.ts");
const { POST: memberPost } = await import("../app/api/bookings/route.ts");
hook.deregister();

function draft(language = "sv", overrides = {}) {
  return { ...createBookingFormDraft(language), service: language === "sv" ? "Fönsterputs" : "Window cleaning",
    size: "", rooms: "", bathrooms: "", windows: "20", name: "Window Fixture", email: "window@example.invalid",
    phone: "0700000000", address: "Testgatan 1", date: "2099-01-12", notes: "Spröjs och mellanglas: kontrollera åtkomst.", ...overrides };
}
function payload(language = "sv", overrides = {}) {
  const value = draft(language, overrides);
  return { ...value, language, bookingDetails: bookingDetailsForSubmission(value), notes: buildBookingSummary(value, language).text };
}
function request(body, authenticated = false) {
  return new Request("http://localhost/api/test", { method: "POST", headers: {
    "Content-Type": "application/json", ...(authenticated ? { Authorization: "Bearer isolated-test-user" } : {})
  }, body: JSON.stringify(body) });
}

test("window estimates and summaries do not depend on hidden residential fields", () => {
  for (const language of ["sv", "en"]) {
    const value = draft(language);
    const summary = buildBookingSummary(value, language);
    const stale = buildBookingSummary({ ...value, size: "500", rooms: "20", bathrooms: "10", pets: "Ja" }, language);
    assert.deepEqual(stale.estimate, summary.estimate);
    assert.doesNotMatch(summary.text, /Storlek|Size sqm|Antal rum|Rooms:|Antal badrum|Bathrooms:/);
    assert.match(summary.text, /(?:Antal fönster|Number of windows): 20/);
    assert.equal(bookingDetailsForSubmission(value).rooms, undefined);
    assert.equal(bookingFormVisibility(value).isWindow, true);
    assert.equal(summary.estimate.rutDeduction, summary.estimate.beforeRut / 2);
    assert.equal(buildBookingSummary({ ...value, customerType: "Company" }, language).estimate.rutDeduction, 0);
    assert.ok(buildBookingSummary({ ...value, windows: "40" }, language).estimate.beforeRut > summary.estimate.beforeRut);
    assert.ok(buildBookingSummary({ ...value, balconyGlass: "Stor" }, language).estimate.beforeRut > summary.estimate.beforeRut);
    assert.ok(buildBookingSummary({ ...value, windowSide: "Endast insida" }, language).estimate.beforeRut < summary.estimate.beforeRut);
  }
  const home = { ...draft(), service: "Hemstädning", supplies: "customer", size: "75", rooms: "3", bathrooms: "1", extras: ["Fönsterputs"] };
  assert.equal(bookingFormVisibility(home).isWindow, false);
  assert.equal(bookingFormVisibility(home).showWindowFields, true);
  assert.match(buildBookingSummary(home, "sv").text, /Storlek kvm: 75/);
});

test("window details reject missing, fractional, negative and excessive counts in both languages", () => {
  for (const language of ["sv", "en"]) {
    for (const windows of [undefined, "", "0", "-1", "1.5", "1,5", "1e1", "abc", "201"]) {
      assert.notEqual(windowCountError(windows, language), "");
      assert.notEqual(submittedWindowError("Fönsterputs", { ...bookingDetailsForSubmission(draft(language)), windows }, language), "");
    }
    for (const windows of ["1", "20", "200"]) assert.equal(windowCountError(windows, language), "");
    for (const field of ["windowSide", "balconyGlass"]) {
      assert.notEqual(submittedWindowError("Window cleaning", { ...bookingDetailsForSubmission(draft(language)), [field]: "invalid" }, language), "");
    }
  }
});

// Every outgoing request is intercepted here. Unexpected destinations fail the
// test; neither Supabase nor an email service is contacted, even with local envs.
async function fixture(run) {
  const keys = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "BOOKING_FROM_EMAIL", "BOOKING_TO_EMAIL"];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  Object.assign(process.env, { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54399", NEXT_PUBLIC_SUPABASE_ANON_KEY: "fixture-anon", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-public", SUPABASE_SERVICE_ROLE_KEY: "fixture-service", RESEND_API_KEY: "fixture-email", BOOKING_FROM_EMAIL: "fixture@example.invalid", BOOKING_TO_EMAIL: "owner@example.invalid" });
  const originalFetch = globalThis.fetch;
  const state = { rows: [], emails: [], lookups: [], sequence: 0, calls: 0 };
  globalThis.fetch = async (input, init = {}) => {
    state.calls++;
    const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
    const method = init.method || "GET";
    const data = init.body ? JSON.parse(init.body) : null;
    if (url.origin === "https://api.resend.com" && url.pathname === "/emails") {
      state.emails.push(data); return Response.json({ id: "fixture-email-id" });
    }
    assert.equal(url.origin, "http://127.0.0.1:54399", "Unexpected network destination");
    if (url.pathname === "/auth/v1/user") return Response.json({ id: "00000000-0000-4000-8000-000000000001", email: "window@example.invalid" });
    if (url.pathname === "/rest/v1/rpc/next_iboren_booking_sequence") return Response.json(++state.sequence);
    const table = url.pathname.split("/").at(-1);
    assert.ok(["bookings", "public_booking_requests", "rate_limits"].includes(table), url.pathname);
    if (method === "GET") {
      if (table === "rate_limits" || url.searchParams.has("booking_number")) return Response.json(null);
      state.lookups.push(url);
      const existing = state.rows.find(row => row.table === table && row.preferred_date === url.searchParams.get("preferred_date")?.slice(3));
      return Response.json(existing ? [existing] : []);
    }
    if (table === "rate_limits") return new Response(null, { status: 201 });
    assert.equal(method, "POST");
    const row = { ...data, id: `fixture-${state.rows.length + 1}`, table };
    state.rows.push(row);
    return Response.json(row, { status: 201 });
  };
  try { await run(state); }
  finally {
    globalThis.fetch = originalFetch;
    for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; }
  }
}

test("guest and authenticated routes save null size and window details, build emails and reject duplicates in isolation", async () => {
  for (const language of ["sv", "en"]) {
    for (const authenticated of [false, true]) await fixture(async state => {
      const post = authenticated ? memberPost : guestPost;
      const body = payload(language);
      const response = await post(request(body, authenticated));
      assert.equal(response.status, 200, JSON.stringify(await response.clone().json()));
      assert.equal((await response.json()).ok, true);
      assert.equal(state.rows.length, 1);
      assert.equal(state.rows[0].size_sqm, null);
      assert.match(state.rows[0].notes, /(?:Antal fönster|Number of windows): 20/);
      assert.match(state.rows[0].notes, /Spröjs och mellanglas/);
      assert.equal(state.emails.length, 2);
      for (const email of state.emails) {
        assert.doesNotMatch(email.text, /(?:Size|Storlek):|Size sqm|Storlek kvm|Antal rum|Rooms:|Antal badrum|Bathrooms:/);
        assert.match(email.text, /(?:Antal fönster|Number of windows): 20/);
      }
      if (authenticated) {
        assert.equal(state.lookups[0].searchParams.get("size_sqm"), "is.null");
        const duplicate = await post(request(body, true));
        assert.equal(duplicate.status, 409);
        assert.equal(state.rows.length, 1);
        assert.equal(state.emails.length, 2);
      }
    });
  }
});

test("both routes reject invalid window details before storage and preserve home/office size requirements", async () => {
  for (const authenticated of [false, true]) await fixture(async state => {
    const post = authenticated ? memberPost : guestPost;
    for (const windows of ["", "0", "-1", "1.5", "201"]) {
      const body = payload("sv"); body.bookingDetails.windows = windows;
      assert.equal((await post(request(body, authenticated))).status, 400);
    }
    const missing = payload("en"); delete missing.bookingDetails;
    assert.equal((await post(request(missing, authenticated))).status, 400);
    for (const service of ["Hemstädning", "Flyttstädning", "Storstädning", "Kontorsstädning"]) {
      const body = payload("sv", { service, rooms: "3", bathrooms: "1", supplies: service === "Hemstädning" ? "customer" : "" });
      const response = await post(request(body, authenticated));
      assert.equal(response.status, 400);
      assert.ok((await response.json()).missing.includes("size"));
    }
    assert.equal(state.rows.length, 0);
    assert.equal(state.emails.length, 0);
  });
});

test("guest dry run makes no storage/email calls and member auth remains required", async () => fixture(async state => {
  const response = await guestPost(request({ ...payload(), dryRun: true }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).saved, false);
  assert.equal((await memberPost(request(payload()))).status, 401);
  assert.equal(state.calls, 0);
}));
