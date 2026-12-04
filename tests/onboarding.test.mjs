import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import {
  buildContract, identifyDocument, maxIdentityBytes, normalizePersonalNumber, parseDocumentUpload, readEmployerDefaults, validateEmployeeProfile,
} from "../app/lib/onboarding/model.ts";
import { contractDigest, identityKey, onboardingKey, seal, unseal } from "../app/lib/onboarding/crypto.ts";
import { maxSignaturePoints, parseSignatureDrawing } from "../app/lib/onboarding/signatureDrawing.ts";

const syntheticNumber = "190402291231";
const details = {
  legalName: "Testperson Exempel", personalNumber: syntheticNumber,
  address: "Exempelgatan 1", postalCode: "12345", city: "Exempelstad", phone: "+46 700 000 000",
  email: "worker@example.invalid", clearingNumber: "1234", accountNumber: "00123456789",
};
const terms = {
  employerName: "Testföretaget", employerNumber: "555555-5555", employerAddress: "Testvägen 2",
  startDate: "2099-01-01", endDate: "2099-03-01", workplaces: "Hos avtalade kunder",
  hourlyGross: "180,25", holidayPercent: "12", paySchedule: "Efterföljande månad den 25:e",
  workingTime: "Arbetstiden framgår av överenskommet uppdrag.", employmentConditions: "Villkor enligt överenskommelse och gällande lag.",
};
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVQImWNgAAIAAAUAAarVyFEAAAAASUVORK5CYII=", "base64");

test("Swedish profile validates and preserves meaningful leading zeroes", () => {
  assert.equal(normalizePersonalNumber(syntheticNumber), syntheticNumber);
  assert.equal(normalizePersonalNumber("040229+1231", "2026-12-01"), syntheticNumber);
  assert.equal(normalizePersonalNumber("190402301233"), null);
  assert.equal(normalizePersonalNumber("190402291234"), null);
  const { profile } = validateEmployeeProfile(details);
  assert.equal(profile.postalCode, "123 45");
  assert.equal(profile.accountNumber, details.accountNumber);
  assert.ok(validateEmployeeProfile({ ...details, clearingNumber: "no digits" }).error);
  assert.ok(validateEmployeeProfile({ ...details, phone: "ABC1234567" }).error);
});

test("upload validation checks byte limits and detects falsely labelled files", () => {
  assert.equal(parseDocumentUpload({ side: "front", mimeType: "image/png", sizeBytes: maxIdentityBytes }).sizeBytes, maxIdentityBytes);
  assert.equal(parseDocumentUpload({ side: "front", mimeType: "image/png", sizeBytes: maxIdentityBytes + 1 }), null);
  assert.equal(parseDocumentUpload({ side: "back", mimeType: "image/svg+xml", sizeBytes: 20 }), null);
  assert.equal(identifyDocument(png), "image/png");
  assert.equal(identifyDocument(Buffer.from([255, 216, 255, 16, 12, 11, 255, 217])), "image/jpeg");
  assert.equal(identifyDocument(Buffer.from("%PDF-1.6\ntest\n%%EOF\n")), "application/pdf");
  assert.equal(identifyDocument(Buffer.from("<html>not an ID</html>")), null);
  assert.equal(identifyDocument(Buffer.from("%PDF-1.6\ntruncated")), null);
});

test("drawn signatures accept bounded strokes and reject invisible or oversized input", () => {
  const drawing = [[[0, 0], [600, 200]], [[8, 8], [16, 16]]];
  assert.deepEqual(parseSignatureDrawing(drawing), drawing);
  for (const invalid of [[], [[[1, 1]]], [[[0, 0], [0, 0]]], [[[0, 0], [601, 200]]], [[[0, 0], [1, 1.5]]],
    [[[0, 0], [1, "2"]]], "<svg></svg>", [Array.from({ length: maxSignaturePoints + 1 }, (_, index) => [index % 2, 0])]]) {
    assert.equal(parseSignatureDrawing(invalid), null);
  }
});

test("contract defaults allow only the confirmed company details and scope of work", () => {
  const { employerName, employerNumber, employerAddress, workplaces } = terms;
  assert.deepEqual(readEmployerDefaults(JSON.stringify({ ...terms, personalNumber: syntheticNumber })),
    { employerName, employerNumber, employerAddress, workplaces });
  for (const setting of [undefined, "invalid", "null", JSON.stringify({ ...terms, employerNumber: "123" })]) {
    assert.equal(readEmployerDefaults(setting), undefined);
  }
});

