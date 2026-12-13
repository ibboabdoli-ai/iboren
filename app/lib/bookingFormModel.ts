import { offersSupplies, isSuppliesChoice, suppliesCopy, suppliesProvider } from "./cleaningSupplies";
import { isWindowCleaning } from "./windowCleaningRequest";
import {
  allowsBalconyGlass,
  estimatePrice,
  formatSek,
  normalizePricingAddOn,
  normalizePricingFrequency,
  normalizePricingService,
  normalizePricingYesNo,
  type PricingAccess,
  type PricingAddOn,
  type PricingBalconyGlass,
  type PricingCondition,
  type PricingEstimateInput,
  type PricingFurnished,
  type PricingWindowSide
} from "./pricingCalculator";

export type BookingFormLanguage = "sv" | "en";

export type BookingFormDraft = {
  supplies: string;
  service: string;
  customerType: string;
  rutRequested: boolean;
  area: string;
  postalCode: string;
  address: string;
  size: string;
  propertyType: string;
  rooms: string;
  bathrooms: string;
  officeVisits: string;
  officeToilets: string;
  kitchen: string;
  furnished: string;
  pets: string;
  floor: string;
  elevator: string;
  parking: string;
  condition: string;
  access: string;
  shortNotice: string;
  weekend: string;
  extras: string[];
  windows: string;
  windowSide: string;
  balconyGlass: string;
  frequency: string;
  date: string;
  timeWindow: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  website: string;
};

export type BookingFormVisibility = {
  isOffice: boolean;
  isWindow: boolean;
  showMoveFields: boolean;
  showWindowFields: boolean;
  showBalconyFields: boolean;
  showAddOns: boolean;
  rutEligible: boolean;
};

export type BookingFormSummaryLabels = {
  service: string;
  customerType: string;
  rut: string;
  area: string;
  postalCode: string;
  address: string;
  size: string;
  propertyType: string;
  rooms: string;
  bathrooms: string;
  officeVisits: string;
  officeToilets: string;
  kitchen: string;
  furnished: string;
  pets: string;
  floor: string;
  elevator: string;
  parking: string;
  condition: string;
  access: string;
  shortNotice: string;
  weekend: string;
  extras: string;
  windows: string;
  windowSide: string;
  balconyGlass: string;
  beforeRut: string;
  afterRut: string;
  dateSurcharge: string;
  singleVisitSurcharge: string;
  estimatedTime: string;
  yes: string;
  no: string;
  notFilled: string;
  noSelection: string;
};

export const bookingFormSummaryLabels: Record<BookingFormLanguage, BookingFormSummaryLabels> = {
  sv: {
    service: "Tjänst",
    customerType: "Kundtyp",
    rut: "RUT-avdrag",
    area: "Område / stad",
    postalCode: "Postnummer",
    address: "Adress",
    size: "Storlek kvm",
    propertyType: "Typ av objekt",
    rooms: "Antal rum",
    bathrooms: "Antal badrum",
    officeVisits: "Besök per vecka",
    officeToilets: "Antal toaletter",
    kitchen: "Kök/pentry",
    furnished: "Möblering",
    pets: "Husdjur",
    floor: "Våning",
    elevator: "Hiss",
    parking: "Parkering",
    condition: "Skick",
    access: "Åtkomst",
    shortNotice: "Kort varsel",
    weekend: "Helg/kväll",
    extras: "Extra tjänster",
    windows: "Antal fönster",
    windowSide: "Fönsterputs",
    balconyGlass: "Inglasad balkong",
    beforeRut: "Före RUT",
    afterRut: "Efter RUT",
    singleVisitSurcharge: "Tillägg för ett besök på valt datum",
    dateSurcharge: "Tillägg för valt datum",
    estimatedTime: "Uppskattad tid",
    yes: "Ja",
    no: "Nej",
    notFilled: "Ej ifyllt",
    noSelection: "Inga valda"
  },
  en: {
    service: "Service",
    customerType: "Customer type",
    rut: "RUT deduction",
    area: "Area / city",
    postalCode: "Postal code",
    address: "Address",
    size: "Size sqm",
    propertyType: "Property type",
    rooms: "Rooms",
    bathrooms: "Bathrooms",
    officeVisits: "Visits per week",
    officeToilets: "Number of toilets",
    kitchen: "Kitchen/pantry",
    furnished: "Furnishing",
    pets: "Pets",
    floor: "Floor",
    elevator: "Elevator",
    parking: "Parking",
    condition: "Condition",
    access: "Access",
    shortNotice: "Short notice",
    weekend: "Weekend/evening",
    extras: "Extra services",
    windows: "Number of windows",
    windowSide: "Window cleaning",
    balconyGlass: "Balcony glass",
    beforeRut: "Before RUT",
    afterRut: "After RUT",
    singleVisitSurcharge: "Surcharge for one visit on the selected date",
    dateSurcharge: "Surcharge for selected date",
    estimatedTime: "Estimated time",
    yes: "Yes",
    no: "No",
    notFilled: "Not filled in",
    noSelection: "None selected"
  }
};

