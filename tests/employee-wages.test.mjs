import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const hook = registerHooks({ resolve(specifier, context, next) {
  return next(specifier === "./bookingDate" ? "./bookingDate.ts" : specifier, context);
}});
const { proposedWages, approvedSettings } = await import("../app/lib/wageTerms.ts");
const { swedishDayType } = await import("../app/lib/bookingDate.ts");
hook.deregister();

test("proposals need explicit approval, individual pay terms and a valid date", () => {
  const valid = { ...proposedWages, effective_from: "2026-12-01", pay_frequency: "weekly", pay_terms: "Each Friday", approved: true };
  for (const change of [{approved:false},{effective_from:"2026-02-31"},{weekday:0},{holiday_percent:10},{pay_terms:""},{pay_frequency:""},{pay_frequency:["weekly"]}]) {
    assert.equal(approvedSettings({...valid,...change}), null);
  }
  assert.equal(approvedSettings({...valid, sunday:198}).sunday,198);
  for (const [date,rate] of Object.entries({"2026-12-04":170,"2026-12-05":185,"2026-12-06":195,"2026-12-26":220})) {
    assert.equal(valid[swedishDayType(date)], rate);
  }
});

test("acceptance locks the reviewed wage and work date and keeps its history", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create table employees(id uuid primary key); create table bookings(id uuid primary key, preferred_date date, status text);
      create table booking_assignments(id uuid primary key, booking_id uuid, employee_id uuid, status text, updated_at timestamptz, note text);`);
    await db.exec(await readFile(new URL("../supabase/migrations/20261202221000_employee_wage_offers.sql", import.meta.url),"utf8"));
    const employee=crypto.randomUUID(), booking=crypto.randomUUID(), assignment=crypto.randomUUID(), version=crypto.randomUUID();
    await db.query("insert into employees values ($1)",[employee]);
    await db.query("insert into bookings values ($1,'2026-12-26','confirmed')",[booking]);
    await db.query("insert into booking_assignments values ($1,$2,$3,'assigned','2026-12-02',null)",[assignment,booking,employee]);
    const accept = (date="2026-12-26", person=employee, v=version) => db.query("select * from accept_waged_offer($1,$2,'2026-12-02',$3,$4,'holiday',null)",[assignment,person,v,date]);
    await assert.rejects(accept(),/Wage terms changed/);
    const approve = (id,rate) => db.query("insert into employee_wage_versions(id,employee_id,effective_from,weekday,saturday,sunday,holiday,holiday_percent,pay_frequency,pay_terms,approved_by) values ($1,$2,'2026-12-01',170,185,195,$3,12,'weekly','Each Friday',$2)",[id,employee,rate]);
    await approve(version,220);
    await assert.rejects(accept("2026-12-25"),/Booking changed/);
    await assert.rejects(accept("2026-12-26",crypto.randomUUID()),/Offer changed/);
    await assert.rejects(accept("2026-12-26",employee,crypto.randomUUID()),/Wage terms changed/);
    await accept();
    await assert.rejects(accept(),/Offer changed/);
    await approve(crypto.randomUUID(),240);
    const {rows}=await db.query("select hourly::int, holiday_percent::int, pay_frequency from assignment_wage_acceptances a join employee_wage_versions v on v.id=a.wage_id");
    assert.deepEqual(rows,[{hourly:220,holiday_percent:12,pay_frequency:"weekly"}]);
    await db.exec("set role authenticated");
    await assert.rejects(db.exec("select * from assignment_wage_acceptances"),/permission denied/);
    await assert.rejects(accept(),/permission denied/);
  } finally { await db.close(); }
});
