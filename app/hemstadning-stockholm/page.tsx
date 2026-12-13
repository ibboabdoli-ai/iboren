import { publicPageMetadata } from "../lib/siteMetadata";
import type { Metadata } from "next";
import Link from "next/link";
import { businessPhone } from "../lib/businessContact";
import { quotePriceHref, quoteRequestHref } from "../lib/quoteRequest";
import LocalServicePage from "../LocalServicePage";

import { homeCleaningExamples as examples } from "../lib/homeCleaningExamples";
import { formatSek } from "../lib/pricingCalculator";

const context = { service: "Hemstädning", area: "Stockholm" };
const recurringPrice = formatSek(examples[1].estimate.afterRut);
const description = `Hemstädning i Stockholm för 65 m². Prisexempel med eget material varannan vecka är ${recurringPrice} per besök efter RUT. Jämför med ett enstaka besök och be om offert.`;
const faq = [
  { q: "Vad kostar hemstädning i Stockholm?", a: "Priset beror på bostadens storlek, antal badrum, frekvens, adress och tillval. Iborens prisberäknare ger en uppskattning före och efter RUT." },
  { q: "Gäller RUT för hemstädning i Stockholm?", a: "Ja, hemstädning för privatpersoner kan normalt omfattas av RUT om Skatteverkets villkor uppfylls. RUT gäller arbetskostnaden." },
  { q: "Kan jag börja med en enda städning?", a: "Ja. Välj Engång för ett första betalt besök. Vill du sedan ha hjälp varannan vecka kommer vi överens om dagar, uppgifter och pris per besök. Inga fler besök bokas automatiskt efter en engångsstädning." },
  { q: "Är bokningen bindande direkt?", a: "Nej. Iboren återkommer och bekräftar tid, omfattning och pris innan uppdraget blir bindande." }
];

export const metadata: Metadata = publicPageMetadata("/hemstadning-stockholm", {
  title: "Hemstädning i Stockholm – pris per besök med RUT | Iboren",
  description,
});

export default function Page() {
  return (
    <LocalServicePage
      city="Stockholm" service="Hemstädning" slug="hemstadning-stockholm"
      title="Hemstädning i Stockholm"
      description={description}
      intro="Vill du ha hjälp varannan vecka? Börja gärna med en betald engångsstädning. Vi stämmer av pris och tid med dig innan du bokar."
      leadPriceExample={`65 m² varannan vecka, ${recurringPrice} efter RUT eller ${formatSek(examples[1].estimate.beforeRut)} före RUT per besök, inklusive moms. Tre rum, ett badrum och eget städmaterial, utan tillval.`}
      priceText="Exemplet gäller en bostad i normalt skick med enkel åtkomst och parkering. Extra badrum, husdjur och städmaterial från oss kan påverka ditt pris."
      bullets={["Välj Engång för ett första separat besök", "Ange vad som är viktigast i kök och badrum", "Vi bekräftar omfattning och pris med dig", "Bestäm sedan om du vill fortsätta varannan vecka"]}
      included={["Dammsugning och avtorkning av vardagsytor enligt överenskommelse", "Kök och badrum utifrån vald omfattning", "Möjlighet att välja till exempel ugn, kyl/frys, balkong och fönsterputs", "Tydligt underlag innan tid och pris bekräftas"]}
      faq={faq}
    >
      <section className="iboren-section-dark py-16" aria-labelledby="stockholm-pris">
        <div className="luxe-container max-w-4xl">
          <h2 id="stockholm-pris" className="display scroll-mt-28 text-3xl font-bold text-porcelain sm:text-5xl">Vad kostar ett besök på 65 m²?</h2>
          <p className="iboren-text-muted-dark mt-5 leading-7">
            Jämför samma möblerade bostad med tre rum och ett badrum. Exemplet gäller normalt skick, markplan, enkel åtkomst och parkering,
            eget städmaterial och inga husdjur, tillval eller tidstillägg. Beloppen är uppskattningar inklusive moms.
          </p>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            {examples.map(({ label, estimate }) => (
              <div key={label} className="iboren-card-glass rounded-3xl p-6">
                <dt className="iboren-gold-accent font-bold">{label}</dt>
                <dd className="mt-3 text-porcelain">
                  <strong className="text-3xl">{formatSek(estimate.afterRut)}</strong> efter RUT
                  <span className="iboren-text-muted-dark mt-2 block">{formatSek(estimate.beforeRut)} före RUT per besök</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="iboren-text-muted-dark mt-5 leading-7">
            RUT gäller bara godkänd arbetskostnad om du uppfyller villkoren och har avdrag kvar.
            Ange om vi ska ta med material och om hiss eller parkering saknas. Vi bekräftar slutpriset med dig.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={quoteRequestHref("sv", context)} className="btn-primary">Be om offert utan konto</Link>
            <Link href={quotePriceHref("sv", context)} className="btn-secondary">Beräkna mitt pris</Link>
            <a href={businessPhone.href} className="iboren-gold-accent inline-flex min-h-11 items-center font-bold underline underline-offset-4">Ring {businessPhone.label}</a>
          </div>
          <p className="iboren-text-muted-dark mt-7 leading-7">
            Ska bostaden lämnas över? Se <Link href="/flyttstadning-stockholm" className="iboren-gold-accent underline underline-offset-4">flyttstädning i Stockholm</Link>.
            För enbart glas finns <Link href="/fonsterputs-stockholm" className="iboren-gold-accent underline underline-offset-4">fönsterputs i Stockholm</Link>.
          </p>
        </div>
      </section>
    </LocalServicePage>
  );
}
