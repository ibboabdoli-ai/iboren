import type { Metadata } from "next";
import Link from "next/link";
import LocalServicePage from "../LocalServicePage";
import { businessPhone } from "../lib/businessContact";
import { suppliesFeeSek } from "../lib/cleaningSupplies";
import { homeCleaningExamples as examples } from "../lib/homeCleaningExamples";
import { formatSek } from "../lib/pricingCalculator";
import { quotePriceHref, quoteRequestHref } from "../lib/quoteRequest";
import { publicPageMetadata } from "../lib/siteMetadata";

const context = { service: "Hemstädning", area: "Södertälje" };
const recurringPrice = formatSek(examples[1].estimate.afterRut);
const description = `Hemstädning i Södertälje för 65 m² med eget material. Prisexempel varannan vecka: ${recurringPrice} per besök efter RUT. Jämför med ett enstaka besök.`;

export const metadata: Metadata = publicPageMetadata("/hemstadning-sodertalje", {
  title: "Hemstädning i Södertälje – Priser per besök med RUT | Iboren",
  description,
  keywords: ["hemstädning Södertälje", "städhjälp Södertälje", "städfirma Södertälje", "RUT hemstädning Södertälje"],
});

export default function Page() {
  const suppliesPrice = formatSek(suppliesFeeSek);
  const faq = [
    {
      q: "Vad kostar hemstädning i Södertälje?",
      a: `För exempelbostaden på 65 m² med tre rum och ett badrum blir prisindikationen ${recurringPrice} per besök varannan vecka efter RUT, inklusive moms, med egna städmaterial. Bostadens skick, tillval och åtkomst påverkar priset. Se förutsättningarna i prisexemplet; slutpriset bekräftas före bokning.`
    },
    {
      q: "Behöver jag ha egna städmaterial?",
      a: `Du kan välja egna städmaterial eller att Iboren tar med dem. Med egna material behöver dammsugare, mopp, hink och rengöringsmedel finnas på plats. Iborens material kostar ${suppliesPrice} extra per besök inklusive moms och omfattas inte av RUT.`
    },
    {
      q: "Kan jag få hjälp en gång eller återkommande?",
      a: "Ja. Välj Engång om du vill börja med ett separat, betalt besök. Efteråt kan vi komma överens om en tid varannan vecka, vad som ska ingå och priset per besök. Ett enstaka besök innebär ingen automatisk fortsättning."
    },
    {
      q: "Ingår ugn, kyl/frys och fönsterputs?",
      a: "De är tillval som du kan ange i förfrågan. De ingår inte automatiskt i vanlig hemstädning. Vi går igenom önskemålen och bekräftar omfattning och pris före besöket."
    },
    {
      q: "Är förfrågan bindande och behöver jag ett konto?",
      a: "Du kan skicka en förfrågan utan konto. Den är inte bindande direkt: Iboren bekräftar tid, omfattning och slutpris med dig innan uppdraget blir bindande."
    }
  ];

  return (
    <LocalServicePage
      city="Södertälje" service="Hemstädning" slug="hemstadning-sodertalje" title="Hemstädning i Södertälje"
      description={description}
      intro="Jämför ett enstaka besök med städning varannan vecka. Vi bekräftar pris och tid före bokning."
      leadPriceExample={`65 m² varannan vecka, ${recurringPrice} efter RUT eller ${formatSek(examples[1].estimate.beforeRut)} före RUT per besök, inklusive moms. Tre rum, ett badrum och eget städmaterial, utan tillval.`}
      priceText="Jämför ett enstaka besök med städning varannan vecka längre ner. Du väljer om vi ska ta med städmaterial."
      bullets={[
        "För lägenheter och villor i Södertälje",
        "Börja med ett betalt besök eller fråga om städning varannan vecka",
        "Omfattning och pris bekräftas före bokning",
        "Välj egna städmaterial eller Iborens material"
      ]}
      included={[
        "Dammsugning och avtorkning av tillgängliga vardagsytor enligt överenskommelse",
        "Kök och badrum utifrån överenskommen omfattning",
        "Tillval som ugn, kyl/frys, balkong, skåp och fönsterputs kan läggas till i förfrågan"
      ]}
      faq={faq}
    >
      <section className="iboren-section-dark py-16" aria-labelledby="hemstadning-price-examples">
        <div className="luxe-container max-w-4xl">
          <p className="iboren-gold-accent text-[11px] font-bold uppercase tracking-[.38em]">Pris & upplägg</p>
          <h2 id="hemstadning-price-examples" className="scroll-mt-28 display mt-3 text-4xl font-bold text-porcelain md:text-6xl">Prisexempel för ett hem på 65 m².</h2>
          <p className="iboren-text-muted-dark mt-5 leading-8">Exemplet gäller en möblerad bostad med tre rum och ett badrum. Priserna är per besök, inklusive moms.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {examples.map(({ label, estimate }) => (
              <article key={label} className="iboren-card-glass rounded-[2rem] p-6">
                <h3 className="iboren-gold-accent text-lg font-bold">{label}</h3>
                <p className="mt-4 text-4xl font-bold text-porcelain">{formatSek(estimate.afterRut)}</p>
                <p className="iboren-text-muted-dark mt-2">per besök efter RUT</p>
                <p className="iboren-text-muted-dark mt-4 text-sm">{formatSek(estimate.beforeRut)} före RUT</p>
              </article>
            ))}
          </div>
          <p className="iboren-text-muted-dark mt-6 text-sm leading-7">Förutsättningar: normalt skick, inga husdjur eller tillval, normal åtkomst och parkering. Inget kort varsel eller helg-/kvällstillägg. Du tillhandahåller städmaterial. RUT förutsätter att du uppfyller villkoren och har avdrag kvar. Detta är en uppskattning; vi bekräftar slutpriset före bokning.</p>
          <p className="iboren-text-muted-dark mt-4 leading-7">Vill du att Iboren tar med städmaterial? Det kostar {suppliesPrice} extra per besök inklusive moms. Materialkostnaden får inget RUT-avdrag.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={quotePriceHref("sv", context)} className="btn-primary">Beräkna mitt pris</Link>
            <Link href={quoteRequestHref("sv", context)} className="btn-secondary">Be om offert utan konto</Link>
          </div>
        </div>
      </section>

      <section className="iboren-page-dark py-16" aria-labelledby="hemstadning-first-visit">
        <div className="luxe-container max-w-4xl">
          <h2 id="hemstadning-first-visit" className="display text-4xl font-bold text-porcelain md:text-6xl">Från första besök till städning varannan vecka</h2>
          <ul className="iboren-text-muted-dark mt-6 list-disc space-y-3 pl-5 leading-7">
            <li>Välj Engång för ett separat första besök. Ange yta, antal rum och badrum samt önskat datum.</li>
            <li>Berätta om husdjur, parkering, hiss och hur vi får tillträde till bostaden.</li>
            <li>Välj städmaterial och ange eventuella tillval eller ytor som behöver extra omsorg.</li>
            <li>Vi bekräftar omfattning, tid och pris tillsammans. Efter besöket bestämmer du om du vill gå vidare med ett återkommande upplägg.</li>
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href={quoteRequestHref("sv", context)} className="btn-primary">Skicka förfrågan</Link>
            <a href={businessPhone.href} className="btn-secondary">Ring {businessPhone.label}</a>
          </div>
          <p className="iboren-text-muted-dark mt-8 leading-7">Behöver fönstren också putsas? Se prisexempel för <Link href="/fonsterputs-sodertalje" className="iboren-gold-accent underline underline-offset-4">fönsterputs i Södertälje</Link>. Ska du lämna bostaden? Läs om <Link href="/flyttstadning-sodertalje" className="iboren-gold-accent underline underline-offset-4">flyttstädning i Södertälje</Link>. Du kan också se <Link href="/stadning-sodertalje" className="iboren-gold-accent underline underline-offset-4">alla våra städtjänster i Södertälje</Link>.</p>
        </div>
      </section>
    </LocalServicePage>
  );
}
