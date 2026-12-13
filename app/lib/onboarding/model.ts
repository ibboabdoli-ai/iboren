export const identityBucket = "employee-onboarding-id";
export const maxIdentityBytes = 5 * 1024 * 1024;
export const identityMimeTypes = ["image/jpeg", "image/png", "application/pdf"] as const;
export const employeeStatuses = ["onboarding", "active", "inactive"] as const;

export type IdentityMime = typeof identityMimeTypes[number];
export type IdentitySide = "front" | "back";
export type EmployeeStatus = typeof employeeStatuses[number];
export type IdentityMethod = "in_person" | "document";

export type EmployeeProfile = {
  legalName: string;
  personalNumber: string;
  address: string;
  postalCode: string;
  city: string;
  phone: string;
  email: string;
  clearingNumber: string;
  accountNumber: string;
};

export const emptyProfile: EmployeeProfile = {
  legalName: "", personalNumber: "", address: "", postalCode: "", city: "",
  phone: "", email: "", clearingNumber: "", accountNumber: ""
};

export type EmployeeDocument = {
  id: string;
  side: IdentitySide;
  mimeType: IdentityMime;
  sizeBytes: number;
  expiresAt: string;
};

export type ContractSignature = { name: string; recordedAt: string };
export type EmployerSignature = ContractSignature & { role: string | null };

export type ContractDownload = {
  version: number;
  body: string;
  text: string;
  digest: string;
  employeeSignature: ContractSignature;
  employerSignature: EmployerSignature | null;
};

export type ContractSummary = {
  id: string;
  version: number;
  digest: string;
  createdAt: string;
  signedAt: string | null;
  plannedStartAt: string | null;
  employerApproval: EmployerSignature | null;
  closure: { kind: "withdrawn" | "mutual_end"; recordedAt: string; effectiveOn: string | null; details: string } | null;
};

export type EmployeeOnboarding = {
  employeeId: string;
  profile: EmployeeProfile | null;
  status: EmployeeStatus | null;
  updatedAt: string | null;
  verifiedAt: string | null;
  identityMethod: IdentityMethod | null;
  documents: EmployeeDocument[];
  contracts: ContractSummary[];
  latestContract: (ContractSummary & { text: string; canSign: boolean }) | null;
  employerDefaults?: EmployerDefaults;
  remoteIdRequested: boolean;
  uploadEnabled: boolean;
};

export const contractFields = [
  ["employerName", "Arbetsgivarens juridiska namn"],
  ["employerNumber", "Organisationsnummer"],
  ["employerAddress", "Arbetsgivarens adress"],
  ["startDate", "Tillträdesdag"],
  ["endDate", "Sista anställningsdag"],
  ["workplaces", "Arbetsplats eller arbetsområde"],
  ["hourlyGross", "Bruttolön per timme (SEK)"],
  ["holidayPercent", "Semesterersättning (%)"],
  ["paySchedule", "Löneperiod och utbetalningsdag"],
  ["workingTime", "Arbetstid, framförhållning, mertid och övertid"],
  ["employmentConditions", "Övriga villkor, kollektivavtal och social trygghet"]
] as const;

export type ContractTerms = Record<typeof contractFields[number][0], string>;
export type EmployerDefaults = Pick<ContractTerms, "employerName" | "employerNumber" | "employerAddress" | "workplaces">;
export type ContractDocument = { employeeName: string; text: string };

export function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
}

function text(value: unknown, min: number, max: number, multiline = false) {
  if (typeof value !== "string") return null;
  const normalized = value.normalize("NFC").trim();
  const controls = multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u : /[\u0000-\u001f\u007f]/u;
  return normalized.length >= min && normalized.length <= max && !controls.test(normalized) ? normalized : null;
}

export function legalName(value: unknown) {
  const name = text(value, 2, 150);
  return name && /\p{L}/u.test(name) && /^[\p{L}\p{M} .’'-]+$/u.test(name)
    ? name.replace(/ +/g, " ") : null;
}

function dateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function normalizePersonalNumber(value: unknown, today = new Date().toISOString().slice(0, 10)) {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^(\d{8}|\d{6})[-+ ]?(\d{4})$/);
  if (!match) return null;
  const [, birth, suffix] = match;
  const short = birth.slice(-6);
  const datePart = short.slice(2, 4) + "-" + short.slice(4, 6);
  let year = Number(birth.slice(0, -4));
  if (birth.length === 6) {
    const current = Number(today.slice(0, 4));
    year += current - (current % 100);
    if (year + "-" + datePart > today) year -= 100;
    if (value.includes("+")) year -= 100;
  }
  const date = year + "-" + datePart;
  if (year < 1800 || !dateOnly(date) || date > today) return null;
  const sum = [...(short + suffix)].reduce((total, digit, i) => {
    const product = Number(digit) * (i % 2 === 0 ? 2 : 1);
    return total + (product > 9 ? product - 9 : product);
  }, 0);
  return sum % 10 === 0 ? String(year) + datePart.replace("-", "") + suffix : null;
}