test("contracts contain approved inputs and exclude bank and ID fields", () => {
  const { profile } = validateEmployeeProfile(details);
  const document = buildContract(profile, terms);
  assert.match(document.text, /Särskild visstidsanställning/);
  assert.match(document.text, /180,25 kr/);
  assert.match(document.text, /Inga arbetstimmar garanteras/);
  assert.ok(!document.text.includes(details.accountNumber) && !document.text.includes(details.personalNumber));
  assert.equal(buildContract(profile, { ...terms, endDate: "2099-02-29" }), null);
  assert.equal(buildContract(profile, { ...terms, hourlyGross: "0" }), null);
  assert.notEqual(contractDigest(document.text), contractDigest(document.text + " "));
});

test("envelopes randomize ciphertext, bind to the record and reject tampering", () => {
  const key = randomBytes(32);
  const keyText = key.toString("base64");
  assert.deepEqual(onboardingKey(keyText), key);
  assert.equal(onboardingKey("short"), null);
  const ciphertext = seal(key, details, "employee:1");
  assert.notEqual(ciphertext, seal(key, details, "employee:1"));
  assert.ok(!ciphertext.includes(details.accountNumber));
  assert.deepEqual(unseal(key, ciphertext, "employee:1"), details);
  assert.throws(() => unseal(key, ciphertext, "employee:2"));
  const parts = ciphertext.split(".");
  parts[3] = (parts[3][0] === "A" ? "B" : "A") + parts[3].slice(1);
  assert.throws(() => unseal(key, parts.join("."), "employee:1"));
  assert.equal(identityKey(key, "one", details), identityKey(key, "one", { ...details, accountNumber: "0000" }));
  assert.notEqual(identityKey(key, "one", details), identityKey(key, "one", { ...details, legalName: "Annat Namn" }));
});

