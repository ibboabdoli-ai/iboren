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
const { getRecurringPlan } = await import("../app/lib/recurringPlan.ts");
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

test("single-visit quotes apply the percentage after selecting the regular labour price", () => {
  for (const service of ["Hemstädning", "Flyttstädning", "Storstädning", "Fönsterputs"]) {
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


test("hidden balcony glass cannot affect a quote or its server snapshot", () => {
  const draft = moveOut({ service: "Hemstädning", balconyGlass: "Stor" });
  const clean = buildBookingSummary({ ...draft, balconyGlass: "Nej" }, "sv");
  assert.equal(clean.estimate.afterRut, 840);
  assert.deepEqual(buildBookingSummary(draft, "sv").estimate, clean.estimate);
  assert.deepEqual(estimatePrice({ ...clean.pricingInput, balconyGlass: "Stor" }), clean.estimate);
  assert.equal(bookingDetailsForSubmission(draft).balconyGlass, "");
  const submitted = buildSubmittedBookingNotes(draft, { ...bookingDetailsForSubmission(draft), balconyGlass: "Stor" }, "sv");
  assert.equal(submitted, clean.text);
  for (const options of [{ service: "Fönsterputs" }, { extras: ["Balkong"] }, { extras: ["Fönsterputs"] }]) {
    const active = { ...draft, ...options };
    assert.match(buildBookingSummary(active, "sv").text, /Inglasad balkong: Stor/);
    assert.equal(bookingDetailsForSubmission(active).balconyGlass, "Stor");
  }
});

test("increasing move-out area never reduces the quote", () => {
  for (const options of [{}, { extras: ["Balkong"], furnished: "Möblerad", date: "2026-12-26" }]) {
    let previous = 0;
    for (let sqm = 10; sqm <= 500; sqm++) {
      const current = buildBookingSummary(moveOut({ ...options, size: String(sqm) }), "sv").estimate.beforeRut;
      assert.ok(current >= previous, String(sqm));
      previous = current;
    }
  }
  for (const [sqm, price] of [[65, 3120], [80, 3840], [81, 3840], [120, 5400], [121, 5400]]) {
    assert.equal(buildBookingSummary(moveOut({ size: String(sqm) }), "sv").estimate.beforeRut, price);
  }
});

test("four-week quotes keep their recurring rate and use a 28-day schedule in both languages", () => {
  for (const [language, frequency] of [["sv", "Var fjärde vecka"], ["en", "Every four weeks"]]) {
    const { estimate } = buildBookingSummary(moveOut({ service: "Hemstädning", frequency }), language);
    assert.equal(Math.round(estimate.afterRut), 638);
    assert.equal(getRecurringPlan(frequency).stepDays, 28);
  }
  assert.equal(getRecurringPlan("Varje månad").stepMonths, 1);
  assert.equal(getRecurringPlan("Every month").stepMonths, 1);
  assert.equal(getRecurringPlan("One-time"), null);
});

test("standalone window workload uses count, sides and balcony glass", () => {
  function windowEstimate(count, options = {}) {
    return buildBookingSummary(moveOut({ service: "Fönsterputs", windows: String(count), ...options }), "sv").estimate;
  }
  assert.equal(windowEstimate(8).hours, 2);
  assert.equal(windowEstimate(40).hours, 4);
  assert.equal(windowEstimate(80).hours, 8);
  assert.equal(windowEstimate(40, { windowSide: "Endast insida" }).hours, 2.5);
  assert.equal(windowEstimate(40, { balconyGlass: "Stor" }).hours, 5);
  assert.equal(windowEstimate(40).afterRut, 1700);
});

test("monthly office estimates apply the date premium to one visit only", () => {
  const draft = moveOut({ service: "Kontorsstädning", size: "60", officeVisits: "2", officeToilets: "0", kitchen: "Ja" });
  const { pricingInput } = buildBookingSummary(draft, "sv");
  for (const [date, percent] of [["2026-12-22", 0], ["2026-12-19", 20], ["2026-12-20", 30], ["2026-12-26", 50]]) {
    const price = estimatePrice({ ...pricingInput, date, nonRutAmount: 100, useRut: true });
    assert.ok(Math.abs(price.beforeRut - (6754.8 + 780 * percent / 100 + 100)) < 0.000001);
    assert.equal(price.rutDeduction, 0);
    assert.equal(price.hours, 1.5);
  }
  const holiday = buildBookingSummary({ ...draft, date: "2026-12-26" }, "sv");
  assert.equal(Math.round(holiday.estimate.beforeRut), 7145);
  assert.match(holiday.text, /Tillägg för ett besök på valt datum: \+50 %/);
  const evening = estimatePrice({ ...pricingInput, weekend: "Ja", date: "2026-12-26" });
  assert.ok(Math.abs(evening.beforeRut - (1.5 * 560 * (8.66 - 1) + 1.5 * 520 * 1.5)) < 0.000001);
});
