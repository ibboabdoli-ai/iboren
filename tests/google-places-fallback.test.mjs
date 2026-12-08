import { test } from "node:test";
import assert from "node:assert/strict";
import { loadGooglePlaces, hasGooglePlacesFailed, subscribeToGooglePlacesFailure } from "../app/lib/googlePlacesLoader.ts";

// Small browser boundary fixture: no network, API key, timers, or booking data.
function browser(t) {
  const scripts = [];
  const timeouts = new Map();
  const intervals = new Map();
  let nextId = 0;
  const win = Object.assign(new EventTarget(), {
    setTimeout: (callback) => { const id = ++nextId; timeouts.set(id, callback); return id; },
    clearTimeout: (id) => timeouts.delete(id),
    setInterval: (callback) => { const id = ++nextId; intervals.set(id, callback); return id; },
    clearInterval: (id) => intervals.delete(id)
  });
  const doc = {
    getElementById: (id) => scripts.find((script) => script.id === id),
    createElement: () => ({}),
    head: { appendChild: (script) => scripts.push(script) }
  };
  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  globalThis.window = win;
  globalThis.document = doc;
  t.after(() => {
    if (oldWindow === undefined) delete globalThis.window; else globalThis.window = oldWindow;
    if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument;
  });
  return { win, scripts, timeouts, intervals, ready() {
    win.google = { maps: { places: { Autocomplete: class {} } } };
    win.initIborenGooglePlaces();
  } };
}

test("successful loading is shared and does not request manual fallback", async (t) => {
  const fixture = browser(t);
  let notifications = 0;
  const unsubscribe = subscribeToGooglePlacesFailure(() => notifications++);
  const pending = loadGooglePlaces("test-only");
  assert.equal(loadGooglePlaces("test-only"), pending);
  assert.equal(fixture.scripts.length, 1);
  fixture.ready();
  await pending;
  assert.equal(hasGooglePlacesFailed(), false);
  assert.equal(notifications, 0);
  assert.equal(fixture.timeouts.size, 0);
  unsubscribe();
});

test("late authentication failure after script success requests fallback once and cannot reattach", async (t) => {
  const fixture = browser(t);
  let notifications = 0;
  let previousCallbackCalls = 0;
  fixture.win.gm_authFailure = () => previousCallbackCalls++;
  const unsubscribe = subscribeToGooglePlacesFailure(() => notifications++);
  const pending = loadGooglePlaces("test-only");
  fixture.ready();
  await pending;
  fixture.win.gm_authFailure();
  fixture.win.gm_authFailure();
  assert.equal(hasGooglePlacesFailed(), true);
  assert.equal(notifications, 1);
  assert.equal(previousCallbackCalls, 2);
  await assert.rejects(loadGooglePlaces("test-only"), /unavailable/);
  fixture.win.initIborenGooglePlaces();
  assert.equal(hasGooglePlacesFailed(), true);
  assert.equal(fixture.scripts.length, 1);
  unsubscribe();
});

test("authentication failure before readiness rejects promptly and cleans up timers", async (t) => {
  const fixture = browser(t);
  const rejected = assert.rejects(loadGooglePlaces("test-only"), /authentication failed/);
  fixture.win.gm_authFailure();
  await rejected;
  assert.equal(hasGooglePlacesFailed(), true);
  assert.equal(fixture.timeouts.size, 0);
  fixture.ready();
  assert.equal(hasGooglePlacesFailed(), true);
});

test("blocked script or missing Places library keeps manual entry for the rest of the document", async (t) => {
  for (const failure of ["network", "missing-library"]) {
    await t.test(failure, async (t) => {
      const fixture = browser(t);
      const rejected = assert.rejects(loadGooglePlaces("test-only"));
      if (failure === "network") fixture.scripts[0].onerror();
      else fixture.win.initIborenGooglePlaces();
      await rejected;
      assert.equal(hasGooglePlacesFailed(), true);
      assert.equal(fixture.timeouts.size, 0);
      await assert.rejects(loadGooglePlaces("test-only"));
      assert.equal(fixture.scripts.length, 1);
    });
  }
});

test("slow new and existing scripts time out with bounded polling; late success cannot restart them", async (t) => {
  for (const existing of [false, true]) {
    await t.test(existing ? "existing-script" : "new-script", async (t) => {
      const fixture = browser(t);
      if (existing) fixture.scripts.push({ id: "iboren-google-maps-places" });
      const rejected = assert.rejects(loadGooglePlaces("test-only"), /timed out/);
      assert.equal(fixture.timeouts.size, 1);
      for (const callback of fixture.timeouts.values()) callback();
      await rejected;
      assert.equal(fixture.intervals.size, 0);
      assert.equal(fixture.timeouts.size, 0);
      fixture.ready();
      assert.equal(hasGooglePlacesFailed(), true);
      await assert.rejects(loadGooglePlaces("test-only"));
      assert.equal(fixture.scripts.length, 1);
    });
  }
});
