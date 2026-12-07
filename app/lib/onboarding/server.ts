import { approvedSettings } from "../wageTerms";
import "server-only";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { contractDigest, identityKey, onboardingKey, seal, unseal } from "./crypto";
import {
  buildContract, employeeStatuses, identifyDocument, identityBucket, isUuid, legalName,
  maxIdentityBytes, parseDocumentUpload, plannedContractStart, readEmployerDefaults, record, validateEmployeeProfile,
  type ContractDocument, type ContractDownload, type ContractSummary, type EmployerSignature, type EmployeeDocument, type EmployeeOnboarding, type EmployeeProfile,
  type EmployeeStatus, type IdentityMethod, type IdentityMime, type IdentitySide,
} from "./model";

class OnboardingError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const responseHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

export function onOnboardingRequest(handler: () => Promise<unknown>) {
  return handler().then((data) => NextResponse.json({ ok: true, data }, { headers: responseHeaders })).catch((error: unknown) => {
    const known = error instanceof OnboardingError;
    return NextResponse.json(
      { ok: false, message: known ? error.message : "Åtgärden kunde inte slutföras. Försök igen eller kontakta Iboren." },
      { headers: responseHeaders, status: known ? error.status : 500 },
    );
  });
}

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new OnboardingError(503, "Personalärenden är inte tillgängliga just nu.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

type Db = ReturnType<typeof serviceClient>;
type Actor = { db: Db; key: Buffer; userId: string; employeeId: string; admin: boolean };
type ProfileRow = {
  employee_id: string; owner_user_id: string | null; remote_id_requested: boolean; sealed_profile: string | null; identity_key: string | null;
  status: EmployeeStatus; updated_at: string; identity_verified_at: string | null; identity_method: IdentityMethod | null;
};
type DocumentRow = {
  id: string; employee_id: string; side: IdentitySide; mime_type: IdentityMime; size_bytes: number; expires_at: string;
};
type ContractRow = {
  id: string; employee_id: string; version: number; identity_key: string; sealed_contract: string; document_sha256: string; created_at: string;
  planned_start_at: string | null;
};
type AcceptanceRow = { contract_id: string; accepted_at: string; sealed_signer: string };
type DecisionKind = "approved" | "withdrawn" | "mutual_end";
type DecisionRow = {
  contract_id: string; kind: DecisionKind; recorded_at: string; effective_on: string | null; sealed_details: string;
};

function queryData<T>(result: { data: T; error: unknown }) {
  if (result.error) throw new Error("Onboarding database request failed");
  return result.data;
}

function mutationData<T>(result: { data: T; error: { code?: string } | null }) {
  if (result.error?.code === "P0001" || result.error?.code === "23505") {
    throw new OnboardingError(409, "Förutsättningarna har ändrats. Uppdatera sidan och försök igen.");
  }
  return queryData(result);
}

const profileContext = (id: string) => "employee-profile:" + id;
const contractContext = (employeeId: string, id: string) => "employee-contract:" + employeeId + ":" + id;
const signerContext = (employeeId: string, id: string) => "employee-signer:" + employeeId + ":" + id;
const decisionContext = (employeeId: string, id: string, kind: DecisionKind) => "employee-contract-decision:" + employeeId + ":" + id + ":" + kind;
const objectPath = (employeeId: string, id: string) => employeeId + "/" + id;

async function authenticate(request: Request, admin: boolean): Promise<Actor> {
  const token = request.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) throw new OnboardingError(401, "Logga in för att fortsätta.");
  const key = onboardingKey();
  if (process.env.EMPLOYEE_ONBOARDING_ENABLED !== "true" || !key) {
    throw new OnboardingError(503, "Personalärenden är inte aktiverade.");
  }
  const db = serviceClient();
  const { data: { user }, error } = await db.auth.getUser(token);
  if (error || !user || user.is_anonymous) throw new OnboardingError(401, "Logga in för att fortsätta.");
  const roles = queryData(await db.rpc("employee_onboarding_actor", {
    p_user: user.id,
    p_verified_email: user.email_confirmed_at ? user.email ?? null : null,
  })) as { role: string | null; employee_id: string | null }[] | null;
  const access = roles?.[0];
  if (admin && access?.role === "admin") return { db, key, userId: user.id, employeeId: "", admin };
  if (!admin && access?.role === "cleaner") {
    if (!access.employee_id) throw new OnboardingError(403, "Din personalpost saknas. Öppna städarpanelen eller kontakta administratören.");
    return { db, key, userId: user.id, employeeId: access.employee_id, admin };
  }
  throw new OnboardingError(403, "Du saknar behörighet för den här sidan.");
}

