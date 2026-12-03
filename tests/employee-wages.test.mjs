import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const hook = registerHooks({ resolve(specifier, context, next) {
  return next(specifier === "./bookingDate" ? "./bookingDate.ts" : specifier, context);
}});
const { proposedWages, approvedSettings, wageTierForDate } = await import("../app/lib/wageTerms.ts");
const { bookingDateSurcharge } = await import("../app/lib/bookingDate.ts");
hook.deregister();

test("proposals need explicit approval, individual pay terms and a valid date", () => {
  const valid = { ...proposedWages, effective_from: "2026-12-01", pay_frequency: "weekly", pay_terms: "Each Friday", approved: true };
  for (const change of [{approved:false},{effective_from:"2026-02-31"},{weekday:0},{weekend_holiday:0},{major_holiday:undefined},{holiday_percent:10},{pay_terms:""},{pay_frequency:""},{pay_frequency:["weekly"]}]) {
    assert.equal(approvedSettings({...valid,...change}), null);
  }
  assert.equal(approvedSettings({...valid, weekend_holiday:230}).weekend_holiday,230);
  assert.equal(approvedSettings(valid).holiday_percent,12);
});

test("the Swedish wage calendar prioritizes major holidays without changing customer surcharges", () => {
  const rates = {
    "2026-12-04": 170, // Friday
    "2026-12-05": 225, // Saturday
    "2026-12-06": 225, // Sunday
    "2027-01-06": 225, // Epiphany
    "2027-05-01": 225, // May Day on a Saturday
    "2027-05-06": 225, // Ascension Day
    "2026-12-24": 285, // Christmas Eve
    "2026-12-25": 285, // Christmas Day
    "2026-12-26": 285, // Boxing Day on a Saturday
    "2026-12-27": 225, // Sunday after the Christmas period
    "2026-12-31": 285, // New Year's Eve
    "2027-01-01": 285, // New Year's Day
    "2027-03-25": 170, // Thursday before the calendar-date Easter period
    "2027-03-26": 285, // Good Friday
    "2027-03-27": 285, // Easter Saturday
    "2027-03-28": 285, // Easter Sunday
    "2027-03-29": 285, // Easter Monday
    "2027-06-25": 285, // Midsummer Eve
    "2027-06-26": 285, // Midsummer Day
  };
  for (const [date, rate] of Object.entries(rates)) {
    assert.equal(proposedWages[wageTierForDate(date)], rate, date);
  }
  assert.equal(wageTierForDate("2026-02-31"), null);
  assert.equal(bookingDateSurcharge("2026-12-24"), 0);
  assert.equal(bookingDateSurcharge("2026-12-26"), 50);
});

test("acceptance locks the reviewed wage and work date and keeps its history", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table employees(id uuid primary key); create table bookings(id uuid primary key, preferred_date date, status text);
      create table booking_assignments(id uuid primary key, booking_id uuid, employee_id uuid, status text, updated_at timestamptz, note text);
      grant select,update on bookings,booking_assignments to service_role;`);
    await db.exec(await readFile(new URL("../supabase/migrations/20261202221000_employee_wage_offers.sql", import.meta.url),"utf8"));
    const employee=crypto.randomUUID(), booking=crypto.randomUUID(), assignment=crypto.randomUUID(), version=crypto.randomUUID();
    await db.query("insert into employees values ($1)",[employee]);
    await db.query("insert into bookings values ($1,'2026-12-26','confirmed')",[booking]);
    await db.query("insert into booking_assignments values ($1,$2,$3,'assigned','2026-12-02',null)",[assignment,booking,employee]);
    const accept = (date="2026-12-26", person=employee, v=version, jobId=assignment) =>
      db.query("select * from accept_waged_offer($1,$2,'2026-12-02',$3,$4,$5,null)",[jobId,person,v,date,wageTierForDate(date)]);
    await db.exec("set role service_role");
    await assert.rejects(accept(),/Wage terms changed/);
    const approve = (id,rate,percent=12) => db.query(`insert into employee_wage_versions
      (id,employee_id,effective_from,weekday,weekend_holiday,major_holiday,holiday_percent,pay_frequency,pay_terms,approved_by)
      values ($1,$2,'2026-12-01',170,225,$3,$4,'weekly','Each Friday',$2)`,[id,employee,rate,percent]);
    await approve(version,285);
    await assert.rejects(accept("2026-12-25"),/Booking changed/);
    await assert.rejects(accept("2026-12-26",crypto.randomUUID()),/Offer changed/);
    await assert.rejects(accept("2026-12-26",employee,crypto.randomUUID()),/Wage terms changed/);
    await accept();
    await assert.rejects(accept(),/Offer changed/);
    await db.exec("reset role");
    for (const date of ["2026-12-04", "2026-12-05", "2027-01-06"]) {
      const bookingId = crypto.randomUUID();
      const jobId = crypto.randomUUID();
      await db.query("insert into bookings values ($1,$2,'confirmed')",[bookingId,date]);
      await db.query("insert into booking_assignments values ($1,$2,$3,'assigned','2026-12-02',null)",[jobId,bookingId,employee]);
      await db.exec("set role service_role");
      await accept(date,employee,version,jobId);
      await db.exec("reset role");
    }
    await db.exec("set role service_role");
    await approve(crypto.randomUUID(),300,13);
    const {rows}=await db.query(`select a.work_date::text as date,a.tier,hourly::int,holiday_percent::int,pay_frequency
      from assignment_wage_acceptances a join employee_wage_versions v on v.id=a.wage_id order by a.work_date`);
    assert.deepEqual(rows,[
      {date:"2026-12-04",tier:"weekday",hourly:170,holiday_percent:12,pay_frequency:"weekly"},
      {date:"2026-12-05",tier:"weekend_holiday",hourly:225,holiday_percent:12,pay_frequency:"weekly"},
      {date:"2026-12-26",tier:"major_holiday",hourly:285,holiday_percent:12,pay_frequency:"weekly"},
      {date:"2027-01-06",tier:"weekend_holiday",hourly:225,holiday_percent:12,pay_frequency:"weekly"},
    ]);
    await db.exec("set role authenticated");
    await assert.rejects(db.exec("select * from assignment_wage_acceptances"),/permission denied/);
    await assert.rejects(accept(),/permission denied/);
  } finally { await db.close(); }
});