export function createBookingFormDraft(language: BookingFormLanguage): BookingFormDraft {
  return {
    supplies: "",
    service: language === "sv" ? "Hemstädning" : "Home cleaning",
    customerType: language === "sv" ? "Privatperson" : "Private customer",
    rutRequested: true,
    area: "Södertälje",
    postalCode: "151 46",
    address: "",
    size: "",
    propertyType: language === "sv" ? "Lägenhet" : "Apartment",
    rooms: "",
    bathrooms: "",
    officeVisits: "",
    officeToilets: "",
    kitchen: language === "sv" ? "Nej" : "No",
    furnished: language === "sv" ? "Tom bostad" : "Empty home",
    pets: language === "sv" ? "Nej" : "No",
    floor: "0",
    elevator: language === "sv" ? "Ja" : "Yes",
    parking: language === "sv" ? "Ja" : "Yes",
    condition: "Normal",
    access: "Normal",
    shortNotice: language === "sv" ? "Nej" : "No",
    weekend: language === "sv" ? "Nej" : "No",
    extras: [],
    windows: "8",
    windowSide: language === "sv" ? "Båda sidor" : "Both sides",
    balconyGlass: language === "sv" ? "Nej" : "No",
    frequency: language === "sv" ? "Engång" : "One-time",
    date: "",
    timeWindow: language === "sv" ? "Flexibel" : "Flexible",
    name: "",
    email: "",
    phone: "",
    notes: "",
    website: ""
  };
}

