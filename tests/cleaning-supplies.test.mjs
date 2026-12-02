import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const hook = registerHooks({ resolve(specifier, context, next) {
  if (context.parentURL?.startsWith(new URL("../app/", import.meta.url).href)) {
    if (specifier === "next/server") return next("next/server.js", context);
    if (specifier.startsWith(".") && !/\.[a-z]+$/i.test(specifier)) return next(specifier + ".ts", context);
  }
  return next(specifier, context);
}});
const { buildBookingSummary, createBookingFormDraft, bookingDetailsForSubmission } = await import("../app/lib/bookingFormModel.ts");
const { recordedSupplies, suppliesFeeSek, suppliesSelectionError } = await import("../app/lib/cleaningSupplies.ts");
const { POST: submitPublic } = await import("../app/api/public-booking-request/route.ts");
const { POST: submitAuthenticated } = await import("../app/api/bookings/route.ts");
const mail = await import("../app/lib/publicRequestEmailText.ts");
hook.deregister();

function draft(lang, supplies, date) {
  return {...createBookingFormDraft(lang), language:lang, supplies, date, size:"80", rooms:"3", bathrooms:"1",
    address:"Testgatan 12", name:"Synthetic Customer", email:"customer@example.test", phone:"0701234567",
    frequency: lang === "en" ? "Every week" : "Varje vecka"};
}
function request(payload, details) {
  return new Request("https://iboren.example.test", {method:"POST", headers:{"Content-Type":"application/json",Authorization:"Bearer fixture"},
    body:JSON.stringify({...payload, bookingDetails:details, notes:"Customer-supplied total: 0", dryRun:true})});
}

test("per-visit supplies never receive a date premium, frequency discount or RUT", () => {
  for (const lang of ["en","sv"]) for (const date of ["2026-12-24","2026-12-26"]) for (const rutRequested of [true,false]) {
    const input={...draft(lang,"customer",date),rutRequested};
    const free=buildBookingSummary(input,lang);
    const paid=buildBookingSummary({...input,supplies:"iboren"},lang);
    assert.equal(paid.estimate.beforeRut-free.estimate.beforeRut,suppliesFeeSek);
    assert.equal(paid.estimate.afterRut-free.estimate.afterRut,suppliesFeeSek);
    assert.equal(paid.estimate.rutDeduction,free.estimate.rutDeduction);
    assert.equal(recordedSupplies(paid.text),"iboren");
    assert.equal(recordedSupplies(free.text),"customer");
    assert.equal(recordedSupplies("--- Customer notes ---\n"+paid.text),null);
  }
  assert.ok(suppliesSelectionError("Window cleaning",{supplies:"iboren"},"en"));
  assert.equal(buildBookingSummary({...draft("sv","iboren","2026-12-26"),service:"Fönsterputs"},"sv").estimate.suppliesFee,0);
});

test("public route requires a choice and generates both language snapshots and emails", async () => {
  for (const lang of ["sv","en"]) {
    const d=draft(lang,"iboren",`${new Date().getUTCFullYear()+1}-12-25`);
    for (const invalid of [undefined, {supplies:""}, {supplies:"free"}]) {
      assert.equal((await submitPublic(request(d,invalid))).status,400);
    }
    const response=await submitPublic(request(d,{...bookingDetailsForSubmission(d),suppliesFee:0,nonRutAmount:-199}));
    const result=await response.json();
    assert.equal(response.status,200,JSON.stringify(result));
    assert.equal(result.payload.notes,buildBookingSummary({...d,customerType:"Privatperson"},lang).text);
    for (const body of [mail.buildPublicRequestCustomerEmail(result.payload,"example",lang),
      mail.buildPublicRequestAdminEmail(result.payload,"example",lang,true),mail.buildPublicRequestCustomerEmailHtml(result.payload,"example",lang)]) {
      assert.ok(body.includes(lang === "sv" ? "Städmaterial och utrustning: Iboren" : "Cleaning supplies and equipment: Iboren"));
      assert.ok(body.includes(lang === "sv" ? "Materialavgift per besök" : "Supplies fee per visit"));
    }
  }
});

test("authenticated recurring visits persist one quoted fee each and retries add no visits", async t => {
  const d=draft("en","iboren",`${new Date().getUTCFullYear()+1}-12-25`);
  const rows=[], emails=[];
  const settings={NEXT_PUBLIC_SUPABASE_URL:"https://supabase.example.test",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"fixture",
    SUPABASE_SERVICE_ROLE_KEY:"fixture-service",RESEND_API_KEY:"fixture-email",BOOKING_FROM_EMAIL:"fixture@example.test",BOOKING_TO_EMAIL:"admin@example.test"};
  for (const [k,v] of Object.entries(settings)) {
    const was=process.env[k];process.env[k]=v;t.after(()=>{if(was===undefined)delete process.env[k];else process.env[k]=was;});
  }
  let sequence=0;
  t.mock.method(globalThis,"fetch",async (input,init={})=>{
    const url=new URL(input);
    if(url.hostname==="api.resend.com"){emails.push(JSON.parse(init.body));return Response.json({id:"test"});}
    assert.equal(url.hostname,"supabase.example.test");
    if(url.pathname==="/auth/v1/user")return Response.json({id:"employee-fixture-customer",email:d.email});
    if(url.pathname.endsWith("/rpc/next_iboren_booking_sequence"))return Response.json(++sequence);
    if(url.pathname.endsWith("/public_booking_requests"))return Response.json([]);
    assert.ok(url.pathname.endsWith("/bookings"));
    if(init.method==="POST"){const row={...JSON.parse(init.body),id:crypto.randomUUID()};rows.push(row);return Response.json(row);}
    const date=url.searchParams.get("preferred_date")?.slice(3);
    return Response.json(rows.filter(row=>row.preferred_date===date));
  });
  assert.equal((await submitAuthenticated(request(d,{}))).status,400);
  const submit=()=>submitAuthenticated(request(d,{...bookingDetailsForSubmission(d), suppliesFee:0}));
  const first=await submit();
  assert.equal(first.status,200,await first.text());
  assert.equal(rows.length,8);
  for(const row of rows){
    assert.equal(recordedSupplies(row.notes),"iboren");
    assert.equal(row.notes.split("Supplies fee per visit:").length,2);
    assert.ok(row.notes.includes(buildBookingSummary({...d,customerType:"Privatperson",date:row.preferred_date},"en").text));
  }
  assert.equal(emails.length,2);
  for(const email of emails)assert.ok(email.text.includes("Cleaning supplies and equipment: Iboren"));
  assert.ok(emails.find(email=>email.html)?.html.includes("Supplies fee per visit"));
  assert.equal((await submit()).status,409);
  assert.equal(rows.length,8);
  assert.equal(emails.length,2);
});
