import { test } from "node:test";
import assert from "node:assert/strict";
import { bookingCountError, submittedCountError } from "../app/lib/bookingCounts.ts";

test("room and bathroom estimates require a whole count within the field's own limits", () => {
  for (const [field, max] of [["rooms", 20], ["bathrooms", 10]]) {
    for (const language of ["sv", "en"]) {
      for (const value of ["", "0", "-1", "1.5", "1,5", "1e1", "abc", String(max + 1)]) {
        assert.match(bookingCountError(field, value, language), new RegExp(String(max)), field + " " + value);
      }
      for (const value of ["1", "02", String(max)]) assert.equal(bookingCountError(field, value, language), "");
    }
  }
});

test("submission validates supplied residential details in both languages and ignores hidden office fields", () => {
  const draft = { rooms: "3.5", bathrooms: "1" };
  assert.match(submittedCountError("Home cleaning", draft, "en"), /rooms/);
  assert.match(submittedCountError("Hemstädning", { rooms: "3", bathrooms: "11" }, "sv"), /badrum/);
  assert.equal(submittedCountError("Office cleaning", draft, "en"), "");
  assert.equal(submittedCountError("Hemstädning", undefined, "sv"), "");
});
