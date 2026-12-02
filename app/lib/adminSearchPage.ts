export const adminSearchPageSize = 200;

export async function searchArguments(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.query !== "string" || !body.query.trim() || body.query.length > 500) return null;
  const cursor = body.cursor;
  const validTime = cursor?.time === null || (typeof cursor?.time === "string" && Number.isFinite(Date.parse(cursor.time)));
  if (cursor != null && (!validTime ||
    typeof cursor.id !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(cursor.id))) return null;
  return { term: body.query.trim(), before_time: cursor?.time ?? null, before_id: cursor?.id ?? null };
}

export function searchPage<T extends { created_at: string | null; id: string }>(rows: T[]) {
  const page = rows.slice(0, adminSearchPageSize);
  const last = page[page.length - 1];
  return { page, nextCursor: rows.length > page.length ? { time: last.created_at, id: last.id } : null };
}