async function jsonBody(request: Request) {
  const max = 24 * 1024;
  if (Number(request.headers.get("content-length") || 0) > max) throw new OnboardingError(413, "Begäran är för stor.");
  const raw = await request.text();
  if (raw.length > max) throw new OnboardingError(413, "Begäran är för stor.");
  try {
    return record(JSON.parse(raw));
  } catch {
    throw new OnboardingError(400, "Begäran kunde inte läsas.");
  }
}

async function getProfile(actor: Actor, required = true) {
  const row = queryData(await actor.db.from("employee_onboarding_profiles")
    .select("*").eq("employee_id", actor.employeeId).maybeSingle<ProfileRow>());
  if (!actor.admin && row?.owner_user_id && row.owner_user_id !== actor.userId) throw new OnboardingError(403, "Kontot är inte kopplat till personalprofilen.");
  if (required && !row?.sealed_profile) throw new OnboardingError(409, "Spara personalprofilen först.");
  return row;
}

async function uploadIsEnabled(db: Db) {
  if (process.env.EMPLOYEE_ONBOARDING_ID_UPLOAD_ENABLED !== "true" || !(process.env.CRON_SECRET || process.env.EMPLOYEE_ONBOARDING_RETENTION_SECRET)) return false;
  const row = queryData(await db.from("employee_onboarding_retention")
    .select("completed_at").eq("singleton", true).maybeSingle<{ completed_at: string }>());
  return Boolean(row && Date.now() - Date.parse(row.completed_at) < 36 * 60 * 60 * 1000);
}

function documentSummary(row: DocumentRow): EmployeeDocument {
  return { id: row.id, side: row.side, mimeType: row.mime_type, sizeBytes: row.size_bytes, expiresAt: row.expires_at };
}

function readContract(actor: Actor, row: ContractRow) {
  const doc = unseal<ContractDocument>(actor.key, row.sealed_contract, contractContext(actor.employeeId, row.id));
  if (contractDigest(doc.text) !== row.document_sha256) throw new Error("Contract digest mismatch");
  return doc;
}

function contractDecisions(actor: Actor) {
  return actor.db.from("employee_onboarding_contract_decisions")
    .select("contract_id,kind,recorded_at,effective_on,sealed_details").eq("employee_id", actor.employeeId);
}

function decisionDetails<T>(actor: Actor, row: DecisionRow) {
  return unseal<T>(actor.key, row.sealed_details, decisionContext(actor.employeeId, row.contract_id, row.kind));
}

function employerSignature(actor: Actor, row: DecisionRow): EmployerSignature {
  const details = decisionDetails<string | { name: string; role: string }>(actor, row);
  return typeof details === "string"
    ? { name: details, role: null, recordedAt: row.recorded_at }
    : { ...details, recordedAt: row.recorded_at };
}