test("migration enforces isolation, atomic document changes, signed versions and audit history", async () => {
  const db = await PGlite.create();
  try {
    await db.exec(await readFile(new URL("./onboarding-fixture.sql", import.meta.url), "utf8"));
    await db.exec(await readFile(new URL("../supabase/migrations/20261201120954_employee_onboarding.sql", import.meta.url), "utf8"));
    const employee = randomUUID(), owner = randomUUID(), stranger = randomUUID(), admin = randomUUID(), unboundAdmin = randomUUID(), supervisor = randomUUID();
    const contractOne = randomUUID(), contractTwo = randomUUID(), contractThree = randomUUID();
    const front = randomUUID(), replacement = randomUUID(), back = randomUUID(), expired = randomUUID();
    const digest = "a".repeat(64), alternate = "b".repeat(64);
    const rows = async (sql, args) => (await db.query(sql, args)).rows;
    await db.query("insert into public.employees values ($1, null, 'owner@example.invalid', 'cleaner', true, 'Exempel')", [employee]);
    await db.query("insert into public.user_roles values ($1, 'admin@example.invalid','admin',true), ($2, 'super@example.invalid','supervisor',true), (null, 'owner@example.invalid','cleaner',true), (null, 'unbound-admin@example.invalid','admin',true)", [admin, supervisor]);
    await db.exec("set role service_role");
    assert.deepEqual(await rows("select * from public.employee_onboarding_actor($1, $2)", [owner, "OWNER@example.invalid"]), [{ role: "cleaner", employee_id: employee }]);
    assert.deepEqual(await rows("select * from public.employee_onboarding_actor($1, null)", [stranger]), [{ role: null, employee_id: null }]);
    assert.equal((await rows("select * from public.employee_onboarding_actor($1, null)", [supervisor]))[0].role, "supervisor");
    assert.equal((await rows("select * from public.employee_onboarding_actor($1, null)", [admin]))[0].role, "admin");
    assert.deepEqual(await rows("select * from public.employee_onboarding_actor($1, $2)", [unboundAdmin, "unbound-admin@example.invalid"]), [{ role: null, employee_id: null }]);
    await db.query("select public.employee_onboarding_save_profile($1,$2,'ciphertext',$3)", [employee, owner, digest]);
    await assert.rejects(db.query("select public.employee_onboarding_save_profile($1,$2,'other',$3)", [employee, stranger, alternate]), /profile unavailable/);

    for (const [id, version] of [[contractOne, 1], [contractTwo, 2]]) {
      assert.equal((await rows("select public.employee_onboarding_issue_contract($1,$2,$3,$4,'sealed',$4) as version", [employee, admin, id, digest]))[0].version, version);
      const signed = await rows("select public.employee_onboarding_sign_contract($1,$2,$3,$4,'sealed signer') as signed_at", [employee, owner, id, digest]);
      if (version === 1) {
        await db.exec("reset role");
        await db.exec(await readFile(new URL("../supabase/migrations/20261204112928_employee_contract_signature_drawing.sql", import.meta.url), "utf8"));
        await db.exec("set role service_role");
      }
      const retry = await rows("select public.employee_onboarding_sign_contract_with_drawing($1,$2,$3,$4,'retry','drawing') as signed_at", [employee, owner, id, digest]);
      assert.deepEqual(retry, signed);
      assert.deepEqual(await rows("select sealed_signer, sealed_signature_drawing from public.employee_onboarding_acceptances where contract_id = $1", [id]),
        [{ sealed_signer: "sealed signer", sealed_signature_drawing: null }]);
    }
    await db.query("select public.employee_onboarding_issue_contract($1,$2,$3,$4,'sealed',$4)", [employee, admin, contractThree, digest]);
    await assert.rejects(db.query("select public.employee_onboarding_sign_contract($1,$2,$3,$4,'sealed signer')", [employee, stranger, contractThree, digest]), /profile unavailable/);
    await assert.rejects(db.query("select public.employee_onboarding_sign_contract($1,$2,$3,$4,'sealed signer')", [employee, owner, contractThree, alternate]), /contract changed/);
    await db.query("select public.employee_onboarding_save_profile($1,$2,'updated',$3)", [employee, owner, alternate]);
    await assert.rejects(db.query("select public.employee_onboarding_sign_contract($1,$2,$3,$4,'sealed signer')", [employee, owner, contractThree, digest]), /contract changed/);
    assert.equal((await rows("select count(*)::int as n from public.employee_onboarding_acceptances"))[0].n, 2);

    const reserve = (id, side) => db.query("select public.employee_onboarding_document_upload($1,$2,$3,$4,'image/png',20)", [employee, owner, id, side]);
    const publish = (id) => rows("select public.employee_onboarding_document_publish($1,$2,$3) as ids", [employee, owner, id]);
    await reserve(front, "front");
    assert.deepEqual((await publish(front))[0].ids, []);
    await reserve(replacement, "front");
    assert.deepEqual((await publish(replacement))[0].ids, [front]);
    await reserve(back, "back");
    await publish(back);
    const current = (await rows("select updated_at::text from public.employee_onboarding_profiles"))[0].updated_at;
    await assert.rejects(db.query("select public.employee_onboarding_verify_identity($1,$2,$3,'document',$4)", [employee, admin, current, [front]]), /documents changed/);
    const retired = (await rows("select public.employee_onboarding_verify_identity($1,$2,$3,'document',$4) as ids", [employee, admin, current, [replacement, back].sort()]))[0].ids;
    assert.deepEqual(retired.sort(), [replacement, back].sort());
    await assert.rejects(reserve(expired, "front"), /profile unavailable/);
    await db.query("update public.employee_onboarding_documents set upload_valid_until = now() - interval '1 minute'");
    assert.equal((await rows("select * from public.employee_onboarding_due_documents()")).length, 3);
    assert.deepEqual(await rows("select action, count(*)::int as n from public.employee_onboarding_events where action in ('contract_signed','identity_verified') group by action order by action"), [
      { action: "contract_signed", n: 2 }, { action: "identity_verified", n: 1 },
    ]);

    await db.exec("reset role");
    assert.deepEqual(await rows("select public,file_size_limit::int from storage.buckets"), [{ public: false, file_size_limit: maxIdentityBytes }]);
    await db.exec("insert into storage.objects values ('employee-onboarding-id', 'private'), ('other', 'other')");
    for (const role of ["anon", "authenticated"]) {
      await db.exec("set role " + role);
      await assert.rejects(db.query("select * from public.employee_onboarding_profiles"), /permission denied/);
      await assert.rejects(db.query("select * from public.employee_onboarding_acceptances"), /permission denied/);
      await assert.rejects(db.query("select public.employee_onboarding_sign_contract_with_drawing($1,$2,$3,$4,'sealed','drawing')", [employee, owner, contractThree, digest]), /permission denied/);
      await assert.rejects(db.query("select public.employee_onboarding_due_documents()"), /permission denied/);
      assert.deepEqual(await rows("select name from storage.objects where bucket_id = 'employee-onboarding-id'"), []);
      if (role === "authenticated") {
        await assert.rejects(db.query("insert into storage.objects values ('employee-onboarding-id', 'bad')"), /row-level security/);
        assert.deepEqual(await rows("select name from storage.objects where bucket_id = 'other'"), [{ name: "other" }]);
      }
      await db.exec("reset role");
    }
  } finally {
    await db.close();
  }
});
