import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { businessPhone } from "../lib/businessContact";
import { homeCleaningExamples } from "../lib/homeCleaningExamples";
import { moveOutExample } from "../lib/moveOutExample";
import { windowCleaningExamples } from "../lib/windowCleaningExamples";
import { formatSek } from "../lib/pricingCalculator";
import { quotePriceHref, quoteRequestHref } from "../lib/quoteRequest";

export type LocalCity = "Stockholm" | "Södertälje";

const services = [
  { title: "Home cleaning", path: "home-cleaning", detail: "One visit or regular help with your home" },
  { title: "Move-out cleaning", path: "move-out-cleaning", detail: "Plan around the inspection and key handover" },
  { title: "Window cleaning", path: "window-cleaning", detail: "Choose inside, outside or both sides" },
  { title: "Deep cleaning", path: "deep-cleaning", detail: "Extra attention for rooms that need more work" },
  { title: "Office cleaning", path: "office-cleaning", detail: "Monthly estimates for your workplace" },
];

function citySlug(city: LocalCity) {
  return city === "Stockholm" ? "stockholm" : "sodertalje";
}

function exampleFor(service: string) {
  switch (service) {
    case "Move-out cleaning":
      return { label: "an empty 65 m² home", estimate: moveOutExample, detail: "Three rooms, one bathroom. Window cleaning and oven cleaning are optional extras." };
    case "Window cleaning":
      return { label: "8 windows, both sides", estimate: windowCleaningExamples[0].estimate, detail: "Ground floor with easy access. Balcony glazing is extra." };
    case "Home cleaning":
      return { label: "65 m² every other week", estimate: homeCleaningExamples[1].estimate, detail: "Three rooms, one bathroom and your own cleaning supplies." };
  }
}

function CityServices({ city }: { city: LocalCity }) {
  return (
    <nav aria-label={`Cleaning services in ${city}`} className="iboren-card-glass min-w-0 rounded-[2rem] p-5 sm:p-8">
      <h2 className="display text-3xl font-bold text-porcelain">Choose a service</h2>
      <ul className="mt-3 divide-y divide-gold/20">
        {services.map(({ title, path, detail }) => (
          <li key={path} className="flex flex-wrap items-center justify-between gap-x-3 py-3">
            <div className="min-w-0">
              <Link className="inline-flex min-h-11 items-center font-bold text-porcelain underline decoration-gold/50 underline-offset-4"
                href={path === "deep-cleaning" ? "/en/deep-cleaning" : `/en/${path}-${citySlug(city)}`}>{title}</Link>
              <p className="iboren-text-muted-dark max-w-xs text-sm">{detail}</p>
            </div>
            <Link href={quoteRequestHref("en", { service: title, area: city })}
              aria-label={`Request a quote for ${title.toLowerCase()} in ${city}`}
              className="iboren-gold-accent inline-flex min-h-11 items-center gap-2 font-bold">
              Get a quote <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function LocalCleaningHero({ city, service, title, description }: {
  city: LocalCity; service?: string; title: string; description: string;
}) {
  const example = service && exampleFor(service);
  const context = { service, area: city };
  return (
    <section className="bg-[radial-gradient(circle_at_70%_20%,rgba(212,165,116,.22),transparent_45%)] pt-6 pb-12 md:py-16">
      <div className="luxe-container grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-center">
        <div className="min-w-0">
          <Link href={service ? `/en/cleaning-${citySlug(city)}` : "/en"} className="iboren-gold-accent inline-flex min-h-11 items-center gap-2 text-sm font-bold">
            <span aria-hidden="true">←</span> {service ? `All cleaning services in ${city}` : "Iboren home"}
          </Link>
          <h1 className="display mt-3 break-words text-[clamp(2rem,8vw,3.75rem)] font-bold leading-[1.02] text-porcelain">{title}</h1>
          <p className="iboren-text-muted-dark mt-4 max-w-xl leading-7 md:text-lg">{description}</p>
          {example && (
            <div className="mt-4 max-w-xl rounded-2xl border border-gold/25 bg-gold/5 px-4 py-3 text-sm leading-6">
              <p className="font-bold text-porcelain">Example for {example.label}</p>
              <p className="iboren-text-muted-dark"><strong className="iboren-gold-accent text-lg">{formatSek(example.estimate.afterRut)}</strong> after RUT if eligible · {formatSek(example.estimate.beforeRut)} before RUT</p>
              <p className="iboren-text-muted-dark">Per visit including VAT, in normal condition with no extras. {example.detail}</p>
            </div>
          )}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={quoteRequestHref("en", context)} className="btn-primary">Request a quote <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link href={quotePriceHref("en", context)} className="btn-secondary">{service === "Office cleaning" ? "Estimate monthly cost" : "Estimate my price"}</Link>
          </div>
          <p className="iboren-text-muted-dark mt-3 text-sm">No account needed. We agree on the price and time before you book.</p>
          <a href={businessPhone.href} className="iboren-gold-accent mt-2 inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4"><Phone size={17} aria-hidden="true" /> Call {businessPhone.label}</a>
        </div>
        {service ? (
          <aside className="iboren-card-glass min-w-0 rounded-[2rem] p-6 sm:p-8">
            <h2 className="display text-3xl font-bold text-porcelain">What to include in your request</h2>
            <p className="iboren-text-muted-dark mt-4 leading-7">{requestTips[service]}</p>
            {service === "Move-out cleaning" && <Link href="/en/blog/move-out-checklist" className="iboren-gold-accent mt-4 inline-flex min-h-11 items-center font-bold underline underline-offset-4">Move-out checklist</Link>}
          </aside>
        ) : <CityServices city={city} />}
      </div>
    </section>
  );
}

const requestTips: Record<string, string> = {
  "Move-out cleaning": "Tell us when the property will be empty and when you hand over the keys. Include the floor, lift access and any cleaning requirements from your landlord.",
  "Home cleaning": "Give the size of your home, the number of bathrooms and how often you need help. Let us know if we should bring cleaning supplies.",
  "Office cleaning": "Include the floor area, number of toilets, kitchen facilities and visits per week. Tell us when the office is quiet enough to clean. Please keep entry codes out of the form.",
  "Window cleaning": "Count the windows and tell us which sides to clean. Mention the floor, any hard-to-reach panes and whether you want the balcony glass cleaned.",
};