async function loadOnboarding(actor: Actor): Promise<EmployeeOnboarding> {
  const profile = await getProfile(actor, false);
  if (!profile) {
    return { employeeId: actor.employeeId, profile: null, status: null, updatedAt: null,
      verifiedAt: null, identityMethod: null, documents: [], contracts: [], latestContract: null, uploadEnabled: false, remoteIdRequested: false };
  }
  const [documentResult, contractResult, acceptanceResult, decisionResult, uploadEnabled] = await Promise.all([
    actor.db.from("employee_onboarding_documents").select("id,employee_id,side,mime_type,size_bytes,expires_at")
      .eq("employee_id", actor.employeeId).eq("state", "active").gt("expires_at", new Date().toISOString()).order("side").returns<DocumentRow[]>(),
    actor.db.from("employee_onboarding_contracts").select("*").eq("employee_id", actor.employeeId).order("version", { ascending: false }).returns<ContractRow[]>(),
    actor.db.from("employee_onboarding_acceptances").select("contract_id,accepted_at").eq("employee_id", actor.employeeId)
      .returns<Pick<AcceptanceRow, "contract_id" | "accepted_at">[]>(),
    contractDecisions(actor).returns<DecisionRow[]>(),
    profile.remote_id_requested && !actor.admin && profile.status !== "inactive" && !profile.identity_verified_at && uploadIsEnabled(actor.db),
  ]);
  const versions = queryData(contractResult) ?? [];
  const signed = new Map((queryData(acceptanceResult) ?? []).map((row) => [row.contract_id, row.accepted_at]));
  const approvals = new Map<string, NonNullable<ContractSummary["employerApproval"]>>();
  const closures = new Map<string, NonNullable<ContractSummary["closure"]>>();
  for (const decision of queryData(decisionResult) ?? []) {
    if (decision.kind === "approved") {
      approvals.set(decision.contract_id, employerSignature(actor, decision));
    } else {
      closures.set(decision.contract_id, { kind: decision.kind, recordedAt: decision.recorded_at, effectiveOn: decision.effective_on, details: decisionDetails<string>(actor, decision) });
    }
  }
  const contracts = versions.map((row): ContractSummary => ({
    id: row.id, version: row.version, createdAt: row.created_at, digest: row.document_sha256,
    signedAt: signed.get(row.id) ?? null, plannedStartAt: row.planned_start_at,
    employerApproval: approvals.get(row.id) ?? null, closure: closures.get(row.id) ?? null,
  }));
  const latest = versions[0];
  return {
    employeeId: actor.employeeId,
    profile: profile.sealed_profile ? unseal<EmployeeProfile>(actor.key, profile.sealed_profile, profileContext(actor.employeeId)) : null,
    status: profile.status, updatedAt: profile.updated_at, verifiedAt: profile.identity_verified_at, identityMethod: profile.identity_method,
    documents: (queryData(documentResult) ?? []).map(documentSummary),
    contracts,
    employerDefaults: actor.admin ? readEmployerDefaults(process.env.EMPLOYEE_CONTRACT_EMPLOYER) : undefined,
    latestContract: latest ? {
      ...contracts[0],
      text: readContract(actor, latest).text,
      canSign: !actor.admin && !contracts[0].signedAt && !contracts[0].closure && profile.status !== "inactive" &&
        (!latest.planned_start_at || Date.parse(latest.planned_start_at) > Date.now()) &&
        latest.identity_key === profile.identity_key && process.env.EMPLOYEE_CONTRACT_SIGNING_ENABLED === "true",
    } : null,
    remoteIdRequested: profile.remote_id_requested, uploadEnabled,
  };
}

async function findContract(actor: Actor, value: unknown) {
  if (!isUuid(value)) throw new OnboardingError(400, "Ogiltig avtalsversion.");
  const row = queryData(await actor.db.from("employee_onboarding_contracts")
    .select("*").eq("employee_id", actor.employeeId).eq("id", value).maybeSingle<ContractRow>());
  if (!row) throw new OnboardingError(404, "Avtalsversionen hittades inte.");
  return row;
}

async function getSignedContract(actor: Actor, value: unknown): Promise<ContractDownload> {
  await getProfile(actor);
  const row = await findContract(actor, value);
  const acceptance = queryData(await actor.db.from("employee_onboarding_acceptances").select("contract_id,accepted_at,sealed_signer")
    .eq("employee_id", actor.employeeId).eq("contract_id", row.id).maybeSingle<AcceptanceRow>());
  if (!acceptance) throw new OnboardingError(409, "Avtalet har ännu inte undertecknats.");
  const name = unseal<string>(actor.key, acceptance.sealed_signer, signerContext(actor.employeeId, row.id));
  const approval = row.planned_start_at ? queryData(await contractDecisions(actor)
    .eq("contract_id", row.id).eq("kind", "approved").maybeSingle<DecisionRow>()) : null;
  if (!actor.admin && row.planned_start_at && !approval) {
    throw new OnboardingError(409, "Avtalet kan laddas ner när arbetsgivaren har undertecknat.");
  }
  const employer = approval ? employerSignature(actor, approval) : null;
  const employerText = employer ? "\nArbetsgivarens underskrift\nNamn: " + employer.name +
    "\nUndertecknat (UTC): " + employer.recordedAt + "\n" + (employer.role ? "Befattning: " + employer.role + "\n" : "") : "";
  const body = readContract(actor, row).text;
  return {
    version: row.version,
    body,
    digest: row.document_sha256,
    employeeSignature: { name, recordedAt: acceptance.accepted_at },
    employerSignature: employer,
    text: body + "\n\nUnderskrift\nNamn: " + name + "\nUndertecknat (UTC): " +
      acceptance.accepted_at + "\nAvtalsversion: " + row.version + "\nDokumentets SHA-256: " + row.document_sha256 + "\n" + employerText,
  };
}

