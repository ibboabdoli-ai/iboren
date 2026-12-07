// Local Supabase protocol test double. PostgreSQL operations use the actual migration in PGlite.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const user = (id, email, role) => ({
  id, email, aud: "authenticated", role: "authenticated", email_confirmed_at: "2026-01-01T00:00:00Z",
  created_at: "2026-01-01T00:00:00Z", user_metadata: { name: role }, app_metadata: { provider: "google" },
});
export const owner = user("00000000-0000-4000-8000-000000000101", "cleaner@example.invalid", "Teststädare");
export const other = user("00000000-0000-4000-8000-000000000102", "other@example.invalid", "Annan teststädare");
export const admin = user("00000000-0000-4000-8000-000000000103", "admin@example.invalid", "Testadmin");
export const reviewer = user("00000000-0000-4000-8000-000000000104", "supervisor@example.invalid", "Arbetsledare");
export const unboundAdmin = user("00000000-0000-4000-8000-000000000105", "unbound-admin@example.invalid", "Obunden admin");
export const ownerEmployee = "00000000-0000-4000-8000-000000000201";
export const otherEmployee = "00000000-0000-4000-8000-000000000202";
export const fixtureServiceKey = "onboarding-fixture-service-key";
const apiTables = new Set(["employees", "user_roles", "employee_onboarding_profiles", "employee_onboarding_documents", "employee_onboarding_contracts", "employee_onboarding_acceptances", "employee_onboarding_contract_decisions", "employee_onboarding_retention"]);
const apiFunctions = new Set(["actor", "save_profile", "issue_contract", "offer_contract", "sign_contract", "decide_contract", "document_upload", "document_publish", "document_delete", "verify_identity", "set_status", "remote_id", "due_documents"]);
const resultSets = new Set(["actor", "due_documents"]);

export function fixtureToken(account) {
  const encode = (input) => Buffer.from(JSON.stringify(input)).toString("base64url");
  return encode({ alg: "HS256", typ: "JWT" }) + "." + encode({
    sub: account.id, aud: "authenticated", role: "authenticated", email: account.email, exp: 4100000000,
  }) + ".fixture-only";
}