export function parseBookingNumber(value: string, fallback: number) {
  const parsed = Number.parseInt(value.replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function isBusinessCustomer(draft: BookingFormDraft) {
  return draft.customerType === "Företag" || draft.customerType === "Company";
}

export function isOfficeBooking(draft: BookingFormDraft) {
  return draft.service === "Kontorsstädning" || draft.service === "Office cleaning" || isBusinessCustomer(draft);
}

export function normalizeBookingAddOns(extras: string[]): PricingAddOn[] {
  return extras.map(normalizePricingAddOn).filter(Boolean) as PricingAddOn[];
}

export function bookingFormVisibility(draft: BookingFormDraft): BookingFormVisibility {
  const normalizedService = normalizePricingService(draft.service);
  const normalizedAddOns = normalizeBookingAddOns(draft.extras);
  const isOffice = normalizedService === "Kontorsstädning";
  return {
    isOffice,
    isWindow: isWindowCleaning(draft.service),
    showMoveFields: normalizedService === "Flyttstädning",
    showWindowFields: normalizedService === "Fönsterputs" || normalizedAddOns.includes("Fönsterputs"),
    showBalconyFields: allowsBalconyGlass(normalizedService, normalizedAddOns),
    showAddOns: !isOffice,
    rutEligible: !isOfficeBooking(draft) && !isOffice
  };
}

export function normalizeBookingCondition(value: string): PricingCondition {
  if (value === "Dirty") return "Smutsigt";
  if (value === "Very dirty") return "Mycket smutsigt";
  if (value === "Smutsigt" || value === "Mycket smutsigt") return value;
  return "Normal";
}

export function normalizeBookingAccess(value: string): PricingAccess {
  if (value === "Difficult access" || value === "Svår åtkomst") return "Svår åtkomst";
  return "Normal";
}

export function normalizeBookingFurnished(value: string): PricingFurnished {
  if (value === "Furnished" || value === "Möblerad") return "Möblerad";
  return "Tom bostad";
}

export function normalizeBookingWindowSide(value: string): PricingWindowSide {
  if (value === "Inside only" || value === "Endast insida") return "Endast insida";
  if (value === "Outside only" || value === "Endast utsida") return "Endast utsida";
  return "Båda sidor";
}

export function normalizeBookingBalconyGlass(value: string): PricingBalconyGlass {
  if (value === "Small" || value === "Liten") return "Liten";
  if (value === "Large" || value === "Stor") return "Stor";
  return "Nej";
}

export function buildBookingPricingInput(draft: BookingFormDraft): PricingEstimateInput {
  const service = normalizePricingService(draft.service);
  const visibility = bookingFormVisibility(draft);
  return {
    service,
    supplies: offersSupplies(draft.service) && isSuppliesChoice(draft.supplies) ? draft.supplies : undefined,
    sqm: visibility.isWindow ? 0 : parseBookingNumber(draft.size, 0),
    frequency: normalizePricingFrequency(draft.frequency),
    bathrooms: visibility.isWindow ? 0 : parseBookingNumber(draft.bathrooms, 1),
    rooms: visibility.isWindow ? 0 : parseBookingNumber(draft.rooms, 3),
    windows: parseBookingNumber(draft.windows, Math.max(8, Math.round(parseBookingNumber(draft.size, 75) / 10))),
    officeVisits: parseBookingNumber(draft.officeVisits, 1),
    officeToilets: draft.officeToilets && Number(draft.officeToilets) === 0 ? 0 : parseBookingNumber(draft.officeToilets, parseBookingNumber(draft.bathrooms, 1)),
    condition: normalizeBookingCondition(draft.condition),
    furnished: normalizeBookingFurnished(draft.furnished),
    pets: visibility.isWindow ? "Nej" : normalizePricingYesNo(draft.pets),
    floor: parseBookingNumber(draft.floor, 0),
    elevator: normalizePricingYesNo(draft.elevator),
    parking: normalizePricingYesNo(draft.parking),
    access: normalizeBookingAccess(draft.access),
    shortNotice: normalizePricingYesNo(draft.shortNotice),
    weekend: normalizePricingYesNo(draft.weekend),
    date: draft.date,
    windowSide: normalizeBookingWindowSide(draft.windowSide),
    balconyGlass: visibility.showBalconyFields ? normalizeBookingBalconyGlass(draft.balconyGlass) : "Nej",
    kitchen: normalizePricingYesNo(draft.kitchen),
    selectedAddOns: visibility.showAddOns ? normalizeBookingAddOns(draft.extras).filter((item) => service !== "Fönsterputs" || item !== "Fönsterputs") : [],
    useRut: draft.rutRequested && visibility.rutEligible
  };
}

export function formatBookingHours(hours: number | undefined, language: BookingFormLanguage, monthly?: boolean) {
  if (!hours) return language === "sv" ? "Kontrolleras" : "Manual check";
  const rounded = Math.round(hours * 10) / 10;
  const value = language === "sv" ? String(rounded).replace(".", ",") : String(rounded);
  if (monthly) return `${value} ${language === "sv" ? "tim/besök" : "h/visit"}`;
  return `${value} ${language === "sv" ? "tim" : "h"}`;
}

function displayValue(value: string, labels: BookingFormSummaryLabels) {
  return value && value.trim() ? value.replace(/[\r\n]+/g, " ") : labels.notFilled;
}

export function buildBookingSummary(draft: BookingFormDraft, language: BookingFormLanguage) {
  const labels = bookingFormSummaryLabels[language];
  const pricingInput = buildBookingPricingInput(draft);
  const visibility = bookingFormVisibility(draft);
  const estimate = estimatePrice(pricingInput);
  const lines = [
    `${labels.service}: ${displayValue(draft.service, labels)}`,
    `${labels.customerType}: ${displayValue(draft.customerType, labels)}`,
    `${labels.rut}: ${draft.rutRequested ? labels.yes : labels.no}`,
    `${labels.area}: ${displayValue(draft.area, labels)}`,
    `${labels.postalCode}: ${displayValue(draft.postalCode, labels)}`,
    `${labels.address}: ${displayValue(draft.address, labels)}`,
    visibility.isWindow ? "" : `${labels.size}: ${displayValue(draft.size, labels)}`,
    language === "sv" ? "--- Objekt & detaljer ---" : "--- Property & details ---",
    pricingInput.supplies ? `${suppliesCopy[language].title}: ${suppliesProvider(pricingInput.supplies, language)}` : "",
    `${labels.propertyType}: ${displayValue(draft.propertyType, labels)}`,
    visibility.isOffice ? `${labels.officeVisits}: ${pricingInput.officeVisits}` : visibility.isWindow ? "" : `${labels.rooms}: ${displayValue(draft.rooms, labels)}`,
    visibility.isOffice ? `${labels.officeToilets}: ${pricingInput.officeToilets}` : visibility.isWindow ? "" : `${labels.bathrooms}: ${displayValue(draft.bathrooms, labels)}`,
    visibility.isOffice ? `${labels.kitchen}: ${displayValue(draft.kitchen, labels)}` : "",
    visibility.showMoveFields ? `${labels.furnished}: ${displayValue(draft.furnished, labels)}` : "",
    visibility.isWindow ? "" : `${labels.pets}: ${displayValue(draft.pets, labels)}`,
    `${labels.floor}: ${displayValue(draft.floor, labels)}`,
    `${labels.elevator}: ${displayValue(draft.elevator, labels)}`,
    `${labels.parking}: ${displayValue(draft.parking, labels)}`,
    `${labels.condition}: ${displayValue(draft.condition, labels)}`,
    `${labels.access}: ${displayValue(draft.access, labels)}`,
    `${labels.shortNotice}: ${displayValue(draft.shortNotice, labels)}`,
    `${labels.weekend}: ${displayValue(draft.weekend, labels)}`,
    `${labels.extras}: ${draft.extras.length ? draft.extras.join(", ") : labels.noSelection}`,
    visibility.showWindowFields ? `${labels.windows}: ${displayValue(draft.windows, labels)}` : "",
    visibility.showWindowFields ? `${labels.windowSide}: ${displayValue(draft.windowSide, labels)}` : "",
    visibility.showBalconyFields ? `${labels.balconyGlass}: ${displayValue(draft.balconyGlass, labels)}` : "",
    "",
    language === "sv" ? "--- Prisindikation ---" : "--- Price indication ---",
    pricingInput.supplies ? `${suppliesCopy[language].fee}: ${formatSek(estimate.suppliesFee)} (${suppliesCopy[language].terms})` : "",
    `${labels.beforeRut}: ${formatSek(estimate.beforeRut)}`,
    `${labels.afterRut}: ${formatSek(estimate.afterRut)}`,
    estimate.dateSurchargePercent ? `${estimate.monthly ? labels.singleVisitSurcharge : labels.dateSurcharge}: +${estimate.dateSurchargePercent} %` : "",
    `${labels.estimatedTime}: ${formatBookingHours(estimate.hours, language, estimate.monthly)}`,
    "",
    language === "sv" ? "--- Kundens önskemål ---" : "--- Customer notes ---",
    draft.notes || "-"
  ].filter((line) => line !== "");

  return { lines, text: lines.join("\n"), pricingInput, estimate };
}

const bookingDetailFields = [
  "supplies", "postalCode", "propertyType", "rooms", "bathrooms", "officeVisits", "officeToilets", "kitchen", "furnished",
  "pets", "floor", "elevator", "parking", "condition", "access", "shortNotice", "weekend", "windows",
  "windowSide", "balconyGlass"
] as const satisfies readonly (keyof BookingFormDraft)[];

export function bookingDetailsForSubmission(draft: BookingFormDraft) {
  const visibility = bookingFormVisibility(draft);
  return {
    ...Object.fromEntries(bookingDetailFields
      .filter((field) => !visibility.isWindow || !["rooms", "bathrooms", "pets"].includes(field))
      .map((field) => [field, draft[field]])),
    balconyGlass: visibility.showBalconyFields ? draft.balconyGlass : "",
    extras: draft.extras,
    notes: draft.notes
  };
}

type SubmittedBooking = Pick<BookingFormDraft, "service" | "customerType" | "rutRequested" | "area" | "address" | "size" | "frequency" | "date" | "notes">;

export function buildSubmittedBookingNotes(booking: SubmittedBooking, details: unknown, language: BookingFormLanguage) {
  if (!details || typeof details !== "object" || Array.isArray(details)) return booking.notes;

  const submitted = details as Record<string, unknown>;
  const draft: BookingFormDraft = { ...createBookingFormDraft(language), ...booking };
  for (const field of bookingDetailFields) {
    const value = submitted[field];
    if (typeof value === "string") draft[field] = value.replace(/[<>]/g, "").replace(/[\r\n]/g, " ").slice(0, 200);
  }
  draft.extras = Array.isArray(submitted.extras)
    ? submitted.extras.filter((item): item is string => typeof item === "string" && Boolean(normalizePricingAddOn(item))).slice(0, 12)
    : [];
  draft.notes = typeof submitted.notes === "string" ? submitted.notes.replace(/[<>]/g, "").trim().slice(0, 3000) : "";

  return buildBookingSummary(draft, language).text;
}

export function applyBookingServiceSideEffects(draft: BookingFormDraft, language: BookingFormLanguage): BookingFormDraft {
  const service = normalizePricingService(draft.service);
  if (service !== "Kontorsstädning") return draft;
  return {
    ...draft,
    customerType: language === "sv" ? "Företag" : "Company",
    rutRequested: false,
    propertyType: language === "sv" ? "Kontor" : "Office"
  };
}