async function signContract(actor: Actor, body: Record<string, unknown>) {
  await getProfile(actor);
  if (process.env.EMPLOYEE_CONTRACT_SIGNING_ENABLED !== "true") throw new OnboardingError(503, "Avtalet är inte öppet för signering.");
  const row = await findContract(actor, body.contractId);
  const doc = readContract(actor, row);
  const typed = legalName(body.signerName);
  if (body.accepted !== true || !typed || typed.toLocaleLowerCase("sv-SE") !== doc.employeeName.toLocaleLowerCase("sv-SE")) {
    throw new OnboardingError(400, "Bekräfta avtalet och ange samma juridiska namn som i avtalet.");
  }
  if (body.digest !== row.document_sha256) throw new OnboardingError(409, "Avtalsversionen har ändrats.");
  const signedAt = mutationData(await actor.db.rpc("employee_onboarding_sign_contract", {
    p_employee: actor.employeeId, p_actor: actor.userId, p_contract: row.id, p_sha: row.document_sha256,
    p_sealed_signer: seal(actor.key, typed, signerContext(actor.employeeId, row.id)),
  }));
  return { signedAt };
}

async function issueContract(actor: Actor, body: Record<string, unknown>) {
  if (body.reviewed !== true) throw new OnboardingError(400, "Bekräfta att avtalsvillkoren har kontrollerats.");
  const profile = await getProfile(actor);
  if (!profile?.sealed_profile) throw new OnboardingError(409, "Personalprofilen saknas.");
  const owner = unseal<EmployeeProfile>(actor.key, profile.sealed_profile, profileContext(actor.employeeId));
  const start = plannedContractStart(body.terms);
  if (!start) throw new OnboardingError(400, "Ange planerat startdatum och starttid i svensk tid.");
  const doc = buildContract(owner, body.terms, start);
  if (!doc) throw new OnboardingError(400, "Fyll i alla avtalsvillkor med giltiga datum och belopp.");
  const id = randomUUID();
  const version = mutationData(await actor.db.rpc("employee_onboarding_offer_contract", {
    p_employee: actor.employeeId, p_actor: actor.userId, p_contract: id, p_identity: profile.identity_key,
    p_sha: contractDigest(doc.text), p_sealed: seal(actor.key, doc, contractContext(actor.employeeId, id)), p_local_start: start,
  }));
  return { id, version };
}

async function decideContract(actor: Actor, body: Record<string, unknown>, kind: DecisionKind) {
  if (body.confirmed !== true) throw new OnboardingError(400, "Bekräfta uppgifterna innan du sparar.");
  const row = await findContract(actor, body.contractId);
  if (body.digest !== row.document_sha256) throw new OnboardingError(409, "Avtalsversionen har ändrats.");
  const effectiveOn = kind === "mutual_end" ? body.effectiveOn : null;
  if (kind === "mutual_end" && (typeof effectiveOn !== "string" ||
      !plannedContractStart({ startDate: effectiveOn, startTime: "00:00" }))) {
    throw new OnboardingError(400, "Ange datumet då överenskommelsen gäller.");
  }
  let details: string | { name: string; role: string };
  if (kind === "approved") {
    const name = legalName(body.signerName);
    const role = typeof body.signerRole === "string" ? body.signerRole.trim() : "";
    if (!name || !role || role.length > 80 || /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(role)) {
      throw new OnboardingError(400, "Ange namn och befattning för arbetsgivarens företrädare.");
    }
    details = { name, role };
  } else {
    details = kind === "withdrawn" ? "Arbetsgivaren har bekräftat att inget arbetspass avtalats separat." :
      typeof body.details === "string" ? body.details.trim() : "";
    if (!details || details.length > 1000) throw new OnboardingError(400, "Fyll i villkoren för överenskommelsen.");
  }
  if (kind === "approved" && process.env.EMPLOYEE_CONTRACT_SIGNING_ENABLED !== "true") {
    throw new OnboardingError(503, "Avtalet är inte öppet för underskrift.");
  }
  const recordedAt = mutationData(await actor.db.rpc("employee_onboarding_decide_contract", {
    p_employee: actor.employeeId, p_actor: actor.userId, p_contract: row.id, p_sha: row.document_sha256,
    p_kind: kind, p_effective_on: effectiveOn, p_sealed: seal(actor.key, details, decisionContext(actor.employeeId, row.id, kind)),
  }));
  return { recordedAt };
}