function digits(value: unknown, min: number, max: number) {
  if (typeof value !== "string" || !/^[\d\s-]+$/.test(value)) return null;
  const number = value.replace(/[\s-]+/g, "");
  return number.length >= min && number.length <= max ? number : null;
}

export function readEmployerDefaults(setting: string | undefined): EmployerDefaults | undefined {
  if (!setting) return;
  let value: Record<string, unknown>;
  try { value = record(JSON.parse(setting)); } catch { return; }
  const employerName = text(value.employerName, 2, 150);
  const number = digits(value.employerNumber, 10, 10);
  const employerAddress = text(value.employerAddress, 5, 220);
  const workplaces = text(value.workplaces, 4, 500, true);
  if (!employerName || !number || !employerAddress || !workplaces) return;
  return { employerName, employerNumber: number.slice(0, 6) + "-" + number.slice(6), employerAddress, workplaces };
}

export function validateEmployeeProfile(input: unknown) {
  const value = record(input);
  const name = legalName(value.legalName);
  const personalNumber = normalizePersonalNumber(value.personalNumber);
  const address = text(value.address, 3, 200);
  const postal = digits(value.postalCode, 5, 5);
  const city = text(value.city, 2, 100);
  const rawPhone = text(value.phone, 7, 35);
  const phone = rawPhone && /^\+?[\d ()-]+$/.test(rawPhone) ? rawPhone.replace(/[ ()-]/g, "") : "";
  const email = text(value.email, 3, 254)?.toLowerCase();
  const clearingNumber = digits(value.clearingNumber, 4, 5);
  const accountNumber = digits(value.accountNumber, 4, 14);

  if (!name) return { error: "Ange ditt fullständiga juridiska namn." } as const;
  if (!personalNumber) return { error: "Ange ett giltigt personnummer." } as const;
  if (!address || !postal || !city) return { error: "Ange gatuadress, femsiffrigt postnummer och ort." } as const;
  if (!/^\+?\d{7,15}$/.test(phone)) return { error: "Ange ett giltigt telefonnummer." } as const;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Ange en giltig e-postadress." } as const;
  if (!clearingNumber || !accountNumber) return { error: "Kontrollera clearingnummer och kontonummer." } as const;

  return { profile: {
    legalName: name, personalNumber, address, postalCode: postal.slice(0, 3) + " " + postal.slice(3),
    city, phone, email, clearingNumber, accountNumber
  } satisfies EmployeeProfile } as const;
}

export function parseDocumentUpload(input: unknown) {
  const { side, mimeType, sizeBytes } = record(input);
  if ((side !== "front" && side !== "back") || typeof mimeType !== "string" ||
      !identityMimeTypes.includes(mimeType as IdentityMime) ||
      typeof sizeBytes !== "number" || !Number.isInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > maxIdentityBytes) return null;
  return { side: side as IdentitySide, mimeType: mimeType as IdentityMime, sizeBytes };
}

export function identifyDocument(bytes: Uint8Array): IdentityMime | null {
  if (bytes.length > maxIdentityBytes || bytes.length < 8) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9) return "image/jpeg";
  const png = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length >= 45 && png.every((byte, i) => bytes[i] === byte) &&
      [73, 72, 68, 82].every((byte, i) => bytes[12 + i] === byte) &&
      [73, 69, 78, 68].every((byte, i) => bytes[bytes.length - 8 + i] === byte)) return "image/png";
  const decoder = new TextDecoder();
  if (/^%PDF-[12]\.\d[\r\n]/.test(decoder.decode(bytes.subarray(0, 10))) &&
      /%%EOF\s*$/.test(decoder.decode(bytes.subarray(Math.max(0, bytes.length - 128))))) return "application/pdf";
  return null;
}

