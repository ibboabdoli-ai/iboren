import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { searchArguments, searchPage } from "../app/lib/adminSearchPage.ts";
import { fetchAdminRecords } from "../app/lib/fetchAdminRecords.ts";

const migration = new URL("../supabase/migrations/20261202181049_admin_global_search.sql", import.meta.url);

test("admin search reads every matching page and finds the short reference on old cards", async (t) => {
  const db = await PGlite.create();
  try {
    await db.exec("create role anon; create role authenticated; create role service_role;");
    const tables = ["bookings", "public_booking_requests"];
    for (const table of tables) {
      await db.exec(`create table ${table} (
        id uuid primary key, created_at timestamptz, booking_number text, service text, area text,
        address text, customer_name text, customer_email text, customer_phone text, preferred_date date,
        frequency text, time_window text, notes text, admin_notes text, status text,
        external_id text, converted_booking_id uuid
      );
      insert into ${table} (id, created_at, customer_name, service, status)
      select md5(i::text)::uuid, timestamptz '2030-01-01' + (i / 10) * interval '1 minute',
        'Kund ' || i, 'Hemstädning', 'completed' from generate_series(1,465) i;`);
    }
    // Older bookings may have no creation timestamp, even at a page boundary.
    await db.exec("update bookings set created_at = null where created_at < timestamptz '2030-01-01 00:12Z';");
    await db.exec(await readFile(migration, "utf8"));

    const pages = [];
    t.mock.method(globalThis, "fetch", async (path, init) => {
      const table = path.endsWith("public-requests") ? "public_booking_requests" : "bookings";
      const args = await searchArguments(new Request("http://test" + path, init));
      assert.ok(args);
      const result = await db.query(
        `select id, customer_name, to_char(created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as created_at
         from admin_search_${table}($1,$2,$3) order by created_at desc nulls last, id desc`,
        [args.term, args.before_time, args.before_id]
      );
      const { page, nextCursor } = searchPage(result.rows);
      pages.push(page.length);
      const key = table === "bookings" ? table : "requests";
      return Response.json({ ok: true, [key]: page, nextCursor });
    });
    const load = (list, term) => fetchAdminRecords(list, "test", term, new AbortController().signal);
    for (const [index, list] of ["bookings", "requests"].entries()) {
      pages.length = 0;
      const all = await load(list, "hEmStÄdNiNg");
      assert.deepEqual(pages, [200, 200, 65]);
      assert.equal(new Set(all.records.map(row => row.id)).size, 465);
      const oldest = all.records[464];
      assert.equal(oldest.created_at === null, list === "bookings");
      const short = oldest.id.slice(0, 8).toUpperCase();
      assert.deepEqual((await load(list, short)).records, [oldest]);
      assert.deepEqual((await load(list, "does-not-exist")).records, []);
      assert.deepEqual((await load(list, "%")).records, []);
      for (const role of ["anon", "authenticated"]) {
        const grant = await db.query("select has_function_privilege($1,$2,'execute') as allowed",
          [role, "admin_search_" + tables[index] + "(text,timestamptz,uuid)"]);
        assert.equal(grant.rows[0].allowed, false);
      }
    }
  } finally { await db.close(); }
});