export async function startFixture(port = 3761) {
  const db = await PGlite.create();
  const fixture = await readFile(new URL("./onboarding-fixture.sql", import.meta.url), "utf8");
  const migration = await readFile(new URL("../supabase/migrations/20261201120954_employee_onboarding.sql", import.meta.url), "utf8");
  await db.exec(fixture);
  await db.exec(migration);
  await db.exec(await readFile(new URL("../supabase/migrations/20261202174938_remote_identity_review.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/20261202204814_early_remote_identity.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/20261207181020_employer_contract_decisions.sql", import.meta.url), "utf8"));
  await db.exec(await readFile(new URL("../supabase/migrations/20261207194707_legacy_employer_signature.sql", import.meta.url), "utf8"));
  await db.query("insert into public.employees values ($1,$2,$3,'cleaner',true,'Teststädare'),($4,$5,$6,'cleaner',true,'Annan teststädare')", [ownerEmployee, owner.id, owner.email, otherEmployee, other.id, other.email]);
  for (const [account, role] of [[owner, "cleaner"], [other, "cleaner"], [admin, "admin"], [reviewer, "supervisor"]]) {
    await db.query("insert into public.user_roles values ($1,$2,$3,true)", [account.id, account.email, role]);
  }
  await db.query("insert into public.user_roles values (null,$1,'admin',true)", [unboundAdmin.email]);
  const authentication = new Map([owner, other, admin, reviewer, unboundAdmin].map((account) => [fixtureToken(account), account]));
  const files = new Map();
  const signed = new Map();

  async function read(req) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    return Buffer.concat(chunks);
  }

  async function rest(req, res, url) {
    const path = url.pathname.slice("/rest/v1/".length);
    if (path.startsWith("rpc/employee_onboarding_")) {
      const name = path.slice("rpc/employee_onboarding_".length);
      if (!apiFunctions.has(name)) return res.writeHead(404).end();
      const body = JSON.parse(await read(req));
      const params = Object.keys(body).map((param, i) => {
        if (!/^p_[a-z_]+$/.test(param)) throw new Error("Unexpected test parameter");
        return param + " => $" + (i + 1);
      }).join(",");
      const expression = "public.employee_onboarding_" + name + "(" + params + ")";
      const result = await db.query(resultSets.has(name) ? "select * from " + expression : "select " + expression + " as value", Object.values(body));
      return res.end(JSON.stringify(resultSets.has(name) ? result.rows : result.rows[0]?.value ?? null));
    }
    if (!apiTables.has(path)) return res.end("[]");
    if (path === "employee_onboarding_retention" && req.method === "POST") {
      const body = JSON.parse(await read(req));
      await db.query("insert into public.employee_onboarding_retention values (true,$1) on conflict(singleton) do update set completed_at=excluded.completed_at", [body.completed_at]);
      return res.end("null");
    }
    const values = [];
    const bind = (value) => { values.push(value); return "$" + values.length; };
    const safeName = (name) => /^[a-z_][a-z0-9_]*$/.test(name);
    const where = [];
    for (const [column, value] of url.searchParams) {
      if (["select", "order", "limit"].includes(column)) continue;
      if (!safeName(column)) throw new Error("Unexpected test column");
      const dot = value.indexOf(".");
      const operand = value.slice(dot + 1);
      const operator = value.slice(0, dot);
      if (operator === "in") {
        const placeholders = operand.slice(1, -1).split(",").map(bind);
        where.push(column + " IN (" + placeholders.join(",") + ")");
      } else {
        const notation = { eq: "=", gt: ">", lte: "<=" }[operator];
        if (!notation) throw new Error("Unexpected test filter");
        where.push(column + notation + bind(operand));
      }
    }
    const filters = where.length ? " where " + where.join(" and ") : "";
    if (req.method === "DELETE") {
      await db.query("delete from public." + path + filters, values);
      return res.end("null");
    }
    const list = (url.searchParams.get("select") || "*").split(",");
    if (list.some((key) => key !== "*" && !safeName(key))) throw new Error("Unexpected test selection");
    const fields = list.map((column) => column.endsWith("_at") || column === "effective_on" ? column + "::text as " + column : column);
    if (list.length === 1 && list[0] === "*" && path === "employee_onboarding_profiles") fields.push("updated_at::text as updated_at");
    const [order, direction] = (url.searchParams.get("order") || "").split(".");
    const sort = safeName(order) ? " order by " + order + (direction === "desc" ? " desc" : " asc") : "";
    const result = await db.query("select " + fields.join(",") + " from public." + path + filters + sort, values);
    return res.end(JSON.stringify(result.rows));
  }

  async function storage(req, res, url, service) {
    const path = url.pathname.slice("/storage/v1".length);
    const bucket = "/employee-onboarding-id";
    const isUpload = path.startsWith("/object/upload/sign" + bucket + "/");
    const isRead = path.startsWith("/object/sign" + bucket + "/");
    const reference = ["/object/upload/sign", "/object/sign", "/object/authenticated", "/object"].find((prefix) => path.startsWith(prefix + bucket + "/"));
    const key = reference ? path.slice(reference.length + bucket.length + 1) : "";
    if (service && req.method === "POST" && (isUpload || isRead)) {
      const token = randomUUID();
      const body = JSON.parse(await read(req));
      signed.set(token, { key, isUpload, until: Date.now() + (isUpload ? 7200 : body.expiresIn) * 1000 });
      return res.end(JSON.stringify({ [isUpload ? "url" : "signedURL"]: path + "?token=" + token }));
    }
    if (req.method === "PUT" && isUpload) {
      const grant = signed.get(url.searchParams.get("token"));
      if (!grant?.isUpload || grant.key !== key || grant.until <= Date.now() || files.has(key)) return res.writeHead(403).end("{}");
      const bytes = await read(req);
      if (bytes.length > 5 * 1024 * 1024) return res.writeHead(413).end("{}");
      files.set(key, { bytes, mime: req.headers["content-type"] });
      return res.end(JSON.stringify({ Key: key }));
    }
    if (req.method === "GET") {
      const grant = signed.get(url.searchParams.get("token"));
      if (!service && (!isRead || !grant || grant.isUpload || grant.key !== key || grant.until <= Date.now())) return res.writeHead(403).end("{}");
      const file = files.get(key);
      if (!file) return res.writeHead(404).end("{}");
      return res.writeHead(200, { "Content-Type": file.mime }).end(file.bytes);
    }
    if (service && req.method === "DELETE" && path === "/object" + bucket) {
      const { prefixes } = JSON.parse(await read(req));
      for (const prefix of prefixes) files.delete(prefix);
      return res.end("[]");
    }
    return res.writeHead(403).end("{}");
  }

  const server = createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", req.headers["access-control-request-headers"] || "*");
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    const token = req.headers.authorization?.slice(7);
    const service = token === fixtureServiceKey;
    const url = new URL(req.url, "http://127.0.0.1:" + port);
    try {
      if (url.pathname === "/auth/v1/user") {
        const account = authentication.get(token);
        return res.writeHead(account ? 200 : 401).end(JSON.stringify(account || { message: "Invalid local account" }));
      }
      if (url.pathname === "/auth/v1/authorize") {
        const next = new URL(url.searchParams.get("redirect_to"));
        if (next.hostname !== "127.0.0.1") return res.writeHead(400).end("{}");
        next.hash = new URLSearchParams({ access_token: fixtureToken(owner), refresh_token: "fixture-refresh", expires_in: "3600", token_type: "bearer" }).toString();
        return res.writeHead(303, { Location: next.href }).end();
      }
      if (url.pathname.startsWith("/storage/v1/")) return await storage(req, res, url, service);
      if (url.pathname.startsWith("/rest/v1/") && service) return await rest(req, res, url);
      return res.writeHead(403).end("{}");
    } catch (error) {
      return res.writeHead(400).end(JSON.stringify({ code: error.code || "fixture_error", message: "Local fixture rejected the request." }));
    }
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  return {
    db, files,
    close: async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await db.close();
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await startFixture();
  console.log("Isolated onboarding fixture listening on http://127.0.0.1:3761");
}
