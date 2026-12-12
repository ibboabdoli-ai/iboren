export type BookingCount = "rooms" | "bathrooms";

const limits = { rooms: 20, bathrooms: 10 } as const;

export function bookingCountError(field: BookingCount, value: unknown, language: "sv" | "en") {
  const max = limits[field];
  if (typeof value === "string" && /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= max) return "";
  return language === "sv"
    ? `Ange antal ${field === "rooms" ? "rum" : "badrum"} som ett heltal mellan 1 och ${max}.`
    : `Enter a whole number from 1 to ${max} for ${field}.`;
}

// Older clients can send notes without structured counts.
export function submittedCountError(service: string, details: unknown, language: "sv" | "en") {
  if (service === "Fönsterputs" || service === "Window cleaning" || service === "Kontorsstädning" || service === "Office cleaning" || !details || typeof details !== "object") return "";
  const fields = details as Record<string, unknown>;
  for (const field of ["rooms", "bathrooms"] as const) {
    if (fields[field] === undefined || fields[field] === "") continue;
    const error = bookingCountError(field, fields[field], language);
    if (error) return error;
  }
  return "";
}