async function beginDocument(actor: Actor, body: Record<string, unknown>) {
  await getProfile(actor, false);
  if (!(await uploadIsEnabled(actor.db))) throw new OnboardingError(503, "ID-uppladdning är inte aktiverad.");
  const upload = parseDocumentUpload(body);
  if (!upload) throw new OnboardingError(400, "Välj en JPG-, PNG- eller PDF-fil på högst 5 MB.");
  const id = randomUUID();
  mutationData(await actor.db.rpc("employee_onboarding_document_upload", {
    p_employee: actor.employeeId, p_actor: actor.userId, p_id: id,
    p_side: upload.side, p_mime: upload.mimeType, p_size: upload.sizeBytes,
  }));
  const data = queryData(await actor.db.storage.from(identityBucket)
    .createSignedUploadUrl(objectPath(actor.employeeId, id), { upsert: false }));
  if (!data?.signedUrl) throw new Error("Missing signed upload URL");
  return { id, uploadUrl: data.signedUrl };
}

async function findDocument(actor: Actor, value: unknown, state: "pending" | "active") {
  await getProfile(actor, false);
  if (!isUuid(value)) throw new OnboardingError(400, "Ogiltigt dokument.");
  const cutoff = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  let selection = actor.db.from("employee_onboarding_documents").select("id,employee_id,side,mime_type,size_bytes,expires_at")
    .eq("employee_id", actor.employeeId).eq("id", value).eq("state", state).gt("expires_at", new Date().toISOString());
  if (state === "pending") selection = selection.gt("created_at", cutoff);
  const doc = queryData(await selection.maybeSingle<DocumentRow>());
  if (!doc) throw new OnboardingError(404, "Dokumentet är inte tillgängligt.");
  return doc;
}

async function purgeObjects(db: Db, items: ReadonlyArray<{ employee_id: string; id: string }>) {
  if (!items.length) return true;
  try {
    const removed = await db.storage.from(identityBucket).remove(items.map((item) => objectPath(item.employee_id, item.id)));
    if (removed.error) return false;
    const cleaned = await db.from("employee_onboarding_documents").delete()
      .in("id", items.map((item) => item.id)).eq("state", "purge").lte("upload_valid_until", new Date().toISOString());
    return !cleaned.error;
  } catch {
    return false;
  }
}

async function purgeEmployeeObjects(actor: Actor, ids: string[] | null) {
  const removed = await purgeObjects(actor.db, (ids ?? []).map((id) => ({ id, employee_id: actor.employeeId })));
  return { pendingRemoval: !removed };
}

async function deleteDocument(actor: Actor, id: unknown) {
  await getProfile(actor, false);
  if (!isUuid(id)) throw new OnboardingError(400, "Ogiltigt dokument.");
  const ids = mutationData(await actor.db.rpc("employee_onboarding_document_delete", {
    p_employee: actor.employeeId, p_actor: actor.userId, p_id: id, p_admin: actor.admin,
  })) as string[] | null;
  return purgeEmployeeObjects(actor, ids);
}

