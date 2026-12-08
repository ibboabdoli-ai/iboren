import { NextResponse } from 'next/server';
import { getReviewAdminClient } from '../../../lib/reviews';
import { verifyGrowthAdmin } from '../../../lib/growth/access';
import { panelState, prepareChange, parseScope, type Document } from '../../../lib/growth/model';
import { checkPersistentRateLimit } from '../../../lib/rateLimit';
import { createHash } from 'node:crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });
let cache: { expires: number; data: unknown } | null = null;
async function authorize(request: Request) {
  const client = getReviewAdminClient();
  const access = await verifyGrowthAdmin(client, request.headers.get('authorization'));
  if (access.status !== 200 || !client) return { response: json({ ok: false, message: access.status === 503 ? 'Adminmiljön saknas.' : 'Aktiv admininloggning krävs.' }, access.status) };
  const limit = await checkPersistentRateLimit({ supabase: client, route: 'admin-growth', keyParts: [access.userId], limit: 60, windowMs: 60000, failClosedInProduction: true });
  if (!limit.allowed) return { response: json({ ok: false, message: 'För många försök. Vänta en minut.' }, 429) };
  return { client, userId: access.userId! };
}
export async function GET(request: Request) {
  const auth = await authorize(request); if (auth.response) return auth.response;
  if (cache && cache.expires > Date.now()) return json(cache.data);
  const [docs, history] = await Promise.all([
    auth.client.from('growth_documents').select('kind,key,value,revision,updated_at').order('updated_at', { ascending: false }).limit(200),
    auth.client.from('growth_history').select('kind,key,revision,created_at,before_value,after_value').order('id', { ascending: false }).limit(20),
  ]);
  if (docs.error || history.error) return json({ ok: false, message: 'Panelens datalager är inte tillgängligt. Inga bokningar har ändrats.' }, 503);
  const state = panelState(docs.data as Document[]);
  const latest = [...state.reports].sort((a,b) => b.end.localeCompare(a.end))[0];
  const end = latest?.end ?? new Date(Date.now() - 2*86400000).toISOString().slice(0,10);
  const start = latest?.start ?? new Date(Date.parse(end)-27*86400000).toISOString().slice(0,10);
  const previousEnd = new Date(Date.parse(start)-86400000).toISOString().slice(0,10);
  const previousStart = new Date(Date.parse(start)-28*86400000).toISOString().slice(0,10);
  const [funnel, previousFunnel] = await Promise.all([
    auth.client.rpc('growth_funnel', { p_start: start, p_end: end }),
    auth.client.rpc('growth_funnel', { p_start: previousStart, p_end: previousEnd }),
  ]);
  const data = { ok: true, ...state, history: history.data, funnel: funnel.error ? null : funnel.data, previousFunnel: previousFunnel.error ? null : previousFunnel.data, checkedAt: new Date().toISOString(), cacheSeconds: 60 };
  cache = { data, expires: Date.now()+60000 }; return json(data);
}
async function readBounded(request: Request) {
  if (Number(request.headers.get('content-length')) > 400000) throw new Error('För stor begäran.');
  const reader = request.body?.getReader(); if (!reader) throw new Error('Tom begäran.');
  let bytes = 0; const chunks: Uint8Array[] = [];
  while (true) { const {done,value} = await reader.read(); if (done) break; bytes += value.byteLength; if (bytes > 400000) { await reader.cancel(); throw new Error('För stor begäran.'); } chunks.push(value); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export async function POST(request: Request) {
  const auth = await authorize(request); if (auth.response) return auth.response;
  if (!request.headers.get('content-type')?.includes('application/json')) return json({ ok: false, message: 'JSON krävs.' }, 415);
  try {
    const body = await readBounded(request);
    const change = prepareChange(body);
    if (change.kind === 'search') parseScope(change.value);
    const current = await auth.client.from('growth_documents').select('value,revision').eq('kind',change.kind).eq('key',change.key).maybeSingle();
    if (current.error) return json({ ok:false, message:'Datalagret är inte tillgängligt.' },503);
    const digest = createHash('sha256').update(JSON.stringify(change)).digest('hex');
    const revision = current.data?.revision ?? 0;
    if (body.preview !== false) return json({ ok: true, change, before: current.data?.value ?? null, revision, digest });
    if (body.digest !== digest || body.revision !== revision) return json({ ok:false,message:'Underlaget har ändrats. Förhandsgranska igen.' },409);
    const saved = await auth.client.rpc('save_growth_document', { p_actor: auth.userId, p_kind: change.kind, p_key: change.key, p_value: change.value, p_revision: revision });
    if (saved.error) return json({ ok: false, message: saved.error.code === '54000' ? 'Gränsen för lagring eller 20 ändringar per timme har nåtts.' : 'Ändringen kunde inte sparas. Läs in och förhandsgranska igen.' }, saved.error.code === '54000' ? 429 : 409);
    cache = null; return json({ ok:true,...saved.data });
  } catch (error) { return json({ ok: false, message: error instanceof Error ? error.message.slice(0,200) : 'Ogiltigt underlag.' },400); }
}
