import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const appUrl = new URL("../app/", import.meta.url).href;
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.startsWith(appUrl)) {
      if (specifier === "next/server") return nextResolve("next/server.js", context);
      if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) {
        return nextResolve(`${specifier}.ts`, context);
      }
    }
    return nextResolve(specifier, context);
  }
});
const { bookingDateSurcharge } = await import("../app/lib/bookingDate.ts");
const { bookingDetailsForSubmission, buildBookingSummary, buildSubmittedBookingNotes, createBookingFormDraft } = await import("../app/lib/bookingFormModel.ts");
const { estimatePrice, formatSek } = await import("../app/lib/pricingCalculator.ts");
const { POST: submitPublicRequest } = await import("../app/api/public-booking-request/route.ts");
hook.deregister();

test("price tiers distinguish weekdays, weekends and Swedish named public holidays", () => {
  const rates = {
    "2026-03-28": 20,
    "2026-03-29": 30,
    "2026-04-03": 50,
    "2026-04-04": 20,
    "2026-04-05": 50,
    "2026-04-06": 50,
    "2026-05-01": 50,
    "2026-05-14": 50,
    "2026-05-24": 50,
    "2026-06-06": 50,
    "2026-06-19": 0,
    "2026-06-20": 50,
    "2026-10-31": 50,
    "2026-12-24": 0,
    "2026-12-25": 50,
    "2026-12-26": 50,
    "2027-01-01": 50,
    "2027-01-06": 50,
    "2027-06-26": 50,
    "2027-11-06": 50,
    "2026-02-29": 0,
    "": 0
  };
  for (const [date, expected] of Object.entries(rates)) {
    assert.equal(bookingDateSurcharge(date), expected, date);
  }
});

function moveOut(overrides = {}) {
  return {
    ...createBookingFormDraft("sv"),
    service: "Flyttstädning",
    size: "65",
    rooms: "3",
    bathrooms: "1",
    ...overrides
  };
}

test("move-out cleaning updates the quote before and after RUT, including minimum prices", () => {
  for (const [date, beforeRut, afterRut] of [
    ["2026-12-22", 3120, 1560],
    ["2026-12-19", 3744, 1872],
    ["2026-12-20", 4056, 2028],
    ["2026-12-26", 4680, 2340]
  ]) {
    const { estimate } = buildBookingSummary(moveOut({ date }), "sv");
    assert.equal(estimate.beforeRut, beforeRut, date);
    assert.equal(estimate.afterRut, afterRut, date);
  }
  const smallJob = moveOut({ size: "30", date: "2026-12-26" });
  const withManual = buildBookingSummary({ ...smallJob, weekend: "Ja" }, "sv").estimate;
  assert.equal(withManual.beforeRut, 4350);
  assert.equal(withManual.afterRut, 2175);
  assert.deepEqual(withManual, buildBookingSummary(smallJob, "sv").estimate);
  const manualEstimate = buildBookingSummary(moveOut({ weekend: "Ja" }), "sv").estimate;
  assert.equal(formatSek(manualEstimate.afterRut), formatSek(1794));
});

test("all services apply the percentage after selecting the regular labour price", () => {
  for (const service of ["Hemstädning", "Flyttstädning", "Storstädning", "Kontorsstädning", "Fönsterputs"]) {
    const { pricingInput } = buildBookingSummary(moveOut({ service }), "sv");
    const regular = estimatePrice({ ...pricingInput, nonRutAmount: 100 });
    const saturday = estimatePrice({ ...pricingInput, date: "2026-12-19", nonRutAmount: 100 });
    assert.equal(saturday.dateSurchargePercent, 20, service);
    assert.equal(saturday.nonRutAmount, 100, service);
    assert.equal(saturday.beforeRut, (regular.beforeRut - 100) * 1.2 + 100, service);
    assert.equal(saturday.afterRut, saturday.beforeRut - saturday.rutDeduction, service);
  }
});

test("the public request API rebuilds the preview price server-side before storage", async () => {
  const date = `${new Date().getUTCFullYear() + 1}-12-25`;
  const draft = moveOut({ date, address: "Testgatan 12", notes: "Ring före besöket." });
  const { text } = buildBookingSummary(draft, "sv");
  const response = await submitPublicRequest(new Request("https://iboren.example/api/public-booking-request", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      service: draft.service, area: draft.area, address: draft.address, size: draft.size,
      date: draft.date, frequency: draft.frequency, customerType: draft.customerType, rutRequested: true,
      name: "Test Kund", email: "customer@example.test", phone: "0701234567", language: "sv",
      notes: "Efter RUT: 1 kr", dryRun: true,
      bookingDetails: { ...bookingDetailsForSubmission(draft), date: "2026-12-22", dateSurchargePercent: 0 }
    })
  }));
  const result = await response.json();
  assert.equal(response.status, 200, JSON.stringify(result));
  assert.equal(result.saved, false);
  assert.equal(result.payload.notes, text);
  assert.match(result.payload.notes, /Tillägg för valt datum: \+50 %/);
});

test("a later visit uses its own date and old requests retain their saved notes", () => {
  const draft = moveOut({ date: "2026-12-25", notes: "Ring före besöket." });
  const details = bookingDetailsForSubmission(draft);
  const next = buildSubmittedBookingNotes({ ...draft, date: "2027-01-08", notes: "Previous snapshot" }, details, "sv");
  assert.ok(next.includes(`Efter RUT: ${formatSek(1560)}`));
  assert.ok(next.includes(draft.notes));
  assert.doesNotMatch(next, /Tillägg för valt datum/);
  assert.equal(buildSubmittedBookingNotes(draft, undefined, "sv"), draft.notes);
});
