import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const appUrl = new URL("../app/", import.meta.url).href;
const hook = registerHooks({ resolve(specifier, context, nextResolve) {
  if (context.parentURL?.startsWith(appUrl) && specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) {
    return nextResolve(specifier + ".ts", context);
  }
  return nextResolve(specifier, context);
} });
const { quotePriceHref, quoteRequestHref, readPricingContext, readQuoteContext } = await import("../app/lib/quoteRequest.ts");
const { homeCleaningExamples } = await import("../app/lib/homeCleaningExamples.ts");
const { windowCleaningExamples } = await import("../app/lib/windowCleaningExamples.ts");
const { moveOutExample } = await import("../app/lib/moveOutExample.ts");
const { estimatePrice } = await import("../app/lib/pricingCalculator.ts");
hook.deregister();

test("both local service menus keep service and city on direct and calculator paths", () => {
  for (const area of ["Södertälje", "Stockholm"]) {
    for (const service of ["Hemstädning", "Flyttstädning", "Storstädning", "Kontorsstädning", "Fönsterputs"]) {
      const context = { area, service };
      const quote = new URL(quoteRequestHref("sv", context), "https://iboren.se");
      const price = new URL(quotePriceHref("sv", context), "https://iboren.se");
      assert.equal(quote.pathname, "/boka-utan-konto");
      assert.equal(price.pathname + price.hash, "/priser#pris-kalkylator");
      assert.deepEqual(readQuoteContext(quote.searchParams, "sv"), context);
      assert.deepEqual(readPricingContext(Object.fromEntries(price.searchParams)), { area, initialService: service });
    }
  }
});

test("advertised cleaning examples match the stated inputs with no add-ons", () => {
  const base = {
    sqm: 65, rooms: 3, bathrooms: 1, condition: "Normal", furnished: "Möblerad",
    pets: "Nej", floor: 0, elevator: "Ja", parking: "Ja", access: "Normal",
    shortNotice: "Nej", weekend: "Nej", windows: 0, windowSide: "Båda sidor",
    balconyGlass: "Nej", officeVisits: 1, officeToilets: 1, kitchen: "Ja", selectedAddOns: [], useRut: true
  };
  const recurring = homeCleaningExamples[1];
  assert.deepEqual(homeCleaningExamples.map(x => x.labelEn), ["One visit", "Every other week"]);
  assert.deepEqual(homeCleaningExamples[0].estimate, estimatePrice({
    ...base, service: "Hemstädning", frequency: "Engång", supplies: "customer"
  }));
  assert.equal(recurring.label, "Varannan vecka");
  assert.deepEqual(recurring.estimate, estimatePrice({
    ...base, service: "Hemstädning", frequency: "Varannan vecka", supplies: "customer"
  }));
  assert.deepEqual(windowCleaningExamples.map(x => x.windows), [8, 20]);
  for (const { windows, estimate } of windowCleaningExamples) {
    const input = { ...base, service: "Fönsterputs", frequency: "Engång", sqm: 0, rooms: 0, bathrooms: 0, windows };
    assert.equal(estimate.afterRut, estimatePrice(input).afterRut);
    assert.equal(estimate.beforeRut, estimatePrice({ ...input, useRut: false }).afterRut);
  }
});

test("local English estimates and guest forms use the same service and city", () => {
  for (const area of ["Södertälje", "Stockholm"]) {
    for (const [service, canonical] of [
      ["Window cleaning", "Fönsterputs"], ["Office cleaning", "Kontorsstädning"],
      ["Move-out cleaning", "Flyttstädning"], ["Home cleaning", "Hemstädning"],
      ["Deep cleaning", "Storstädning"]
    ]) {
      const quote = new URL(quoteRequestHref("en", { area, service }), "https://iboren.se");
      const price = new URL(quotePriceHref("en", { area, service }), "https://iboren.se");
      assert.equal(quote.pathname, "/en/boka-utan-konto");
      assert.equal(price.pathname + price.hash, "/en/prices#price-calculator");
      assert.deepEqual(readQuoteContext(quote.searchParams, "en"), { area, service });
      assert.deepEqual(readPricingContext(Object.fromEntries(price.searchParams)), { area, initialService: canonical });
    }
  }
});

test("shared 65 m² handover example uses an empty home, no extras and one bathroom", () => {
  const expected = estimatePrice({
    service: "Flyttstädning", sqm: 65, rooms: 3, bathrooms: 1, frequency: "Engång",
    condition: "Normal", furnished: "Tom bostad", pets: "Nej", floor: 0, elevator: "Ja",
    parking: "Ja", access: "Normal", shortNotice: "Nej", weekend: "Nej", windows: 8,
    windowSide: "Båda sidor", balconyGlass: "Nej", officeVisits: 1, officeToilets: 1,
    kitchen: "Ja", selectedAddOns: [], useRut: true
  });
  assert.deepEqual(moveOutExample, expected);
});
