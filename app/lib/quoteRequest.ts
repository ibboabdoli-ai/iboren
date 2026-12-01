import { optionLabel, serviceOptions, type BookingPricingLocale } from "./bookingPricingConfig";

const serviceAreas = ["Södertälje", "Stockholm"];

export function quoteRequestHref(locale: BookingPricingLocale, context: { service?: string; area?: string } = {}) {
  const path = locale === "en" ? "/en/boka-utan-konto" : "/boka-utan-konto";
  const service = serviceOptions.find((option) => option.value === context.service || option.en === context.service);
  const area = serviceAreas.find((city) => city === context.area);
  const params = new URLSearchParams();

  if (service) params.set("service", service.value);
  if (area) params.set("area", area);
  return params.size ? `${path}?${params}` : path;
}

export function readQuoteContext(params: URLSearchParams, locale: BookingPricingLocale) {
  const service = serviceOptions.find((option) => option.value === params.get("service"));
  const area = serviceAreas.find((city) => city === params.get("area"));
  return { service: service && optionLabel(service, locale), area };
}
