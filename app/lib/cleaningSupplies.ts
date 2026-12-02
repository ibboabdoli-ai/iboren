export type SuppliesChoice = "customer" | "iboren";
type Locale = "sv" | "en";

// Shared build-time setting in whole SEK, including 25% VAT. Existing visit snapshots keep their recorded fee.
const configuredFee = process.env.NEXT_PUBLIC_CLEANING_SUPPLIES_FEE_SEK ?? "199";
if (!/^\d{1,5}$/.test(configuredFee)) throw new Error("Invalid NEXT_PUBLIC_CLEANING_SUPPLIES_FEE_SEK");
export const suppliesFeeSek = Number(configuredFee);

export function offersSupplies(service: string) {
  return ["hemstädning", "home cleaning"].includes(service.trim().toLowerCase());
}

export function isSuppliesChoice(value: unknown): value is SuppliesChoice {
  return value === "customer" || value === "iboren";
}

export function suppliesSelectionError(service: string, details: unknown, lang: Locale) {
  const value = details && typeof details === "object" && "supplies" in details ? details.supplies : undefined;
  if (offersSupplies(service) && !isSuppliesChoice(value)) {
    return lang === "sv" ? "Välj vem som tar med städmaterial och utrustning." : "Select who will provide cleaning supplies and equipment.";
  }
  if (!offersSupplies(service) && value !== undefined && value !== "") {
    return lang === "sv" ? "Materialvalet gäller endast hemstädning." : "The supplies option is only available for home cleaning.";
  }
  return "";
}

export const suppliesCopy = {
  sv: {
    title: "Städmaterial och utrustning", customer: "Jag har eget städmaterial", iboren: "Iboren tar med städmaterial",
    customerDetail: "Jag har dammsugare, mopp, hink och rengöringsmedel.", iborenDetail: "Vi tar med städmaterial och utrustning.",
    fee: "Materialavgift per besök", terms: "inkl. 25 % moms, utan RUT-avdrag", ppe: "Iboren ansvarar för skyddsutrustning och en säker arbetsmiljö.",
  },
  en: {
    title: "Cleaning supplies and equipment", customer: "I have my own cleaning supplies", iboren: "Iboren brings cleaning supplies",
    customerDetail: "I have a vacuum cleaner, mop, bucket and cleaning products.", iborenDetail: "We bring cleaning supplies and equipment.",
    fee: "Supplies fee per visit", terms: "incl. 25% VAT, outside RUT", ppe: "Iboren is responsible for protective equipment and safe working conditions.",
  },
} as const;

export function suppliesProvider(choice: SuppliesChoice, lang: Locale) {
  if (choice === "iboren") return "Iboren";
  return lang === "sv" ? "Kunden" : "Customer";
}

export function recordedSupplies(notes: string | null): SuppliesChoice | null {
  // Read only the first line of the generated property section before any free-text customer notes.
  const snapshot = (notes ?? "").split(/^--- (?:Kundens önskemål|Customer notes) ---\r?$/im, 1)[0];
  const provider = snapshot.match(/^--- (?:Objekt & detaljer|Property & details) ---\r?\n(?:Städmaterial och utrustning|Cleaning supplies and equipment): (Iboren|Kunden|Customer)\r?$/m)?.[1];
  return provider === "Iboren" ? "iboren" : provider ? "customer" : null;
}
