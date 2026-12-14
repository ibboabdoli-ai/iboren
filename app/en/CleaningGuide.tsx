import Link from "next/link";
import { homeCleaningExamples } from "../lib/homeCleaningExamples";
import { formatSek } from "../lib/pricingCalculator";
import { quotePriceHref, quoteRequestHref } from "../lib/quoteRequest";

type Guide = {
  title: string;
  description: string;
  steps?: string[];
  service?: "Home cleaning" | "Move-out cleaning";
};

export const guides = new Map<string, Guide>([
  ["blog", {
    title: "Cleaning guides",
    description: "Compare home cleaning prices, check which costs qualify for RUT or plan your move before handing over the keys."
  }],
  ["blog/home-cleaning-prices", {
    title: "What does home cleaning cost?",
    description: "Compare a single visit with cleaning every other week for a 65 m² home in Stockholm or Södertälje.",
    service: "Home cleaning",
    steps: [
      "Use the same floor area, room count and number of bathrooms for both estimates. Only change the frequency.",
      "Check who supplies the equipment. If you choose your own supplies, have a vacuum cleaner, mop, bucket and cleaning products ready.",
      "Select any extras you need, such as oven or window cleaning. We confirm the final price and time with you before booking."
    ]
  }],
  ["blog/rut-deduction-cleaning", {
    title: "How the RUT deduction works for cleaning",
    description: "If you qualify and have enough allowance left, RUT can reduce eligible labour costs by up to 50%.",
    steps: [
      "Compare the full estimate with the amount after RUT. The deduction applies to eligible work in your home.",
      "Materials, travel and equipment are separate costs. They do not qualify for RUT.",
      "Check your remaining allowance with Skatteverket before you budget for the lower amount. Companies cannot use RUT for office cleaning."
    ]
  }],
  ["blog/move-out-checklist", {
    title: "Move-out cleaning checklist",
    description: "Start with your key handover time and work backwards. Allow time between moving the last boxes out and the inspection.",
    service: "Move-out cleaning",
    steps: [
      "Check the handover requirements with your landlord or buyer. List any extras you need, such as windows, the oven, cupboards or the fridge and freezer.",
      "Tell us when the property will be empty and when the inspection starts. Include the size, number of rooms and bathrooms, and any furniture that will remain.",
      "Tell us about parking, stairs and lift access. Arrange key collection separately and leave any access codes out of the form.",
      "Check that the agreed tasks, date and price match your plans before you confirm the booking."
    ]
  }]
]);

const linkStyle = "iboren-gold-accent inline-flex min-h-11 items-center underline underline-offset-4";

export default function CleaningGuide({ slug }: { slug: string }) {
  const guide = guides.get(slug);
  if (!guide) return null;
  const isIndex = slug === "blog";
  const service = guide.service;
  return (
    <main className="iboren-page-dark min-h-screen">
      <article className="luxe-container max-w-4xl py-16 text-porcelain">
        <Link className={linkStyle} href={isIndex ? "/en" : "/en/blog"}>← {isIndex ? "Iboren" : "Cleaning guides"}</Link>
        <h1 className="display mt-5 break-words text-4xl font-bold leading-tight sm:text-6xl">{guide.title}</h1>
        <p className="iboren-text-muted-dark mt-5 text-lg leading-8">{guide.description}</p>
        {slug === "blog/home-cleaning-prices" && (
          <section className="iboren-card-glass mt-7 rounded-2xl p-5 leading-7">
            <h2 className="display text-3xl font-bold">Estimated price per visit</h2>
            {homeCleaningExamples.map(({ labelEn, estimate }) => (
              <p key={labelEn} className="mt-3">
                <strong>{labelEn}</strong>
                {" · "}{formatSek(estimate.beforeRut)} before RUT, {formatSek(estimate.afterRut)} after RUT if eligible
              </p>
            ))}
            <p className="iboren-text-muted-dark mt-4 text-sm leading-6">Prices include VAT. The example assumes a furnished 65 m² home with three rooms and one bathroom in normal condition, your own supplies, easy ground-floor access and parking. No pets, extras, short notice or evening, weekend or holiday surcharges.</p>
          </section>
        )}
        {guide.steps && <ol className="mt-6 list-decimal space-y-3 pl-5 leading-7 marker:text-gold">{guide.steps.map(step => <li key={step}>{step}</li>)}</ol>}
        {slug === "blog/rut-deduction-cleaning" && (
          <a className={linkStyle} href="https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete/safungerarrutavdraget.4.d5e04db14b6fef2c866097.html">Check Skatteverket’s RUT rules (Swedish)</a>
        )}
        {!isIndex && (
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={quotePriceHref("en", { service })} className="btn-primary">Calculate my price</Link>
            {service && <Link href={quoteRequestHref("en", { service })} className="btn-secondary">Request a quote</Link>}
          </div>
        )}
        <nav className="mt-8 grid gap-3" aria-label="Cleaning guides">
          {Array.from(guides, ([path, item]) => path !== "blog" && path !== slug && (
            <Link key={path} href={`/en/${path}`} className="iboren-card-glass iboren-card-glass-hover rounded-2xl p-5">
              <h2 className="iboren-gold-accent display text-3xl font-bold">{item.title}</h2>
              {isIndex && <p className="iboren-text-muted-dark mt-2 leading-7">{item.description}</p>}
            </Link>
          ))}
        </nav>
      </article>
    </main>
  );
}
