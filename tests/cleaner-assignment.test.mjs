import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Match Next's resolution of extensionless imports for these route handlers.
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.startsWith(new URL("../app/", import.meta.url).href)) {
      if (specifier === "next/server") return nextResolve("next/server.js", context);
      if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) {
        return nextResolve(`${specifier}.ts`, context);
      }
    }
    return nextResolve(specifier, context);
  }
});
const admin = await import("../app/api/admin/bookings/[id]/offers/route.ts");
const cleaner = await import("../app/api/cleaner/jobs/[assignmentId]/status/route.ts");
hook.deregister();

const updatedAt = "2026-12-01T10:00:00+00:00";
const bookingId = "test-booking";
const assignmentId = "test-assignment";
const replacementId = "replacement-assignment";

function fixture(t) {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: "https://supabase.example.test",
    SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
    RESEND_API_KEY: "test-email-key",
    BOOKING_FROM_EMAIL: "Iboren <sender@example.test>",
    BOOKING_TO_EMAIL: "admin@example.test"
  };
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
  }
  const assignment = { id: assignmentId, booking_id: bookingId, employee_id: "cleaner-one", status: "confirmed", updated_at: updatedAt };
  const replacement = { ...assignment, id: replacementId, employee_id: "cleaner-two", status: "not_selected" };
  const booking = { id: bookingId, service: "Home cleaning", preferred_date: "2026-12-13", status: "confirmed", customer_email: "customer@example.test" };
  const tables = {
    user_roles: [{ user_id: "admin", role: "admin", active: true }, { user_id: "cleaner", role: "cleaner", active: true }],
    employees: [
      { id: "cleaner-one", user_id: "cleaner", email: "cleaner@example.test", name: "Cleaner One", active: true, role: "cleaner" },
      { id: "cleaner-two", email: "replacement@example.test", name: "Cleaner Two", active: true, role: "cleaner" }
    ],
    bookings: [booking],
    booking_assignments: [assignment, replacement]
  };
  const emails = [];
  const writes = [];
  const acceptances = [];
  let beforeWrite;

  t.mock.method(globalThis, "fetch", async (input, init = {}) => {
    const url = new URL(input);
    const method = init.method || "GET";
    if (url.hostname === "api.resend.com") {
      emails.push(JSON.parse(init.body));
      return Response.json({ id: "test-email" });
    }
    assert.equal(url.hostname, "supabase.example.test");
    const headers = new Headers(init.headers);
    if (url.pathname === "/auth/v1/user") {
      const id = headers.get("authorization")?.replace(/^Bearer /i, "");
      return Response.json({ id, email: `${id}@example.test` });
    }
    if (url.pathname === "/rest/v1/rpc/accept_waged_offer") {
      const args = JSON.parse(init.body);
      acceptances.push(args);
      assignment.status = "accepted";
      return Response.json([assignment]);
    }
    const table = url.pathname.split("/").at(-1);
    assert.ok(tables[table], `Unexpected table ${table}`);
    if (method === "PATCH" && beforeWrite) {
      beforeWrite();
      beforeWrite = undefined;
    }
    const rows = tables[table].filter((row) => [...url.searchParams].every(([key, filter]) => {
      if (filter.startsWith("eq.")) return String(row[key]) === filter.slice(3);
      if (filter.startsWith("in.(")) return filter.slice(4, -1).split(",").includes(String(row[key]));
      return true;
    }));
    if (method === "PATCH") {
      writes.push(table);
      for (const row of rows) Object.assign(row, JSON.parse(init.body));
    } else assert.equal(method, "GET");
    if (headers.get("accept") === "application/vnd.pgrst.object+json") {
      return rows.length === 1 ? Response.json(rows[0]) : Response.json({ code: "PGRST116", details: "The result contains 0 rows" }, { status: 406 });
    }
    return Response.json(rows);
  });
  return { assignment, replacement, booking, emails, writes, acceptances, onNextWrite: (callback) => { beforeWrite = callback; } };
}

function request(method, body, account = "admin") {
  const headers = { "Content-Type": "application/json" };
  if (account) headers.Authorization = `Bearer ${account}`;
  return new Request("https://iboren.example.test", { method, headers, body: JSON.stringify(body) });
}

const cancellation = { assignment_id: assignmentId, status: "cancelled", expected_updated_at: updatedAt };
const booking = { params: Promise.resolve({ id: bookingId }) };
const job = { params: Promise.resolve({ assignmentId }) };

