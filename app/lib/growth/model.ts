import { companyDefaults, keywordTargets, platforms, statuses } from './catalog.ts';

export const maxImportBytes = 180000;
export type Scope = { engine: 'google' | 'bing'; start: string; end: string; country: 'all' | 'swe'; device: 'all' | 'desktop' | 'mobile' | 'tablet'; searchType: 'web' };
export type QueryMetric = { query: string; clicks: number | null; impressions: number | null; position: number | null };
export type SearchReport = Scope & { property: 'iboren.se'; source: string; importedAt?: string; rows: QueryMetric[]; exportedRows: number; totals: { clicks: number; impressions: number; ctr: number | null; position: number | null } | null };
export type Document = { kind: string; key: string; value: Record<string, unknown>; revision: number; updated_at: string };
function fail(message: string): never { throw new Error(message); }
function record(v: unknown): Record<string, unknown> { return v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : fail('Ogiltigt objekt.'); }
function text(v: unknown, max = 1000, nullable = false): string | null {
  if ((v === null || v === '') && nullable) return null;
  if (typeof v !== 'string' || v.trim().length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)) fail('Ogiltig eller för lång text.');
  return v.trim();
}
export function safeUrl(v: unknown): string | null {
  if (v === null || v === '') return null;
  const s = text(v, 1200)!;
  let url: URL; try { url = new URL(s); } catch { return fail('Använd en fullständig https-adress.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !url.hostname.includes('.') || /^(localhost|127\.|0\.|192\.168\.|10\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname)) fail('Endast offentlig https-länk utan inloggningsuppgifter.');
  if (/[?&](token|key|secret|code|email|phone|address)=/i.test(s)) fail('Länken får inte innehålla hemligheter eller personuppgifter.');
  return url.href;
}
export function parseCsv(csv: unknown): string[][] {
  if (typeof csv !== 'string' || new TextEncoder().encode(csv).length > maxImportBytes) fail('CSV får vara högst 180 kB.');
  const source = csv.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false, closed = false;
  for (let i = 0; i <= source.length; i++) {
    const c = source[i] ?? '\n';
    if (quoted) { if (c === '"') { if (source[i + 1] === '"') { cell += '"'; i++; } else { quoted = false; closed = true; } } else if (i === source.length) fail('CSV har ett oavslutat citattecken.'); else cell += c; }
    else if (c === '"') { if (cell || closed) fail('Ogiltigt citattecken i CSV.'); quoted = true; }
    else if (c === ',' || c === '\n') { row.push(cell.trim()); cell = ''; closed = false; if (c === '\n') { if (row.some(Boolean)) rows.push(row); row = []; } }
    else { if (closed && c !== '\r') fail('Ogiltigt tecken efter CSV-citat.'); if (c !== '\r') cell += c; }
    if (cell.length > 2000 || row.length > 12 || rows.length > 1001) fail('CSV överskrider gränsen: 1000 datarader, 12 kolumner, 2000 tecken per fält.');
  }
  if (rows.length < 2) fail('CSV saknar datarader.');
  if (rows.some(r => r.length !== rows[0].length)) fail('CSV-raderna har olika antal kolumner.');
  return rows;
}
function numeric(s: string, integer = false): number | null {
  if (s === '' || s === '-') return null;
  if (!/^\d+(?:\.\d+)?$/.test(s)) fail('Tal ska vara positiva med punkt som decimaltecken.');
  const n = Number(s); if (!Number.isFinite(n) || n > 1e10 || (integer && !Number.isInteger(n))) fail('Ogiltigt mätvärde.');
  return n;
}
function isoDate(v: unknown): string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || !Number.isFinite(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v) fail('Ogiltigt datum.');
  return v;
}
export function parseScope(raw: unknown): Scope {
  const s = record(raw); const start = isoDate(s.start), end = isoDate(s.end);
  if ((Date.parse(end) - Date.parse(start)) / 86400000 !== 27 || end >= new Date().toISOString().slice(0, 10)) fail('Välj 28 avslutade kalenderdagar.');
  if ((s.engine !== 'google' && s.engine !== 'bing') || !['all', 'swe'].includes(String(s.country)) || !['all', 'desktop', 'mobile', 'tablet'].includes(String(s.device)) || s.searchType !== 'web') fail('Ogiltiga sökfilter.');
  return { engine: s.engine, start, end, country: s.country as Scope['country'], device: s.device as Scope['device'], searchType: 'web' };
}
export const queryHeaders = {
  google: ['Top queries', 'Clicks', 'Impressions', 'CTR', 'Position'],
  bing: ['Query', 'Clicks', 'Impressions', 'CTR', 'Position'],
} as const;

export function parseSearchImport(raw: unknown): SearchReport {
  const input = record(raw), scope = parseScope(input.scope);
  const csv = parseCsv(input.csv), header = csv.shift()!;
  const expected = queryHeaders[scope.engine];
  if (header.length !== expected.length || header.some((column, i) => column !== expected[i])) {
    const source = scope.engine === 'google' ? 'Google Search Console (Queries.csv)' : 'Bing Webmaster (mall)';
    fail(`Kontrollera vald källa. För ${source} krävs rubriken ${expected.join(',')}.`);
  }
  const seen = new Set<string>(); const matched = new Map<string, QueryMetric>();
  for (const row of csv) {
    const query = row[0].normalize('NFC').toLowerCase();
    if (seen.has(query)) fail('Dubbla sökfrågor i filen. Exportera utan siduppdelning.'); seen.add(query);
    const clicks = numeric(row[1], true), impressions = numeric(row[2], true), position = numeric(row[4]);
    if (clicks !== null && impressions !== null && clicks > impressions) fail('Klick kan inte överstiga visningar.');
    if (position !== null && (position < 1 || position > 1000)) fail('Position måste vara mellan 1 och 1000.');
    // Drop every non-target query; no raw CSV, names or arbitrary query text is stored.
    if (keywordTargets.some(([q]) => q === query)) matched.set(query, { query, clicks, impressions, position: impressions ? position : null });
  }
  let totals: SearchReport['totals'] = null;
  if (input.chartCsv) {
    const chart = parseCsv(input.chartCsv); if (chart.shift()!.join(',') !== 'Date,Clicks,Impressions,CTR,Position') fail('Diagramfilen behöver kolumnerna Date,Clicks,Impressions,CTR,Position.');
    const days = new Set<string>(); let clicks = 0, impressions = 0, weighted = 0, missingPosition = false;
    for (const [d, c, im, , pos] of chart) {
      const date = isoDate(d); if (date < scope.start || date > scope.end || days.has(date)) fail('Diagramdatum matchar inte perioden eller innehåller dubbletter.'); days.add(date);
      const cn = numeric(c, true), n = numeric(im, true), position = numeric(pos);
      if (cn === null || n === null || cn > n || (position !== null && (position < (n ? 1 : 0) || position > 1000))) fail('Diagrammet saknar giltiga totalsiffror.');
      clicks += cn; impressions += n; if (n && position === null) missingPosition = true; weighted += n * (position ?? 0);
    }
    if (days.size !== 28) fail('Diagrammet måste innehålla alla 28 dagar.');
    totals = { clicks, impressions, ctr: impressions ? clicks / impressions * 100 : null, position: impressions && !missingPosition ? weighted / impressions : null };
  }
  return { ...scope, property: 'iboren.se', source: scope.engine === 'google' ? 'Google Search Console CSV' : 'Bing Webmaster CSV (normaliserad mall)', exportedRows: csv.length, totals,
    rows: keywordTargets.map(([query]) => matched.get(query) ?? { query, clicks: null, impressions: null, position: null }) };
}
export function reportKey(report: Scope) { return [report.engine, report.start, report.end, report.country, report.device, report.searchType].join(':'); }
export function topTen(report: SearchReport | null) {
  if (!report) return { count: null, measured: 0, unknown: keywordTargets.length };
  const rows = report.rows.filter(r => r.impressions !== null && r.impressions > 0 && r.position !== null);
  return { count: rows.filter(r => r.position! >= 1 && r.position! <= 10).length, measured: rows.length, unknown: keywordTargets.length - rows.length };
}
export function comparable(a: SearchReport, b: SearchReport) {
  return a.engine === b.engine && a.country === b.country && a.device === b.device && a.searchType === b.searchType && Date.parse(a.start) - Date.parse(b.end) === 86400000;
}
export function cleanCompany(raw: unknown) {
  const v = record(raw);
  if (v.hideHomeAddress !== true) fail('Hemadress får inte publiceras i denna pilot.');
  if (!Array.isArray(v.imageUrls) || v.imageUrls.length > 8) fail('Högst åtta bildlänkar.');
  return { displayName: text(v.displayName, 100), legalName: text(v.legalName, 150, true), publicPhone: text(v.publicPhone, 40), publicEmail: text(v.publicEmail, 160), website: safeUrl(v.website),
    descriptionSv: text(v.descriptionSv, 1500), descriptionEn: text(v.descriptionEn, 1500), hours: text(v.hours, 500, true), serviceArea: text(v.serviceArea, 250),
    logoUrl: safeUrl(v.logoUrl), imageUrls: v.imageUrls.map(safeUrl).filter(Boolean), hideHomeAddress: true, evidence: text(v.evidence, 1500) };
}
export function cleanPlatform(raw: unknown) {
  const v = record(raw);
  if (!statuses.includes(v.status as typeof statuses[number])) fail('Ogiltig plattformsstatus.');
  if (![true, false, null].includes(v.public as boolean | null)) fail('Publik status måste vara ja, nej eller okänd.');
  if (!['unknown', 'existing read-only', 'manual access', 'approval required'].includes(String(v.permission))) fail('Ogiltig behörighet.');
  const checkedAt = isoDate(v.checkedAt); if (checkedAt > new Date().toISOString().slice(0,10)) fail('Kontrolldatum ligger i framtiden.');
  const evidence = text(v.evidence, 2000), profileUrl = safeUrl(v.profileUrl);
  if (!evidence || ((v.public === true || v.status === 'verified') && !profileUrl)) fail('Verifierad/publik profil behöver länk och kontrollbevis.');
  return { status: v.status, public: v.public, permission: v.permission, profileUrl, evidence, evidenceUrl: safeUrl(v.evidenceUrl), checkedAt, nextStep: text(v.nextStep, 1000), syncEnabled: false };
}
export function prepareChange(raw: unknown) {
  const v = record(raw); const kind = String(v.kind), key = String(v.key ?? '');
  let value: Record<string, unknown>;
  if (kind === 'company' && key === 'iboren') value = cleanCompany(v.value);
  else if (kind === 'platform' && platforms.some(p => p.id === key)) value = cleanPlatform(v.value);
  else if (kind === 'search') { const report = parseSearchImport(v.value); return { kind, key: reportKey(report), value: report as unknown as Record<string, unknown> }; }
  else if (kind === 'draft' && platforms.some(p => p.id === key)) { const d = record(v.value); value = { text: text(d.text, 2000), purpose: 'Review reply draft only; not sent', approved: false }; }
  else return fail('Okänd ändring.');
  return { kind, key, value };
}
export const unknownPlatform = { status: 'unknown', public: null, permission: 'unknown', profileUrl: null, evidence: 'Kontostatus ej kontrollerad.', evidenceUrl: null, checkedAt: null, nextStep: null, syncEnabled: false };
export function panelState(documents: Document[]) {
  return { company: documents.find(d => d.kind === 'company')?.value ?? companyDefaults,
    platforms: platforms.map(p => ({ ...p, state: { ...unknownPlatform, ...documents.find(d => d.kind === 'platform' && d.key === p.id)?.value } })),
    reports: documents.filter(d => d.kind === 'search').map(d => ({ ...d.value, importedAt: d.updated_at } as unknown as SearchReport)), documents };
}
export function profileCounts(entries: ReturnType<typeof panelState>['platforms']) {
  const channels = entries.filter(p => p.route !== 'measurement');
  const profiles = channels.filter(p => p.state.public === true);
  return {
    channels: channels.length,
    publicProfiles: profiles.length,
    verified: profiles.filter(p => p.state.status === 'verified').length,
  };
}
export function trackingLink(platform: string, path: string) {
  if (!platforms.some(p => p.id === platform) || !keywordTargets.some(([, p]) => p === path)) fail('Välj en plattform och befintlig sida.');
  const url = new URL(path, 'https://iboren.se'); url.searchParams.set('utm_source', platform); url.searchParams.set('utm_medium', 'organic_profile'); url.searchParams.set('utm_campaign', 'local_services'); return url.href;
}
