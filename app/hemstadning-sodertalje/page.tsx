import type { Metadata } from "next";
import Link from "next/link";
import LocalServicePage from "../LocalServicePage";
import { suppliesFeeSek } from "../lib/cleaningSupplies";
import { estimatePrice, formatSek, type PricingEstimateInput, type PricingFrequency } from "../lib/pricingCalculator";
import { quotePriceHref, quoteRequestHref } from "../lib/quoteRequest";
import { publicPageMetadata } from "../lib/siteMetadata";

const context = { service: "Hemstädning", area: "Södertälje" };
const description = "Hemstädning i Södertälje vid ett tillfälle eller återkommande. Se prisexempel med RUT, vad som ingår och materialkostnad. Skicka en förfrågan utan konto.";

export const metadata: Metadata = publicPageMetadata("/hemstadning-sodertalje", {
  title: "Hemstädning i Södertälje – Pris & städhjälp | Iboren",
  description,
  keywords: ["hemstädning Södertälje", "städhjälp Södertälje", "städfirma Södertälje", "RUT hemstädning Södertälje"],
});

const exampleInput: PricingEstimateInput = {
  service: "Hemstädning", sqm: 65, rooms: 3, bathrooms: 1, frequency: "Engång",
  condition: "Normal", furnished: "Möblerad", pets: "Nej", floor: 0,
  elevator: "Ja", parking: "Ja", access: "Normal", shortNotice: "Nej", weekend: "Nej",
  windows: 0, windowSide: "Båda sidor", balconyGlass: "Nej", officeVisits: 1,
  officeToilets: 1, kitchen: "Ja", selectedAddOns: [], useRut: true, supplies: "customer"
};
const frequencies: { label: string; value: PricingFrequency }[] = [
  { label: "Ett enstaka besök", value: "Engång" },
  { label: "Varannan vecka", value: "Varannan vecka" }
];

export default function Page() {
  const examples = frequencies.map(({ label, value }) => ({
    label, estimate: estimatePrice({ ...exampleInput, frequency: value })
  }));
  const recurringPrice = formatSek(examples[1].estimate.afterRut);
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
      a: "Ja. Du kan önska ett enstaka besök, varje vecka, varannan vecka eller var fjärde vecka. Vi bekräftar ett upplägg och tider tillsammans med dig innan bokningen blir bindande."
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
      city="Södertälje" service="Hemstädning" slug="hemstadning-sodertalje"
      eyebrow="Hemstädning Södertälje" title="Hemstädning i Södertälje"
      description={description}
      intro="Få hjälp med kök, badrum och vardagsytor hemma i Södertälje. Önska ett enstaka besök eller återkommande städning, beräkna priset och skicka en förfrågan utan konto. Vi bekräftar omfattning, tid och slutpris med dig före bokning."
      priceText={`Exempel: ${recurringPrice} per besök efter RUT för 65 m² varannan vecka med egna städmaterial, inklusive moms. Se förutsättningarna nedan. Slutpriset bekräftas före bokning.`}
      rutText="RUT gäller godkänd arbetskostnad om du uppfyller villkoren och har avdrag kvar."
      bullets={[
        "För lägenheter och villor i Södertälje",
        "Ett enstaka besök eller återkommande hjälp",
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
          <h2 id="hemstadning-price-examples" className="display mt-3 text-4xl font-bold text-porcelain md:text-6xl">Prisexempel för ett hem på 65 m².</h2>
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
          <Link href={quotePriceHref("sv", context)} className="btn-primary mt-7">Beräkna pris för ditt hem</Link>
        </div>
      </section>

      <section className="iboren-page-dark py-16" aria-labelledby="hemstadning-first-visit">
        <div className="luxe-container max-w-4xl">
          <h2 id="hemstadning-first-visit" className="display text-4xl font-bold text-porcelain md:text-6xl">Inför första besöket.</h2>
          <ul className="iboren-text-muted-dark mt-6 list-disc space-y-3 pl-5 leading-7">
            <li>Ange bostadens yta, antal rum och badrum, önskat datum och hur ofta du vill ha hjälp.</li>
            <li>Berätta om husdjur, parkering, hiss och hur vi får tillträde till bostaden.</li>
            <li>Välj städmaterial och ange eventuella tillval eller ytor som behöver extra omsorg.</li>
            <li>Vi stämmer av omfattning, tid och slutpris med dig innan bokningen blir bindande.</li>
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href={quoteRequestHref("sv", context)} className="btn-primary">Skicka förfrågan</Link>
            <a href="tel:+46760354141" className="btn-secondary">Ring 076-035 41 41</a>
          </div>
          <p className="iboren-text-muted-dark mt-8 leading-7">Behöver fönstren också putsas? Se prisexempel för <Link href="/fonsterputs-sodertalje" className="iboren-gold-accent underline underline-offset-4">fönsterputs i Södertälje</Link>. Ska du lämna bostaden? Läs om <Link href="/flyttstadning-sodertalje" className="iboren-gold-accent underline underline-offset-4">flyttstädning i Södertälje</Link>. Du kan också se <Link href="/stadning-sodertalje" className="iboren-gold-accent underline underline-offset-4">alla våra städtjänster i Södertälje</Link>.</p>
        </div>
      </section>
    </LocalServicePage>
  );
}
