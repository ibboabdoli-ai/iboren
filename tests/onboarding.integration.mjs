import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { owner, other, admin, reviewer, unboundAdmin, ownerEmployee, otherEmployee, fixtureToken, fixtureServiceKey, startFixture } from "./onboarding-local.mjs";

const origin = "http://127.0.0.1:3760";
const storageOrigin = "http://127.0.0.1:3761";
const retentionSecret = "personal-fixture-retention-never-use-in-production";
const employee = "/api/employee-onboarding";
const employees = "/api/admin/employee-onboarding";
const retention = "/api/internal/employee-onboarding-retention";
const detail = employees + "?employeeId=" + ownerEmployee;
const details = {
  legalName: "Testperson Exempel", personalNumber: "190402291231", address: "Exempelgatan 1",
  postalCode: "12345", city: "Exempelstad", phone: "+46700000000", email: owner.email,
  clearingNumber: "1234", accountNumber: "00123456789",
};
const terms = {
  employerName: "Testföretaget", employerNumber: "555555-5555", employerAddress: "Testvägen 2",
  startDate: "2099-01-01", endDate: "2099-03-01", workplaces: "Hos avtalade kunder",
  hourlyGross: "180.25", holidayPercent: "12", paySchedule: "Efterföljande månad den 25:e",
  workingTime: "Arbetstiden framgår av överenskommet uppdrag.", employmentConditions: "Villkor enligt överenskommelse och gällande lag.",
};
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVQImWNgAAIAAAUAAarVyFEAAAAASUVORK5CYII=", "base64");

