"use client";

import { windowCountError } from "./lib/windowCleaningRequest";

import Link from "next/link";
import SuppliesCards from "./components/SuppliesCards";
import { isSuppliesChoice, offersSupplies, suppliesCopy, suppliesSelectionError, type SuppliesChoice } from "./lib/cleaningSupplies";
import { useId, useMemo, useState } from "react";
import { ArrowRight, Calculator, CheckCircle2, ChevronDown } from "lucide-react";
import {
  allowsBalconyGlass,
  estimatePrice,
  formatSek,
  type PricingAccess as Access,
  type PricingAddOn as AddOn,
  type PricingBalconyGlass as BalconyGlass,
  type PricingCondition as Condition,
  type PricingCustomerType as CustomerType,
  type PricingFrequency as Frequency,
  type PricingFurnished as Furnished,
  type PricingRiskLevel as RiskLevel,
  type PricingService as Service,
  type PricingWindowSide as WindowSide,
  type PricingYesNo as YesNo
} from "./lib/pricingCalculator";
import {
  accessOptions,
  addOnOptions,
  balconyGlassOptions,
  conditionOptions,
  customerTypeOptions,
  frequencyOptions,
  furnishedOptions,
  optionLabel,
  serviceOptions,
  windowSideOptions,
  yesNoOptions,
  type BookingPricingLocale,
  type BookingPricingOption
} from "./lib/bookingPricingConfig";

