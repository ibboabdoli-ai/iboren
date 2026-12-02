import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import { createClient } from "@supabase/supabase-js";

const origin = "http://127.0.0.1:3760";
const storage = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.equal(new URL(storage).hostname, "127.0.0.1", "This test requires a disposable local Supabase stack");
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(storage, process.env.SUPABASE_SERVICE_ROLE_KEY, options);
const bucket = "employee-onboarding-id";
const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVQImWNgAAIAAAUAAarVyFEAAAAASUVORK5CYII=", "base64");

async function createAccount(role) {
  const email = randomUUID() + "@example.test";
  const password = randomBytes(24).toString("base64url");
  const { data: { user }, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  assert.ifError(error);
  assert.ifError((await service.from("user_roles").insert({ user_id: user.id, role, email, active: true })).error);
  const employeeId = randomUUID();
  if (role === "cleaner") {
    assert.ifError((await service.from("employees").insert({ id: employeeId, user_id: user.id, role, email, active: true, name: "Testperson" })).error);
  }
  const client = createClient(storage, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, options);
  const login = await client.auth.signInWithPassword({ email, password });
  assert.ifError(login.error);
  return { employeeId, email, token: login.data.session.access_token, client };
}

async function action(path, token, body, status = 200) {
  const response = await fetch(origin + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    ...(body && { body: JSON.stringify(body) }),
  });
  const result = await response.json();
  assert.equal(response.status, status, (body?.action || path) + " " + (result.message || ""));
  return result.data;
}

test("private ID access through real Auth, Storage, RLS and the booking site's staff endpoints", async () => {
  for (let tries = 0; tries < 60; tries++) {
    if (await fetch(origin + "/cleaner/onboarding").then(r => r.ok).catch(() => false)) break;
    await delay(500);
  }
  const employee = "/api/employee-onboarding";
  const adminPath = "/api/admin/employee-onboarding";
  const owner = await createAccount("cleaner");
  const other = await createAccount("cleaner");
  const admin = await createAccount("admin");
  assert.equal((await service.storage.getBucket(bucket)).data?.public, false);
  await action(employee, null, null, 401);
  await action("/api/internal/employee-onboarding-retention", process.env.EMPLOYEE_ONBOARDING_RETENTION_SECRET, {});
  await action(employee, owner.token, { action: "beginDocument", side: "front", mimeType: "image/png", sizeBytes: image.length }, 409);
  await action(adminPath, admin.token, { action: "setRemoteId", employeeId: owner.employeeId, requested: true });
  const doc = await action(employee, owner.token, { action: "beginDocument", side: "front", mimeType: "image/png", sizeBytes: image.length });
  const upload = await fetch(doc.uploadUrl, { method: "PUT", headers: { "Content-Type": "image/png", "x-upsert": "false", "Cache-Control": "max-age=0" }, body: image });
  assert.ok(upload.ok, "signed upload returned " + upload.status);
  await action(adminPath, admin.token, { action: "setRemoteId", employeeId: owner.employeeId, requested: false });
  await action(employee, owner.token, { action: "completeDocument", documentId: doc.id }, 409);
  await action(adminPath, admin.token, { action: "setRemoteId", employeeId: owner.employeeId, requested: true });
  await action(employee, owner.token, { action: "completeDocument", documentId: doc.id });
  const preview = { action: "previewDocument", documentId: doc.id };
  for (const link of [await action(employee, owner.token, preview), await action(adminPath, admin.token, { ...preview, employeeId: owner.employeeId })]) {
    assert.ok(link.expiresIn > 0 && link.expiresIn <= 60);
    const read = await fetch(link.url);
    assert.equal(read.status, 200);
    assert.deepEqual(Buffer.from(await read.arrayBuffer()), image);
  }
  await action(employee, other.token, preview, 404);
  await action(adminPath, other.token, { ...preview, employeeId: owner.employeeId }, 403);
  const path = owner.employeeId + "/" + doc.id;
  assert.ok((await other.client.storage.from(bucket).download(path)).error);
  assert.equal((await action(employee, owner.token)).profile, null);
  for (const account of [owner, other]) {
    await action(employee, account.token, { action: "saveProfile", profile: {
      legalName: "Testperson Exempel", personalNumber: "190402291231", address: "Exempelgatan 1",
      postalCode: "12345", city: "Exempelstad", phone: "+46700000000", email: account.email,
      clearingNumber: "1234", accountNumber: "00123456789",
    } });
  }
  const profile = await action(adminPath + "?employeeId=" + owner.employeeId, admin.token);
  await action(adminPath, admin.token, { action: "verifyIdentity", employeeId: owner.employeeId, method: "document", confirmed: true, updatedAt: profile.updatedAt, documentIds: [doc.id] });
  await action(employee, owner.token, preview, 404);
  assert.ok((await service.storage.from(bucket).download(path)).error);
});
