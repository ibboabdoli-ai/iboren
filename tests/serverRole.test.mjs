import assert from "node:assert/strict";
import { test } from "node:test";
import { isActiveAdmin } from "../app/lib/serverRole.ts";

function clientWithRoles(rows, lookupError = null) {
  return {
    from(table) {
      assert.equal(table, "user_roles");
      const filters = {};
      const query = {
        select() { return query; },
        eq(column, value) { filters[column] = value; return query; },
        async maybeSingle() {
          return {
            data: rows.find((row) => Object.entries(filters).every(([key, value]) => row[key] === value)) || null,
            error: lookupError
          };
        }
      };
      return query;
    }
  };
}

test("admin access is tied to the verified user ID, not a reused email", async () => {
  const rows = [{ id: "role-1", user_id: "old-account", email: "admin@example.test", role: "admin", active: true }];
  assert.equal(await isActiveAdmin(clientWithRoles(rows), "old-account"), true);
  assert.equal(await isActiveAdmin(clientWithRoles(rows), "new-account"), false);
});

test("inactive role, missing ID and lookup failure deny access", async () => {
  const rows = [{ id: "role-1", user_id: "account", role: "admin", active: false }];
  assert.equal(await isActiveAdmin(clientWithRoles(rows), "account"), false);
  assert.equal(await isActiveAdmin(clientWithRoles(rows), ""), false);
  assert.equal(await isActiveAdmin(clientWithRoles(rows, new Error("database unavailable")), "account"), false);
});