function parseNumber(value: string, fallback: number) {
  const parsed = Number(value);
  return value !== "" && Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

function isInRange(value: string, min: number, max = Number.MAX_SAFE_INTEGER) {
  const parsed = Number(value);
  return value !== "" && Number.isSafeInteger(parsed) && parsed >= min && parsed <= max;
}

function serviceAllowsRut(service: Service) {
  return service !== "Kontorsstädning";
}

function riskText(risk: RiskLevel, locale: BookingPricingLocale) {
  if (locale === "en") {
    if (risk === "Röd") return "Manual quote needed";
    if (risk === "Gul") return "Needs review";
    return "Good estimate basis";
  }
  if (risk === "Röd") return "Manuell offert behövs";
  if (risk === "Gul") return "Behöver kontrolleras";
  return "Bra prisunderlag";
}

function riskBadgeClass(risk: RiskLevel) {
  const base = "rounded-full border px-3 py-1 text-xs font-black uppercase tracking-[.18em]";
  if (risk === "Röd") return `${base} border-red-300/45 bg-red-400/20 text-red-100`;
  if (risk === "Gul") return `${base} border-amber-300/45 bg-amber-400/20 text-amber-100`;
  return `${base} border-emerald-300/45 bg-emerald-400/20 text-emerald-100`;
}

function replaceAllSafe(value: string, search: string, replacement: string) {
  return value.split(search).join(replacement);
}

function englishTitle(title: string) {
  const titles: Record<string, string> = {
    "Uppskattat pris för hemstädning": "Estimated price for home cleaning",
    "Uppskattat pris för flyttstädning": "Estimated price for move-out cleaning",
    "Uppskattat pris för storstädning": "Estimated price for deep cleaning",
    "Prisindikation för kontorsstädning": "Monthly estimate for office cleaning",
    "Uppskattat pris för fönsterputs": "Estimated price for window cleaning"
  };
  return titles[title] || title;
}

function englishNote(note: string) {
  if (note.includes("Prisindikation baserad") || note.includes("hemstädning")) return "Estimate based on size, bathrooms, rooms, condition, access, frequency and add-ons. Final price is confirmed before the request becomes binding.";
  if (note.includes("Flyttstädning")) return "Move-out cleaning is strongly affected by condition, whether the home is empty, windows, balcony and access. Larger or very dirty properties should always be reviewed manually.";
  if (note.includes("Storstädning")) return "Deep cleaning is calculated with higher time consumption than recurring home cleaning because the condition of the home affects the work more.";
  if (note.includes("Kontorsstädning")) return "Office cleaning is shown as a monthly estimate without RUT. Final quote should be confirmed after access, alarm, key handling and cleaning scope are reviewed.";
  if (note.includes("Fönsterputs")) return "Window cleaning is calculated mainly by number of windows, side/sides, balcony glass and access. High floors or difficult access require manual review.";
  return note;
}

function englishFactor(factor: string) {
  let value = factor;
  value = value.replace("Skick:", "Condition:");
  value = value.replace("Smutsigt", "Dirty");
  value = value.replace("Mycket smutsigt", "Very dirty");
  value = value.replace("Våning:", "Floor:");
  value = value.replace(" med hiss", " with elevator");
  value = value.replace(" utan hiss", " without elevator");
  value = value.replace("Parkering saknas", "No parking");
  value = value.replace("Kort varsel", "Short notice");
  value = value.replace("Helg/kväll", "Weekend/evening");
  value = value.replace("Tillval:", "Add-ons:");
  value = replaceAllSafe(value, "Fönsterputs", "Window cleaning");
  value = replaceAllSafe(value, "Ugn", "Oven");
  value = replaceAllSafe(value, "Kyl/frys", "Fridge/freezer");
  value = replaceAllSafe(value, "Balkong", "Balcony");
  value = replaceAllSafe(value, "Grovstädning", "Deep cleaning");
  value = replaceAllSafe(value, "Skåp/lådor", "Cabinets/drawers");
  value = replaceAllSafe(value, "Båda sidor", "Both sides");
  value = replaceAllSafe(value, "Endast insida", "Inside only");
  value = replaceAllSafe(value, "Endast utsida", "Outside only");
  value = replaceAllSafe(value, "Inglasad balkong: Stor", "Balcony glass: Large");
  value = replaceAllSafe(value, "Inglasad balkong: Liten", "Balcony glass: Small");
  value = replaceAllSafe(value, "fönster", "windows");
  return value;
}

function buildRequestHref(values: {
  supplies: SuppliesChoice | "";
  locale: BookingPricingLocale;
  service: Service;
  area?: string;
  customerType: CustomerType;
  sqm: string;
  rooms: string;
  bathrooms: string;
  officeVisits: string;
  officeToilets: string;
  kitchen: YesNo;
  furnished: Furnished;
  windows: string;
  postalCode: string;
  frequency: Frequency;
  condition: Condition;
  pets: YesNo;
  floor: string;
  elevator: YesNo;
  parking: YesNo;
  access: Access;
  shortNotice: YesNo;
  weekend: YesNo;
  date: string;
  windowSide: WindowSide;
  balconyGlass: BalconyGlass;
  rutRequested: boolean;
  selectedAddOns: AddOn[];
}) {
  const params = new URLSearchParams();
  params.set("estimate", "1");
  if (offersSupplies(values.service) && values.supplies) params.set("supplies", values.supplies);
  params.set("service", values.service);
  if (values.area) params.set("area", values.area);
  params.set("customerType", values.customerType);
  params.set("size", values.sqm);
  params.set("rooms", values.rooms);
  params.set("bathrooms", values.bathrooms);
  if (values.service === "Kontorsstädning") {
    params.set("officeVisits", values.officeVisits);
    params.set("officeToilets", values.officeToilets);
    params.set("kitchen", values.kitchen);
  }
  if (values.service === "Flyttstädning") params.set("furnished", values.furnished);
  params.set("windows", values.windows);
  params.set("postalCode", values.postalCode);
  params.set("frequency", values.frequency);
  params.set("condition", values.condition);
  params.set("pets", values.pets);
  params.set("floor", values.floor);
  params.set("elevator", values.elevator);
  params.set("parking", values.parking);
  params.set("access", values.access);
  params.set("shortNotice", values.shortNotice);
  params.set("weekend", values.weekend);
  if (values.date) params.set("date", values.date);
  params.set("windowSide", values.windowSide);
  if (allowsBalconyGlass(values.service, values.selectedAddOns)) params.set("balconyGlass", values.balconyGlass);
  params.set("rut", values.rutRequested ? "Ja" : "Nej");
  if (values.selectedAddOns.length) params.set("extras", values.selectedAddOns.join("|"));
  return `${values.locale === "en" ? "/en/boka-utan-konto" : "/boka-utan-konto"}?${params.toString()}`;
}

const ui = {
  sv: {
    id: "pris-kalkylator",
    eyebrow: "Kalkylator",
    heading: "Beräkna pris",
    intro: "Professionell prisindikation. Slutligt pris bekräftas alltid innan bokning.",
    service: "Tjänst",
    customerType: "Kundtyp",
    size: "Storlek kvm",
    rooms: "Antal rum",
    bathrooms: "Antal badrum",
    frequency: "Frekvens",
    postalCode: "Postnummer",
    condition: "Skick",
    moveStatus: "Bostad vid flytt",
    pets: "Husdjur",
    floor: "Våning",
    elevator: "Hiss",
    parking: "Parkering",
    access: "Åtkomst",
    shortNotice: "Kort varsel",
    windows: "Antal fönster",
    windowSide: "Fönsterputs",
    balconyGlass: "Inglasad balkong",
    officeVisits: "Besök per vecka",
    officeToilets: "Antal toaletter",
    kitchen: "Kök/pentry",
    weekend: "Helg/kväll",
    date: "Önskat datum (valfritt)",
    singleVisitSurcharge: "Tillägg för ett besök på valt datum",
    dateSurcharge: "Tillägg för valt datum",
    optionalDetails: "Tillval och fler prisuppgifter",
    addOns: "Tillval",
    showRut: "Visa pris med RUT-avdrag",
    rutHelp: "Gäller endast om kunden uppfyller Skatteverkets villkor.",
    noRut: "RUT visas inte för företag eller kontorsstädning. Priset visas som företagspris/offert.",
    beforeRut: "Före RUT / totalpris",
    monthly: "Prisindikation",
    afterRut: "Efter RUT / kundpris",
    noRutPrice: "Kundpris utan RUT",
    time: "Uppskattad tid: cirka",
    timeSuffix: "timmar",
    perVisit: "per besök",
    customerLine: "Kundtyp",
    rut: "RUT",
    addOnsBeforeRut: "Tillval före RUT",
    postalLine: "Postnummer",
    estimateNote: "Detta är en prisindikation, inte fast pris.",
    cta: "Använd priset i din förfrågan",
    bullets: [
      "RUT-avdrag visas bara för privatpersoner och tjänster där RUT normalt kan användas.",
      "Slutpris bekräftas innan bokningen blir bindande.",
      "Risknivån hjälper Iboren att avgöra om manuell offert behövs."
    ]
  },
  en: {
    id: "price-calculator",
    optionalDetails: "Add-ons and other price options",
    eyebrow: "Calculator",
    heading: "Get estimate",
    intro: "Detailed price estimate. Final price is always confirmed before booking.",
    service: "Service",
    customerType: "Customer type",
    size: "Size sqm",
    rooms: "Rooms",
    bathrooms: "Bathrooms",
    frequency: "Frequency",
    postalCode: "Postal code",
    condition: "Condition",
    moveStatus: "Move-out status",
    pets: "Pets",
    floor: "Floor",
    elevator: "Elevator",
    parking: "Parking",
    access: "Access",
    shortNotice: "Short notice",
    windows: "Number of windows",
    windowSide: "Window cleaning",
    balconyGlass: "Balcony glass",
    officeVisits: "Visits per week",
    officeToilets: "Number of toilets",
    kitchen: "Kitchen/pantry",
    weekend: "Weekend/evening",
    date: "Preferred date (optional)",
    singleVisitSurcharge: "Surcharge for one visit on the selected date",
    dateSurcharge: "Surcharge for selected date",
    addOns: "Add-ons",
    showRut: "Show price with RUT deduction",
    rutHelp: "Only applies when the customer fulfils the RUT conditions.",
    noRut: "RUT is not shown for companies or office cleaning. The price is shown as a business price or quote.",
    beforeRut: "Before RUT / total price",
    monthly: "Monthly estimate",
    afterRut: "After RUT / customer price",
    noRutPrice: "Customer price without RUT",
    time: "Estimated time: about",
    timeSuffix: "hours",
    perVisit: "per visit",
    customerLine: "Customer type",
    rut: "RUT",
    addOnsBeforeRut: "Add-ons before RUT",
    postalLine: "Postal code",
    estimateNote: "This is an estimate, not a fixed price.",
    cta: "Continue to request with this estimate",
    bullets: [
      "RUT deduction is shown only for private customers and eligible services.",
      "Final price is confirmed before the request becomes binding.",
      "Risk level helps Iboren decide if a manual quote is needed."
    ]
  }
} as const;

type Props = { locale?: BookingPricingLocale; initialService?: Service; area?: string };

export default function PriceCalculator({ locale = "sv", initialService = "Hemstädning", area }: Props) {
  const t = ui[locale];
  const optionsId = useId();
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [service, setService] = useState<Service>(initialService);
  const [customerType, setCustomerType] = useState<CustomerType>(serviceAllowsRut(initialService) ? "Privatperson" : "Företag");
  const [supplies, setSupplies] = useState<SuppliesChoice | "">("");
  const [sqm, setSqm] = useState("");
  const [rooms, setRooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [windows, setWindows] = useState("");
  const [officeVisits, setOfficeVisits] = useState("");
  const [officeToilets, setOfficeToilets] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("Engång");
  const [condition, setCondition] = useState<Condition>("Normal");
  const [furnished, setFurnished] = useState<Furnished>("Tom bostad");
  const [pets, setPets] = useState<YesNo>("Nej");
  const [floor, setFloor] = useState("");
  const [elevator, setElevator] = useState<YesNo>("Ja");
  const [parking, setParking] = useState<YesNo>("Ja");
  const [access, setAccess] = useState<Access>("Normal");
  const [shortNotice, setShortNotice] = useState<YesNo>("Nej");
  const [weekend, setWeekend] = useState<YesNo>("Nej");
  const [date, setDate] = useState("");
  const [windowSide, setWindowSide] = useState<WindowSide>("Båda sidor");
  const [selectedGlass, setBalconyGlass] = useState<BalconyGlass>("Nej");
  const [kitchen, setKitchen] = useState<YesNo>("Ja");
  const [rutRequested, setRutRequested] = useState(serviceAllowsRut(initialService));
  const [selectedAddOns, setSelectedAddOns] = useState<AddOn[]>([]);

  const rutEligible = customerType === "Privatperson" && serviceAllowsRut(service);
  const useRut = rutEligible && rutRequested;
  const isWindow = service === "Fönsterputs";
  const showOfficeFields = service === "Kontorsstädning";
  const showMoveFields = service === "Flyttstädning";
  const applicableAddOns = useMemo(() => {
    if (service === "Kontorsstädning") return [];
    return service === "Fönsterputs" ? selectedAddOns.filter((item) => item !== "Fönsterputs") : selectedAddOns;
  }, [service, selectedAddOns]);
  const showWindowFields = service === "Fönsterputs" || applicableAddOns.includes("Fönsterputs");
  const showBalconyGlass = allowsBalconyGlass(service, applicableAddOns);
  const balconyGlass = showBalconyGlass ? selectedGlass : "Nej";
  const showAddOns = !showOfficeFields;
  const visibleAddOns = service === "Fönsterputs" ? addOnOptions.filter((item) => item.value !== "Fönsterputs") : addOnOptions;
  const sizeValid = isInRange(sqm, 10, 500);
  const suppliesError = suppliesSelectionError(service, { supplies }, locale);
  const detailsReady = (isWindow || sizeValid) && !suppliesError
    && (isWindow || (showOfficeFields ? isInRange(officeVisits, 1) && isInRange(officeToilets, 0) : isInRange(rooms, 1, 20) && isInRange(bathrooms, 1, 10)))
    && (isWindow ? !windowCountError(windows, locale) : !showWindowFields || isInRange(windows, 1))
    && (showOfficeFields || !floor || isInRange(floor, 0, 60));
  const result = useMemo(() => estimatePrice({ service, supplies: isSuppliesChoice(supplies) ? supplies : undefined, sqm: isWindow ? 0 : parseNumber(sqm, 75), frequency, bathrooms: isWindow ? 0 : parseNumber(bathrooms, 1), rooms: isWindow ? 0 : parseNumber(rooms, 3), windows: parseNumber(windows, 8), officeVisits: parseNumber(officeVisits, 1), officeToilets: parseNumber(officeToilets, 1), condition, furnished, pets: isWindow ? "Nej" : pets, floor: parseNumber(floor, 0), elevator, parking, access, shortNotice, weekend, date, windowSide, balconyGlass, kitchen, selectedAddOns: applicableAddOns, useRut }), [isWindow, service, supplies, sqm, frequency, bathrooms, rooms, windows, officeVisits, officeToilets, condition, furnished, pets, floor, elevator, parking, access, shortNotice, weekend, date, windowSide, balconyGlass, kitchen, applicableAddOns, useRut]);

  function setSelectedService(nextService: Service) {
    setService(nextService);
    setSupplies("");
    if (!serviceAllowsRut(nextService)) {
      setCustomerType("Företag");
      setRutRequested(false);
    }
  }

  function setSelectedCustomerType(nextType: CustomerType) {
    setCustomerType(nextType);
    if (nextType === "Företag") setRutRequested(false);
    if (nextType === "Privatperson" && serviceAllowsRut(service)) setRutRequested(true);
  }

  function toggleAddOn(addOn: AddOn) {
    setSelectedAddOns((current) => current.includes(addOn) ? current.filter((item) => item !== addOn) : [...current, addOn]);
  }

  const title = locale === "en" ? englishTitle(result.title) : result.title;
  const note = locale === "en" ? englishNote(result.note) : result.note;
  const factors = locale === "en" ? result.factors.map(englishFactor) : [...result.factors];
  if (result.dateSurchargePercent > 0) factors.push(`${result.monthly ? t.singleVisitSurcharge : t.dateSurcharge} +${result.dateSurchargePercent} %`);
  const customerTypeLabel = optionLabel(customerTypeOptions.find((item) => item.value === customerType) || customerTypeOptions[0], locale);
  const hoursValue = result.hours ? locale === "en" ? result.hours.toFixed(1) : result.hours.toFixed(1).replace(".", ",") : "";
  const requestHref = buildRequestHref({ supplies, locale, service, area, customerType, sqm: isWindow ? "" : sqm, rooms: showOfficeFields || isWindow ? "" : rooms, bathrooms: showOfficeFields || isWindow ? "" : bathrooms, officeVisits, officeToilets, kitchen, furnished, windows: showWindowFields ? windows : "", postalCode, frequency, condition, pets, floor: showOfficeFields ? "" : floor, elevator, parking, access, shortNotice, weekend, date, windowSide, balconyGlass, rutRequested: useRut, selectedAddOns: applicableAddOns });
  const missingDetails = isWindow ? (windowCountError(windows, locale) || (locale === "en" ? "Check the window details and floor (0–60)." : "Kontrollera fönsteruppgifterna och våning (0–60).")) : locale === "en"
    ? "Enter a size from 10 to 500 m² and fill in the other details for your service to see an estimate."
    : "Ange en storlek på 10–500 kvm och fyll i övriga uppgifter för tjänsten för att se en prisindikation.";

  return (
    <section className="scroll-mt-24 rounded-[2rem] border border-gold/20 bg-[#151815] p-6 text-porcelain shadow-[0_28px_90px_rgba(0,0,0,.28)] md:p-8" id={t.id}>
      <div className="mb-7 flex items-center justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[.28em] text-gold">{t.eyebrow}</p><h2 className="display mt-2 text-4xl font-bold text-porcelain">{t.heading}</h2><p className="mt-2 text-sm leading-6 text-porcelain/65">{t.intro}</p></div><div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gold text-night"><Calculator /></div></div>
      <div className="grid gap-4">
        {area && <p className="text-sm font-bold text-gold">{locale === "en" ? "Area" : "Område"}: {area}</p>}
        <OptionSelect label={t.service} value={service} options={serviceOptions} locale={locale} onChange={(value) => setSelectedService(value as Service)} />
        <OptionButtons label={t.customerType} options={customerTypeOptions} value={customerType} locale={locale} onChange={(value) => setSelectedCustomerType(value as CustomerType)} />
        {!isWindow && <div className="grid gap-4 sm:grid-cols-3"><NumberField label={t.size} value={sqm} onChange={setSqm} />{!showOfficeFields && <NumberField label={t.rooms} value={rooms} onChange={setRooms} />}{!showOfficeFields && <NumberField label={t.bathrooms} value={bathrooms} onChange={setBathrooms} />}</div>}
        <div className="grid gap-4 sm:grid-cols-2">{!showOfficeFields && <OptionSelect label={t.frequency} value={frequency} options={frequencyOptions} locale={locale} onChange={(value) => setFrequency(value as Frequency)} />}<label className="block"><span className="mb-2 block text-sm font-bold">{t.postalCode}</span><input value={postalCode} onChange={(event) => setPostalCode(event.target.value.slice(0, 12))} className="w-full rounded-2xl border border-porcelain/15 bg-night px-4 py-4 text-porcelain outline-none transition focus:border-gold" placeholder="151 46" /></label></div>
        {showBalconyGlass && <div className="grid gap-4 sm:grid-cols-3">{showWindowFields && <><NumberField label={t.windows} value={windows} onChange={setWindows} preserveInput={isWindow} /><OptionSelect label={t.windowSide} value={windowSide} options={windowSideOptions} locale={locale} onChange={(value) => setWindowSide(value as WindowSide)} /></>}<OptionSelect label={t.balconyGlass} value={balconyGlass} options={balconyGlassOptions} locale={locale} onChange={(value) => setBalconyGlass(value as BalconyGlass)} /></div>}
        {showOfficeFields && <div className="grid gap-4 sm:grid-cols-3"><NumberField label={t.officeVisits} value={officeVisits} onChange={setOfficeVisits} /><NumberField label={t.officeToilets} value={officeToilets} onChange={setOfficeToilets} /><OptionSelect label={t.kitchen} value={kitchen} options={yesNoOptions} locale={locale} onChange={(value) => setKitchen(value as YesNo)} /></div>}
        <label className="block">
          <span className="mb-2 block text-sm font-bold">{t.date}</span>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="w-full rounded-2xl border border-porcelain/15 bg-night px-4 py-4 text-porcelain outline-none transition focus:border-gold [color-scheme:dark]" />
        </label>
        <button
          type="button"
          aria-expanded={optionsOpen}
          aria-controls={optionsId}
          onClick={() => setOptionsOpen((open) => !open)}
          className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-gold/35 px-4 py-3 text-left text-sm font-bold text-gold md:hidden"
        >
          {t.optionalDetails}
          <ChevronDown aria-hidden="true" size={18} className={optionsOpen ? "rotate-180" : ""} />
        </button>
        <div id={optionsId} className={`${optionsOpen ? "grid" : "hidden"} gap-4 md:grid`}>
          <div className="grid gap-4 sm:grid-cols-2"><OptionSelect label={t.condition} value={condition} options={conditionOptions} locale={locale} onChange={(value) => setCondition(value as Condition)} />{showMoveFields && <OptionSelect label={t.moveStatus} value={furnished} options={furnishedOptions} locale={locale} onChange={(value) => setFurnished(value as Furnished)} />}</div>
          {!showOfficeFields && <div className="grid gap-4 sm:grid-cols-3">{!isWindow && <OptionSelect label={t.pets} value={pets} options={yesNoOptions} locale={locale} onChange={(value) => setPets(value as YesNo)} />}<NumberField label={t.floor} value={floor} onChange={setFloor} /><OptionSelect label={t.elevator} value={elevator} options={yesNoOptions} locale={locale} onChange={(value) => setElevator(value as YesNo)} /></div>}
          <div className="grid gap-4 sm:grid-cols-3"><OptionSelect label={t.parking} value={parking} options={yesNoOptions} locale={locale} onChange={(value) => setParking(value as YesNo)} /><OptionSelect label={t.access} value={access} options={accessOptions} locale={locale} onChange={(value) => setAccess(value as Access)} /><OptionSelect label={t.shortNotice} value={shortNotice} options={yesNoOptions} locale={locale} onChange={(value) => setShortNotice(value as YesNo)} /></div>
          <OptionSelect label={t.weekend} value={weekend} options={yesNoOptions} locale={locale} onChange={(value) => setWeekend(value as YesNo)} />
          {showAddOns && <div><p className="mb-2 text-sm font-bold">{t.addOns}</p><div className="grid gap-2 sm:grid-cols-2">{visibleAddOns.map((item) => <button type="button" key={item.value} aria-pressed={selectedAddOns.includes(item.value)} onClick={() => toggleAddOn(item.value)} className={`rounded-2xl border px-4 py-3 text-left text-sm font-bold transition ${selectedAddOns.includes(item.value) ? "border-gold bg-gold text-night" : "border-porcelain/15 bg-porcelain/[.06] text-porcelain"}`}>{optionLabel(item, locale)}</button>)}</div></div>}
        </div>
        {offersSupplies(service) && <SuppliesCards lang={locale} value={supplies} onChange={setSupplies} />}
        {rutEligible ? <label className="flex items-start gap-3 rounded-2xl border border-gold/15 bg-gold/[.08] p-4 text-sm font-bold"><input type="checkbox" checked={rutRequested} onChange={(event) => setRutRequested(event.target.checked)} className="mt-1 h-5 w-5" /><span>{t.showRut}<br /><span className="font-normal text-porcelain/65">{t.rutHelp}</span></span></label> : <p className="rounded-2xl border border-porcelain/12 bg-porcelain/[.06] p-4 text-sm font-bold text-porcelain/72">{t.noRut}</p>}
      </div>
      {detailsReady ? (
        <div className="mt-7 rounded-[2rem] bg-burgundy p-6 text-porcelain"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><p className="text-xs font-black uppercase tracking-[.28em] text-gold">{title}</p><span className={riskBadgeClass(result.riskLevel)}>{riskText(result.riskLevel, locale)}</span></div><div className="mt-4 grid gap-4 sm:grid-cols-2"><div><p className="text-sm text-porcelain/75">{t.beforeRut}</p><p className="display mt-1 text-4xl font-bold">{formatSek(result.beforeRut)}</p></div><div><p className="text-sm text-porcelain/75">{result.monthly ? t.monthly : useRut ? t.afterRut : t.noRutPrice}</p><p className="display mt-1 text-4xl font-bold text-gold">{formatSek(result.afterRut)}{result.monthly ? locale === "en" ? "/month" : "/mån" : ""}</p></div></div>
          {offersSupplies(service) && <p className="mt-3 text-sm">{suppliesCopy[locale].fee}: {formatSek(result.suppliesFee)} ({suppliesCopy[locale].terms})</p>}
          <div className="mt-4"><Link href={requestHref} data-site-analytics-event="booking_cta_click" className="inline-flex w-full items-center justify-center rounded-full bg-gold px-5 py-3 text-center text-sm font-black uppercase tracking-[.12em] text-ink sm:w-auto">{t.cta} <ArrowRight className="ml-2 h-4 w-4" /></Link></div>
          {result.hours && <p className="mt-4 inline-flex rounded-full bg-porcelain/10 px-4 py-2 text-sm font-bold text-gold">{t.time} {hoursValue} {t.timeSuffix}{result.monthly ? ` ${t.perVisit}` : ""}</p>}<div className="mt-5 flex flex-wrap gap-2">{factors.map((factor) => <span key={factor} className="rounded-full bg-porcelain/10 px-3 py-1 text-xs font-bold text-porcelain/80">{factor}</span>)}</div><p className="mt-5 text-sm leading-7 text-porcelain/75">{note}</p><p className="mt-3 text-xs leading-6 text-porcelain/60">{t.customerLine}: {customerTypeLabel}. {t.rut}: {useRut ? locale === "en" ? "Yes" : "Ja" : locale === "en" ? "No" : "Nej"}. {t.addOnsBeforeRut}: {formatSek(result.addOnsBeforeRut)}. {t.postalLine}: {postalCode || (locale === "en" ? "not entered" : "ej angivet")}. {t.estimateNote}</p>
        </div>
      ) : (
        <p role="status" className="mt-7 rounded-2xl border border-gold/25 bg-gold/10 p-4 text-sm text-porcelain/85">{suppliesError || missingDetails}</p>
      )}
      <div className="mt-5 grid gap-3 text-sm text-porcelain/72 md:grid-cols-3">{t.bullets.map((item) => <p key={item} className="flex gap-2 rounded-2xl border border-porcelain/12 bg-porcelain/[.06] p-4"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {item}</p>)}</div>
    </section>
  );
}

function NumberField({ label, value, onChange, preserveInput = false }: { label: string; value: string; onChange: (value: string) => void; preserveInput?: boolean }) {
  return <label className="block"><span className="mb-2 block text-sm font-bold">{label}</span><input inputMode="numeric" value={value} onChange={(event) => onChange(preserveInput ? event.target.value : event.target.value.replace(/[^0-9]/g, ""))} className="w-full rounded-2xl border border-porcelain/15 bg-night px-4 py-4 text-porcelain outline-none transition focus:border-gold" /></label>;
}

function OptionSelect<T extends string>({ label, value, options, locale, onChange }: { label: string; value: T; options: BookingPricingOption<T>[]; locale: BookingPricingLocale; onChange: (value: T) => void }) {
  return <label className="block"><span className="mb-2 block text-sm font-bold">{label}</span><select value={value} onChange={(event) => onChange(event.target.value as T)} className="w-full rounded-2xl border border-porcelain/15 bg-night px-4 py-4 text-porcelain outline-none transition focus:border-gold">{options.map((item) => <option key={item.value} value={item.value}>{optionLabel(item, locale)}</option>)}</select></label>;
}

function OptionButtons<T extends string>({ label, options, value, locale, onChange }: { label: string; options: BookingPricingOption<T>[]; value: T; locale: BookingPricingLocale; onChange: (value: T) => void }) {
  return <div><p className="mb-2 text-sm font-bold">{label}</p><div className="grid grid-cols-2 gap-2">{options.map((item) => <button type="button" key={item.value} onClick={() => onChange(item.value)} className={`rounded-2xl border px-4 py-3 text-sm font-bold transition ${value === item.value ? "border-gold bg-gold text-night" : "border-porcelain/15 bg-porcelain/[.06] text-porcelain"}`}>{optionLabel(item, locale)}</button>)}</div></div>;
}