test("cancel only the chosen cleaner, then offer and confirm a replacement", async (t) => {
  const state = fixture(t);
  const response = await admin.PATCH(request("PATCH", cancellation), booking);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).cleanerEmail.sent, true);
  assert.equal(state.assignment.status, "cancelled");
  assert.equal(state.replacement.status, "not_selected");
  assert.equal(state.booking.status, "confirmed");
  assert.deepEqual(state.writes, ["booking_assignments"]);
  assert.deepEqual(state.emails.map((email) => email.to), [["cleaner@example.test"]]);

  assert.equal((await admin.POST(request("POST", { employee_id: "cleaner-two" }), booking)).status, 200);
  assert.equal(state.replacement.status, "assigned");
  state.replacement.status = "accepted";
  assert.equal((await admin.PATCH(request("PATCH", { assignment_id: replacementId, status: "confirmed" }), booking)).status, 200);
  assert.equal(state.replacement.status, "confirmed");
  assert.equal(state.assignment.status, "cancelled");
  assert.equal(state.booking.status, "confirmed");
  assert.ok(state.writes.every((table) => table === "booking_assignments"));
  assert.ok(state.emails.every((email) => !email.to.includes(state.booking.customer_email)));
});

test("cancellation is limited to admins and to the specified booking", async (t) => {
  const state = fixture(t);
  state.replacement.booking_id = "other-booking";
  state.replacement.status = "confirmed";
  assert.equal((await admin.PATCH(request("PATCH", cancellation, null), booking)).status, 401);
  assert.equal((await admin.PATCH(request("PATCH", cancellation, "cleaner"), booking)).status, 403);
  assert.equal((await admin.PATCH(request("PATCH", { ...cancellation, assignment_id: replacementId }), booking)).status, 404);
  assert.deepEqual(state.writes, []);
  assert.deepEqual(state.emails, []);
});

test("resending a declined offer reopens the same assignment and emails only that cleaner", async (t) => {
  const state = fixture(t);
  state.assignment.status = "accepted";
  state.replacement.status = "declined";
  const resend = { employee_id: "cleaner-two", expected_updated_at: updatedAt };

  const response = await admin.POST(request("POST", resend), booking);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.assignment.id, replacementId);
  assert.equal(result.assignment.status, "assigned");
  assert.equal(result.cleanerEmail.sent, true);
  assert.equal(state.replacement.status, "assigned");
  assert.equal(state.assignment.status, "accepted");
  assert.equal(state.booking.status, "confirmed");

  assert.equal((await admin.POST(request("POST", resend), booking)).status, 409);
  assert.deepEqual(state.writes, ["booking_assignments"]);
  assert.deepEqual(state.emails.map((email) => email.to), [["replacement@example.test"]]);
});

test("resending a declined offer cannot overwrite a concurrent change", async (t) => {
  const state = fixture(t);
  state.replacement.status = "declined";
  state.onNextWrite(() => {
    state.replacement.status = "confirmed";
  });

  const response = await admin.POST(request("POST", { employee_id: "cleaner-two", expected_updated_at: updatedAt }), booking);
  assert.equal(response.status, 409);
  assert.equal(state.replacement.status, "confirmed");
  assert.deepEqual(state.emails, []);
});

test("cancellation cannot overwrite a newer or completed assignment", async (t) => {
  const state = fixture(t);
  const stale = { ...cancellation, expected_updated_at: "2026-11-30T10:00:00+00:00" };
  assert.equal((await admin.PATCH(request("PATCH", stale), booking)).status, 409);
  state.onNextWrite(() => { state.assignment.status = "completed"; });
  assert.equal((await admin.PATCH(request("PATCH", cancellation), booking)).status, 409);
  assert.equal(state.assignment.status, "completed");
  assert.equal((await admin.PATCH(request("PATCH", cancellation), booking)).status, 409);
  assert.deepEqual(state.emails, []);
});

test("a cleaner's stale panel cannot reopen a cancelled assignment", async (t) => {
  const state = fixture(t);
  state.onNextWrite(() => { state.assignment.status = "cancelled"; });
  assert.equal((await cleaner.PATCH(request("PATCH", { status: "completed" }, "cleaner"), job)).status, 409);
  assert.equal((await cleaner.PATCH(request("PATCH", { status: "accepted" }, "cleaner"), job)).status, 409);
  assert.equal(state.assignment.status, "cancelled");
  assert.deepEqual(state.writes, ["booking_assignments"]);
  assert.deepEqual(state.emails, []);
});

test("cleaner acceptance submits the reviewed version and derives the holiday tier on the server", async t => {
  const state = fixture(t);
  state.assignment.status = "assigned";
  state.booking.preferred_date = "2026-12-26";
  const terms = { status: "accepted", wageVersion: crypto.randomUUID(), offerUpdatedAt: updatedAt, workDate: state.booking.preferred_date };
  for (const invalid of [{ wageVersion: "" }, { offerUpdatedAt: "stale" }, { workDate: "2026-02-31" }]) {
    const response = await cleaner.PATCH(request("PATCH", { ...terms, ...invalid }, "cleaner"), job);
    assert.equal(response.status, 409);
  }
  assert.deepEqual(state.acceptances, []);
  const accepted = await cleaner.PATCH(request("PATCH", { ...terms, tier: "weekday", hourly: 1 }, "cleaner"), job);
  assert.equal(accepted.status, 200);
  assert.deepEqual(state.acceptances, [{ p_assignment: assignmentId, p_employee: "cleaner-one", p_updated: updatedAt,
    p_version: terms.wageVersion, p_date: terms.workDate, p_tier: "major_holiday", p_note: null }]);
});