export function plannedContractStart(input: unknown) {
  const terms = record(input);
  const date = text(terms.startDate, 10, 10);
  const time = text(terms.startTime, 5, 5);
  return date && dateOnly(date) && time && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? date + "T" + time : null;
}

export function buildContract(profile: EmployeeProfile, input: unknown, plannedStart?: string): ContractDocument | null {
  const value = record(input);
  const employer = text(value.employerName, 2, 150);
  const organization = digits(value.employerNumber, 10, 10);
  const employerAddress = text(value.employerAddress, 5, 220);
  const start = text(value.startDate, 10, 10);
  const end = text(value.endDate, 10, 10);
  const places = text(value.workplaces, 4, 500, true);
  const hourly = text(value.hourlyGross, 1, 9)?.replace(",", ".");
  const holiday = text(value.holidayPercent, 1, 6)?.replace(",", ".");
  const payment = text(value.paySchedule, 6, 750, true);
  const hours = text(value.workingTime, 10, 2000, true);
  const conditions = text(value.employmentConditions, 10, 3000, true);
  if (!employer || !organization || !employerAddress || !start || !end || !dateOnly(start) || !dateOnly(end) || end < start ||
      !places || !hourly || !holiday || !/^\d+(?:\.\d{1,2})?$/.test(hourly) || !/^\d+(?:\.\d{1,2})?$/.test(holiday) ||
      Number(hourly) <= 0 || Number(holiday) <= 0 || Number(holiday) > 100 || !payment || !hours || !conditions) return null;
  const amount = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 2 });
  return {
    employeeName: profile.legalName,
    text: [
      (plannedStart ? "Förslag till anställningsavtal" : "Anställningsavtal") + " · Särskild visstidsanställning (SÄVA)",
      "Parter\nArbetsgivare: " + employer + ", organisationsnummer " + organization + ", " + employerAddress +
        "\nArbetstagare: " + profile.legalName + ", " + profile.address + ", " + profile.postalCode + " " + profile.city,
      "Anställningsform och period\nSärskild visstidsanställning. Planerad period: " + start + " till och med " + end +
        ". Tvingande regler om anställningstid, omvandling och företrädesrätt gäller." +
        (plannedStart ? "\nPlanerad starttid första dagen: " + plannedStart.slice(11) + " (svensk tid)." : ""),
      "Arbetsuppgifter och arbetsplats\nStädarbete enligt uppdragsbeskrivning och säkerhetsinstruktioner.\n" + places,
      "Uppdrag och arbetstid\nErbjudna uppdrag kan accepteras eller avböjas. Inga arbetstimmar garanteras mellan uppdrag där inget arbete avtalats, i den mån villkoret är förenligt med lag och tillämpligt kollektivavtal. Arbetad tid rapporteras för varje uppdrag. Överenskomna uppdrag och tvingande rättigheter påverkas inte av denna klausul.\n" + hours,
      "Lön och semester\nBruttolön: " + amount.format(Number(hourly)) + " kr per arbetad timme. Semesterersättning: " +
        amount.format(Number(holiday)) + " % på semesterlönegrundande ersättning, med tillämpning av semesterlagen och eventuellt kollektivavtal.\n" + payment,
      "Utrustning och material\nArbetsgivaren anger vilken utrustning och vilka produkter som tillhandahålls för uppdraget. Arbetstagaren följer instruktionerna och rapporterar brister eller risker.",
      "Sekretess och kunders integritet\nKunduppgifter, adresser och tillträdesuppgifter används bara för arbetet och hanteras enligt arbetsgivarens instruktioner. Lagstadgade rättigheter, såsom rätten att rapportera missförhållanden, påverkas inte.",
      "Övriga anställningsvillkor\n" + conditions,
      plannedStart
        ? "Elektroniska underskrifter\nArbetstagaren kan underteckna förslaget i panelen. Förslaget bekräftas i panelen när arbetsgivaren har undertecknat samma version före planerad arbetsstart. Invänta arbetsgivarens besked innan du påbörjar arbetet. Detta påverkar inte villkor som redan avtalats separat eller rättigheter enligt lag. Namn, avtalsversion, kontrollsumma och tiderna för underskrifterna sparas."
        : "Elektronisk underskrift\nArbetstagaren anger sitt fullständiga juridiska namn i sitt autentiserade konto. Avtalsversion, dokumentets kontrollsumma och tidpunkten för underskriften sparas."
    ].join("\n\n")
  };
}