async function completeDocument(actor: Actor, body: Record<string, unknown>) {
  if (!(await uploadIsEnabled(actor.db))) throw new OnboardingError(503, "ID-uppladdning är inte aktiverad.");
  const doc = await findDocument(actor, body.documentId, "pending");
  const { error, data: file } = await actor.db.storage.from(identityBucket).download(objectPath(actor.employeeId, doc.id));
  if (error || !file) throw new OnboardingError(409, "Filen har inte laddats upp än.");
  if (file.size !== doc.size_bytes || file.size > maxIdentityBytes || file.type !== doc.mime_type ||
    identifyDocument(new Uint8Array(await file.arrayBuffer())) !== doc.mime_type) {
    await deleteDocument(actor, doc.id);
    throw new OnboardingError(400, "Filens innehåll matchar inte en giltig JPG-, PNG- eller PDF-fil.");
  }
  const ids = mutationData(await actor.db.rpc("employee_onboarding_document_publish", {
    p_employee: actor.employeeId, p_actor: actor.userId, p_id: doc.id,
  })) as string[] | null;
  return purgeEmployeeObjects(actor, ids);
}

async function previewDocument(actor: Actor, value: unknown) {
  const doc = await findDocument(actor, value, "active");
  const ttl = Math.min(60, Math.floor((Date.parse(doc.expires_at) - Date.now()) / 1000));
  if (ttl < 1) throw new OnboardingError(404, "Dokumentets lagringstid har löpt ut.");
  const data = queryData(await actor.db.storage.from(identityBucket)
    .createSignedUrl(objectPath(actor.employeeId, doc.id), ttl));
  if (!data?.signedUrl) throw new Error("Missing signed document URL");
  return { url: data.signedUrl, expiresIn: ttl };
}

async function verifyIdentity(actor: Actor, body: Record<string, unknown>) {
  await getProfile(actor);
  const ids = body.documentIds;
  if ((body.method !== "in_person" && body.method !== "document") || body.confirmed !== true ||
    typeof body.updatedAt !== "string" || !Number.isFinite(Date.parse(body.updatedAt)) ||
    !Array.isArray(ids) || ids.length > 2 || !ids.every(isUuid)) {
    throw new OnboardingError(400, "Bekräfta hur identiteten kontrollerades.");
  }
  const removed = mutationData(await actor.db.rpc("employee_onboarding_verify_identity", {
    p_employee: actor.employeeId, p_actor: actor.userId, p_updated_at: body.updatedAt,
    p_method: body.method, p_documents: [...ids].sort(),
  })) as string[] | null;
  return purgeEmployeeObjects(actor, removed);
}

async function employeeTarget(actor: Actor, value: unknown) {
  if (!isUuid(value)) throw new OnboardingError(400, "Ogiltig personalpost.");
  const employee = queryData(await actor.db.from("employees").select("id")
    .eq("id", value).eq("role", "cleaner").maybeSingle());
  if (!employee) throw new OnboardingError(404, "Personalposten hittades inte.");
  return { ...actor, employeeId: value };
}

export async function employeeGet(request: Request) {
  return loadOnboarding(await authenticate(request, false));
}

export async function employeePost(request: Request) {
  const actor = await authenticate(request, false);
  const body = await jsonBody(request);
  switch (body.action) {
    case "saveProfile": {
      const result = validateEmployeeProfile(body.profile);
      if (!result.profile) throw new OnboardingError(400, result.error);
      const profile = result.profile;
      mutationData(await actor.db.rpc("employee_onboarding_save_profile", {
        p_employee: actor.employeeId, p_actor: actor.userId,
        p_sealed: seal(actor.key, profile, profileContext(actor.employeeId)),
        p_identity: identityKey(actor.key, actor.employeeId, profile),
      }));
      return { saved: true };
    }
    case "beginDocument": return beginDocument(actor, body);
    case "completeDocument": return completeDocument(actor, body);
    case "previewDocument": return previewDocument(actor, body.documentId);
    case "deleteDocument": return deleteDocument(actor, body.documentId);
    case "signContract": return signContract(actor, body);
    case "downloadContract": return getSignedContract(actor, body.contractId);
    default: throw new OnboardingError(400, "Ogiltig åtgärd.");
  }
}