async function call(route, account, body, expected = 200) {
  const token = account ? (typeof account === "string" ? account : fixtureToken(account)) : null;
  const response = await fetch(origin + route, {
    method: body ? "POST" : "GET",
    headers: { ...(token && { Authorization: "Bearer " + token }), ...(body && { "Content-Type": "application/json" }) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const data = await response.json();
  assert.equal(response.status, expected, route + " " + (body?.action || "") + " " + (data.message || ""));
  assert.match(response.headers.get("cache-control"), /no-store/);
  assert.equal(data.ok, expected === 200);
  return data.data;
}

const asAdmin = (action, fields = {}, expected = 200) => call(employees, admin, { action, employeeId: ownerEmployee, ...fields }, expected);
const self = (action, fields = {}, expected = 200) => call(employee, owner, { action, ...fields }, expected);

test("employee onboarding App Router endpoints with an isolated Supabase fixture", { timeout: 80_000 }, async () => {
  const fixture = await startFixture();
  const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "3760", "--hostname", "127.0.0.1"], {
    stdio: ["ignore", "pipe", "pipe"], windowsHide: true,
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: storageOrigin, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "onboarding-fixture-publishable-key",
      SUPABASE_SERVICE_ROLE_KEY: fixtureServiceKey, EMPLOYEE_ONBOARDING_ENABLED: "true",
      EMPLOYEE_ONBOARDING_ID_UPLOAD_ENABLED: "true", EMPLOYEE_CONTRACT_SIGNING_ENABLED: "true",
      EMPLOYEE_CONTRACT_EMPLOYER: JSON.stringify(terms),
      EMPLOYEE_ONBOARDING_RETENTION_SECRET: retentionSecret, EMPLOYEE_ONBOARDING_KEY: randomBytes(32).toString("base64"),
    },
  });
  let startup = "";
  app.stdout.on("data", (chunk) => { startup += chunk; });
  app.stderr.on("data", (chunk) => { startup += chunk; });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 40; attempt++) {
      if (app.exitCode !== null) break;
      ready = await fetch(origin + "/cleaner/onboarding").then((res) => res.ok).catch(() => false);
      if (ready) break;
      await delay(250);
    }
    assert.ok(ready, startup);

    const page = await fetch(origin + "/cleaner/onboarding");
    assert.match(page.headers.get("x-robots-tag"), /noindex/);
    assert.equal(page.headers.get("referrer-policy"), "no-referrer");
    assert.doesNotMatch(page.headers.get("content-security-policy"), /chat\.proffera|maps\.googleapis/);
    assert.doesNotMatch(await page.text(), /fixture-service-key|Exempelgatan/);

    await call(employee, null, undefined, 401);
    await call(employee, "invalid", undefined, 401);
    await call(employees, reviewer, undefined, 403);
    await call(employees, unboundAdmin, undefined, 403);
    await call(employees, owner, undefined, 403);
    await call(retention, "invalid-secret", {}, 401);
    await self("saveProfile", { profile: { ...details, personalNumber: "invalid" } }, 400);
    await call(employee, other, { action: "saveProfile", profile: { ...details, legalName: "Annan Testperson", email: other.email } });
    assert.equal((await call(employee, other)).employeeId, otherEmployee);
    assert.equal((await call(employee, owner)).uploadEnabled, false);
    await self("beginDocument", { side: "front", mimeType: "image/png", sizeBytes: png.length }, 503);
    await call(retention, retentionSecret, {});
    assert.equal((await call(employee, owner)).uploadEnabled, false);
    // Older employee records may still resolve through the authenticated cleaner's verified email.
    await fixture.db.query("update public.employees set user_id = null where id = $1", [ownerEmployee]);
    await asAdmin("setRemoteId", { requested: true });
    const firstVisit = await call(employee, owner);
    assert.equal(firstVisit.profile, null);
    assert.equal(firstVisit.uploadEnabled, true);
    assert.equal((await call(employee, other)).uploadEnabled, false);

    await self("beginDocument", { side: "front", mimeType: "image/png", sizeBytes: 5242881 }, 400);
    async function upload(bytes) {
      const started = await self("beginDocument", { side: "front", mimeType: "image/png", sizeBytes: bytes.length });
      assert.ok(started.uploadUrl.startsWith(storageOrigin + "/storage/"));
      const put = await fetch(started.uploadUrl, { method: "PUT", headers: { "Content-Type": "image/png" }, body: bytes });
      assert.equal(put.status, 200);
      return started;
    }
    const invalid = await upload(Buffer.from("<html>not a PNG</html>"));
    await self("completeDocument", { documentId: invalid.id }, 400);
    assert.equal(fixture.files.size, 0);

    const first = await upload(png);
    await self("previewDocument", { documentId: first.id }, 404);
    await self("completeDocument", { documentId: first.id });
    await call(employee, other, { action: "previewDocument", documentId: first.id }, 404);
    const ownerPreview = await self("previewDocument", { documentId: first.id });
    assert.deepEqual(Buffer.from(await (await fetch(ownerPreview.url)).arrayBuffer()), png);
    // Deletion is idempotent and only affects the caller's own records.
    await call(employee, other, { action: "deleteDocument", documentId: first.id });
    assert.equal((await fetch(ownerPreview.url)).status, 200);
    const preview = await asAdmin("previewDocument", { documentId: first.id });
    assert.ok(preview.expiresIn <= 60);
    assert.equal((await fetch(preview.url)).status, 200);
    assert.equal((await fetch(preview.url.split("?")[0])).status, 403);
    const second = await upload(png);
    await self("completeDocument", { documentId: second.id });
    assert.equal((await fetch(preview.url)).status, 404);
    await self("deleteDocument", { documentId: second.id });
    assert.equal(fixture.files.size, 0);
    const final = await upload(png);
    await self("completeDocument", { documentId: final.id });
    const beforeDetails = await call(employee, owner);
    assert.equal(beforeDetails.profile, null);
    const binding = await fixture.db.query("select owner_user_id from public.employee_onboarding_profiles where employee_id = $1", [ownerEmployee]);
    assert.equal(binding.rows[0].owner_user_id, owner.id);
    assert.ok(beforeDetails.documents.some(row => row.id === final.id));
    await asAdmin("issueContract", { terms, reviewed: true }, 409);
    await self("saveProfile", { profile: details });
    const adminView = await call(detail, admin);
    assert.equal(adminView.profile.legalName, details.legalName);
    const { employerName, employerNumber, employerAddress, workplaces } = terms;
    assert.deepEqual(adminView.employerDefaults, { employerName, employerNumber, employerAddress, workplaces });
    assert.ok(!("employerDefaults" in await call(employee, owner)));
    assert.ok(adminView.documents.some(row => row.id === final.id));
    const beforeReview = await call(detail, admin);
    await asAdmin("verifyIdentity", { updatedAt: beforeReview.updatedAt, method: "document", confirmed: true, documentIds: [second.id] }, 409);
    await asAdmin("verifyIdentity", { updatedAt: beforeReview.updatedAt, method: "document", confirmed: true, documentIds: [final.id] });
    assert.ok((await call(detail, admin)).verifiedAt);
    assert.equal(fixture.files.size, 0);

    await asAdmin("issueContract", { terms }, 400);
    const drawing = [[[1, 42], [31, 67], [52, 48]], [[145, 52], [188, 113]]];
    for (const version of [1, 2]) {
      await asAdmin("issueContract", { terms, reviewed: true });
      const current = (await call(employee, owner)).latestContract;
      assert.equal(current.version, version);
      assert.equal(current.canSign, true);
      const approval = { contractId: current.id, digest: current.digest, accepted: true, signerName: details.legalName };
      await self("signContract", { ...approval, signerName: "Annan Person" }, 400);
      await self("signContract", { ...approval, digest: "changed" }, 409);
      await self("signContract", { ...approval, drawing: [[[10, 10], [10, 10]]] }, 400);
      const expectedDrawing = version === 1 ? null : drawing;
      const { signedAt } = await self("signContract", expectedDrawing ? { ...approval, drawing } : approval);
      assert.ok(signedAt);
      assert.equal((await self("signContract", { ...approval, drawing: [[[2, 4], [6, 8]]] })).signedAt, signedAt);
      await call(employee, other, { action: "downloadContract", contractId: current.id }, 404);
      assert.deepEqual((await self("downloadContract", { contractId: current.id })).drawing, expectedDrawing);
      const copy = await asAdmin("downloadContract", { contractId: current.id });
      assert.deepEqual(copy.drawing, expectedDrawing);
      const { rows: [stored] } = await fixture.db.query("select sealed_signature_drawing from public.employee_onboarding_acceptances where contract_id = $1", [current.id]);
      if (expectedDrawing) {
        assert.match(stored.sealed_signature_drawing, /^v1\./);
        assert.ok(!stored.sealed_signature_drawing.includes(JSON.stringify(expectedDrawing)));
      } else {
        assert.equal(stored.sealed_signature_drawing, null);
      }
      assert.match(copy.text, /Dokumentets SHA-256/);
      assert.ok(!copy.text.includes(details.accountNumber) && !copy.text.includes(details.personalNumber));
    }
    const records = (await call(detail, admin)).contracts;
    assert.equal(records.filter((entry) => entry.signedAt).length, 2);
    await asAdmin("setStatus", { status: "inactive" });
    assert.equal((await call(employee, owner)).status, "inactive");
    await self("saveProfile", { profile: details }, 409);
  } finally {
    app.kill();
    await fixture.close();
  }
});
