import { optionLabel, serviceOptions, type BookingPricingLocale } from "./bookingPricingConfig";

const serviceAreas = ["Södertälje", "Stockholm"];

type QuoteContext = { service?: string; area?: string };

function quoteParams(context: QuoteContext) {
  const service = serviceOptions.find((option) => option.value === context.service || option.en === context.service);
  const area = serviceAreas.find((city) => city === context.area);
  const params = new URLSearchParams();

  if (service) params.set("service", service.value);
  if (area) params.set("area", area);
  return params;
}

export function quoteRequestHref(locale: BookingPricingLocale, context: QuoteContext = {}) {
  const path = locale === "en" ? "/en/boka-utan-konto" : "/boka-utan-konto";
  const params = quoteParams(context);
  return params.size ? `${path}?${params}` : path;
}

export function quotePriceHref(locale: BookingPricingLocale, context: QuoteContext = {}) {
  const path = locale === "en" ? "/en/prices" : "/priser";
  const anchor = locale === "en" ? "#price-calculator" : "#pris-kalkylator";
  const params = quoteParams(context);
  return (params.size ? `${path}?${params}` : path) + anchor;
}

export function readPricingContext(query: { service?: string | string[]; area?: string | string[] }) {
  return {
    initialService: serviceOptions.find((option) => option.value === query.service)?.value,
    area: serviceAreas.find((city) => city === query.area)
  };
}

export function readQuoteContext(params: URLSearchParams, locale: BookingPricingLocale) {
  const service = serviceOptions.find((option) => option.value === params.get("service"));
  const area = serviceAreas.find((city) => city === params.get("area"));
  return { service: service && optionLabel(service, locale), area };
}