export async function adminGet(request: Request) {
  const actor = await authenticate(request, true);
  const employeeId = new URL(request.url).searchParams.get("employeeId");
  if (employeeId && new URL(request.url).searchParams.get("view") === "wages") {
    const target = await employeeTarget(actor, employeeId);
    return queryData(await actor.db.from("employee_wage_versions").select("*").eq("employee_id", target.employeeId)
      .order("approved_at", { ascending: false }).order("id", { ascending: false }).limit(1).maybeSingle());
  }
  if (employeeId !== null) return loadOnboarding(await employeeTarget(actor, employeeId));
  const [employeeResult, stateResult] = await Promise.all([
    actor.db.from("employees").select("id,name").eq("role", "cleaner").order("name").returns<{ id: string; name: string }[]>(),
    actor.db.from("employee_onboarding_profiles").select("employee_id,status,identity_verified_at")
      .returns<Pick<ProfileRow, "employee_id" | "status" | "identity_verified_at">[]>(),
  ]);
  const states = new Map((queryData(stateResult) ?? []).map((row) => [row.employee_id, row]));
  return (queryData(employeeResult) ?? []).map(({ id, name }) => ({
    id, name, status: states.get(id)?.status ?? null, verified: Boolean(states.get(id)?.identity_verified_at),
  }));
}

export async function adminPost(request: Request) {
  const admin = await authenticate(request, true);
  const body = await jsonBody(request);
  const actor = await employeeTarget(admin, body.employeeId);
  switch (body.action) {
    case "approveWages": {
      const settings = approvedSettings(body);
      if (!settings) throw new OnboardingError(400, "Kontrollera lönevillkoren och godkänn versionen.");
      return mutationData(await actor.db.from("employee_wage_versions").insert({
        ...settings, employee_id: actor.employeeId, approved_by: actor.userId,
      }).select("*").single());
    }
    case "setRemoteId": {
      if (typeof body.requested !== "boolean") throw new OnboardingError(400, "Ogiltigt val.");
      mutationData(await actor.db.rpc("employee_onboarding_remote_id", { p_employee: actor.employeeId, p_requested: body.requested }));
      return { saved: true };
    }
    case "setStatus": {
      await getProfile(actor);
      if (!employeeStatuses.includes(body.status as EmployeeStatus)) throw new OnboardingError(400, "Ogiltig personalstatus.");
      mutationData(await actor.db.rpc("employee_onboarding_set_status", {
        p_employee: actor.employeeId, p_actor: actor.userId, p_status: body.status,
      }));
      return { saved: true };
    }
    case "verifyIdentity": return verifyIdentity(actor, body);
    case "issueContract": return issueContract(actor, body);
    case "approveContract": return decideContract(actor, body, "approved");
    case "withdrawContract": return decideContract(actor, body, "withdrawn");
    case "recordMutualContractEnd": return decideContract(actor, body, "mutual_end");
    case "previewDocument": return previewDocument(actor, body.documentId);
    case "deleteDocument": return deleteDocument(actor, body.documentId);
    case "downloadContract": return getSignedContract(actor, body.contractId);
    default: throw new OnboardingError(400, "Ogiltig åtgärd.");
  }
}

export async function runRetention(request: Request) {
  const secret = request.method === "GET" ? process.env.CRON_SECRET : process.env.EMPLOYEE_ONBOARDING_RETENTION_SECRET;
  const token = request.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!secret || secret.length < 32 || !token) throw new OnboardingError(401, "Åtkomst nekad.");
  const expected = Buffer.from(secret);
  const actual = Buffer.from(token);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) throw new OnboardingError(401, "Åtkomst nekad.");
  const db = serviceClient();
  let processed = 0;
  for (let batchNumber = 0; batchNumber < 8; batchNumber++) {
    const batch = (queryData(await db.rpc("employee_onboarding_due_documents")) ?? []) as { employee_id: string; id: string }[];
    if (!(await purgeObjects(db, batch))) throw new OnboardingError(503, "Gallring kunde inte slutföras.");
    processed += batch.length;
    if (batch.length < 100) {
      queryData(await db.from("employee_onboarding_retention").upsert({ singleton: true, completed_at: new Date().toISOString() }));
      return { processed };
    }
  }
  throw new OnboardingError(503, "Ytterligare gallring behövs.");
}
