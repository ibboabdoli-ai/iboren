import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const appUrl = new URL("../app/", import.meta.url).href;
const hook = registerHooks({ resolve(specifier, context, next) {
  if (context.parentURL?.startsWith(appUrl)) {
    if (specifier === "next/server") return next("next/server.js", context);
    if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) return next(`${specifier}.ts`, context);
  }
  return next(specifier, context);
} });
const { POST } = await import("../app/api/analytics/route.ts");
hook.deregister();

function environment(t, value) {
  for (const [key, next] of Object.entries({ VERCEL_ENV: value, NEXT_PUBLIC_SUPABASE_URL: "https://analytics-fixture.example.invalid", SUPABASE_SERVICE_ROLE_KEY: "isolated-fixture" })) {
    const previous = process.env[key];
    process.env[key] = next;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
}
const request = body => new Request("https://iboren.example.invalid/api/analytics", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });

test("preview traffic never writes to the shared analytics database", async t => {
  environment(t, "preview");
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => { calls++; throw new Error("Unexpected preview database access"); });
  for (const event of ["page_view", "quote_cta_click", "booking_cta_click", "booking_form_started", "booking_request_submitted"]) {
    const response = await POST(request({ event, path: "/stadning-sodertalje" }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, ignored: true });
    assert.match(response.headers.get("cache-control"), /no-store/);
  }
  assert.equal(calls, 0);
});

test("production still records allowed events and rejects invalid paths without storing extra fields", async t => {
  environment(t, "production");
  const rows = [];
  t.mock.method(globalThis, "fetch", async (input, init = {}) => {
    const url = new URL(input);
    assert.equal(url.origin, "https://analytics-fixture.example.invalid");
    assert.equal(url.pathname, "/rest/v1/site_events");
    assert.equal(init.method, "POST");
    rows.push(JSON.parse(init.body));
    return new Response(null, { status: 201 });
  });
  const response = await POST(request({ event: "booking_cta_click", path: "/stadning-sodertalje", language: "en", ignoredField: "fixture" }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.deepEqual(rows, [{ event_name: "booking_cta_click", path: "/stadning-sodertalje", language: "sv" }]);
  for (const body of [{ event: "unknown", path: "/stadning-sodertalje" }, { event: "page_view", path: "/admin/growth" }, { event: "page_view", path: "/stadning-sodertalje?private=fixture" }]) {
    assert.equal((await POST(request(body))).status, 400);
  }
  assert.equal(rows.length, 1);
});
