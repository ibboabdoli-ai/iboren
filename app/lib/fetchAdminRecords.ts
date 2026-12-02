type ListName = "bookings" | "requests";
type Cursor = { time: string | null; id: string };

export async function fetchAdminRecords<T>(list: ListName, token: string, query: string, signal: AbortSignal) {
  const endpoint = list === "bookings" ? "/api/admin/bookings" : "/api/admin/public-requests";
  const records: T[] = [];
  let cursor: Cursor | null = null;
  let rawCount: number | null = null;
  let duplicateCount = 0;
  do {
    const response: Response = await fetch(endpoint, {
      method: query ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token, ...(query && { "Content-Type": "application/json" }) },
      ...(query && { body: JSON.stringify({ query, cursor }) }),
      cache: "no-store", signal
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.message || "Kunde inte hämta sökresultat.");
    records.push(...data[list]);
    if (!query) {
      rawCount = data.rawCount ?? null;
      duplicateCount = data.duplicateCount ?? 0;
    }
    cursor = query ? data.nextCursor : null;
  } while (cursor);
  return { records, rawCount, duplicateCount };
}
