export function isWindowCleaning(service: string) {
  return service === "Fönsterputs" || service === "Window cleaning";
}

export function windowCountError(value: unknown, language: "sv" | "en") {
  if (typeof value === "string" && /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 200) return "";
  return language === "sv"
    ? "Ange antal fönster som ett heltal mellan 1 och 200."
    : "Enter a whole number from 1 to 200 for windows.";
}

// Validate the structured values before defaults or summary text can replace them.
export function submittedWindowError(service: string, details: unknown, language: "sv" | "en") {
  if (!isWindowCleaning(service)) return "";
  const fields = details && typeof details === "object" && !Array.isArray(details)
    ? details as Record<string, unknown> : {};
  const countError = windowCountError(fields.windows, language);
  if (countError) return countError;
  if (!["Båda sidor", "Endast insida", "Endast utsida", "Both sides", "Inside only", "Outside only"].includes(String(fields.windowSide))) {
    return language === "sv" ? "Välj vilka sidor av fönstren som ska putsas." : "Choose which sides of the windows to clean.";
  }
  if (!["Nej", "Liten", "Stor", "No", "Small", "Large"].includes(String(fields.balconyGlass))) {
    return language === "sv" ? "Välj om inglasad balkong ska ingå." : "Choose whether balcony glass is included.";
  }
  return "";
}
