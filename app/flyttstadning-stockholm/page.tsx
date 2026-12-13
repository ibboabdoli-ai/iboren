import type { Metadata } from "next";
import Link from "next/link";
import LocalServicePage from "../LocalServicePage";
import { estimatePrice, formatSek } from "../lib/pricingCalculator";
import { quotePriceHref, quoteRequestHref } from "../lib/quoteRequest";
import { publicPageMetadata } from "../lib/siteMetadata";

const context = { service: "Flyttstädning", area: "Stockholm" };
const examples = [
  { sqm: 35, rooms: 1 },
  { sqm: 65, rooms: 3 },
  { sqm: 95, rooms: 4 },
].map(({ sqm, rooms }) => ({
  sqm,
  rooms,
  estimate: estimatePrice({
    service: "Flyttstädning", sqm, rooms, bathrooms: 1,
    frequency: "Engång", condition: "Normal", furnished: "Tom bostad",
    pets: "Nej", floor: 0, elevator: "Ja", parking: "Ja", access: "Normal",
    shortNotice: "Nej", weekend: "Nej", windows: 0,
    windowSide: "Båda sidor", balconyGlass: "Nej", officeVisits: 1,
    officeToilets: 1, kitchen: "Ja", selectedAddOns: [], useRut: true,
  }),
}));
const mediumExample = examples[1].estimate;
const description = `Flyttstädning i Stockholm för en tom bostad på 65 m² utan tillval. Prisexempel efter RUT: ${formatSek(mediumExample.afterRut)}. Jämför 35, 65 och 95 m² och be om offert.`;

export const metadata: Metadata = publicPageMetadata("/flyttstadning-stockholm", {
  title: "Flyttstädning i Stockholm – Pris för 35, 65 och 95 m² | Iboren",
  description,
});

export default function Page() {
  const faq = [
    { q: "Vad kostar flyttstädning i Stockholm?", a: `För exempelbostaden på 65 m² med tre rum och ett badrum visar vår kalkylator ${formatSek(mediumExample.beforeRut)} före RUT och ${formatSek(mediumExample.afterRut)} efter RUT, inklusive moms. Exemplet gäller en tom bostad i normalt skick, utan tillval eller åtkomst- och tidstillägg. Se samtliga förutsättningar i prisexemplen. Vi bekräftar ditt slutpris före bokning.` },
    { q: "Ingår fönster, ugn och kyl/frys?", a: "Fönsterputs, ugn, kyl/frys, skåp och balkong finns som tillval i prisberäknaren. Välj det du behöver och ange eventuella krav från hyresvärden eller köparen. Vi stämmer av vad som ingår i just din offert." },
    { q: "Måste lägenheten vara tom?", a: "Ange om bostaden är tom eller möblerad vid städningen. Kvarvarande möbler påverkar åtkomliga ytor, tidsåtgång och pris. Prisexemplen på den här sidan gäller en tömd bostad." },
    { q: "Hur planerar jag städningen inför nyckelöverlämning?", a: "Ange när flytten är klar och när besiktning eller nyckelöverlämning ska ske. Berätta om hiss, våningsplan och parkering. Vi återkommer om tillgängliga tider och kommer överens om tillträdet separat." },
    { q: "Kan jag få RUT-avdrag för flyttstädningen?", a: "RUT kan gälla godkänd arbetskostnad om du uppfyller Skatteverkets villkor och har avdrag kvar. Material, resor och andra kostnader ger inte rätt till RUT. Prisberäknaren visar uppskattningen både före och efter avdrag." },
    { q: "Är förfrågan en bindande bokning?", a: "Nej. Du kan skicka en förfrågan utan konto. Vi stämmer av omfattning, tid och slutpris med dig innan bokningen blir bindande." },
  ];

  return (
    <LocalServicePage
      city="Stockholm"
      service="Flyttstädning"
      slug="flyttstadning-stockholm"
      title="Flyttstädning i Stockholm"
      description={description}
      intro="När blir bostaden tom och när ska du lämna nycklarna? Ange båda tiderna i din förfrågan så stämmer vi av när vi kan städa."
      leadPriceExample={`65 m², ${formatSek(mediumExample.afterRut)} efter RUT eller ${formatSek(mediumExample.beforeRut)} före RUT, inklusive moms. Tom bostad med tre rum och ett badrum i normalt skick, utan tillval.`}
      priceText="Jämför 35, 65 och 95 m² längre ner. Välj till exempel ugn eller fönsterputs som tillval när du räknar på ditt hem."
      bullets={[
        "Pris utifrån bostadens yta, skick och tillval",
        "Önskat datum före besiktning eller överlämning",
        "Förfrågan utan konto",
        "Omfattning och slutpris bekräftas före bokning",
      ]}
      included={[
        "Kök och badrum enligt den omfattning vi kommer överens om.",
        "Golv och andra åtkomliga ytor i bostaden enligt offerten.",
        "Fönsterputs, ugn, kyl/frys, skåp och balkong kan väljas som tillval.",
        "Berätta om särskilda krav inför besiktningen så att de kan stämmas av före bokning.",
      ]}
      faq={faq}
    >
      <section className="iboren-section-dark py-16" aria-labelledby="move-out-price-examples">
        <div className="luxe-container max-w-5xl">
          <p className="iboren-gold-accent text-[11px] font-bold uppercase tracking-[.38em]">Pris för flyttstädning</p>
          <h2 id="move-out-price-examples" className="scroll-mt-28 display mt-3 text-4xl font-bold text-porcelain md:text-6xl">Vad kostar ditt flyttstäd?</h2>
          <p className="iboren-text-muted-dark mt-5 leading-8">Tre exempel från vår prisberäknare för tomma bostäder med ett badrum. Beloppen är avrundade uppskattningar inklusive moms, inte fasta offerter.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {examples.map(({ sqm, rooms, estimate }) => (
              <article key={sqm} className="iboren-card-glass rounded-[2rem] p-6">
                <h3 className="iboren-gold-accent text-xl font-bold">{sqm} m² · {rooms} rum</h3>
                <p className="mt-5 text-4xl font-bold text-porcelain">{formatSek(estimate.afterRut)}</p>
                <p className="iboren-text-muted-dark mt-2">efter RUT, om du har rätt till avdrag</p>
                <p className="iboren-text-muted-dark mt-4 text-sm">{formatSek(estimate.beforeRut)} före RUT</p>
              </article>
            ))}
          </div>
          <p className="iboren-text-muted-dark mt-6 text-sm leading-7">Förutsättningar: normalt skick, ett badrum, inga husdjur eller tillval, markplan, normal åtkomst och parkering. Inget kort varsel eller helg-/kvälls- eller helgdagstillägg. Exemplen räknar bara arbetskostnad; eventuella material-, rese- och övriga kostnader stäms av i offerten och får inget RUT-avdrag. Vi bekräftar slutpriset före bokning.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={quotePriceHref("sv", context)} className="btn-primary">Beräkna mitt pris</Link>
            <Link href={quoteRequestHref("sv", context)} className="btn-secondary">Be om offert utan konto</Link>
          </div>
          <p className="iboren-text-muted-dark mt-5 text-sm">Läs <a href="https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete/safungerarrutavdraget.html" className="iboren-gold-accent underline underline-offset-4">Skatteverkets villkor för RUT</a>.</p>
        </div>
      </section>

      <section className="iboren-page-dark py-16" aria-labelledby="move-out-preparation">
        <div className="luxe-container max-w-4xl">
          <h2 id="move-out-preparation" className="display text-4xl font-bold text-porcelain md:text-6xl">Planera flyttstädningen i Stockholm.</h2>
          <ol className="iboren-text-muted-dark mt-6 list-decimal space-y-4 pl-5 leading-8">
            <li>Ange adress, postnummer, yta, antal rum och badrum samt när bostaden blir tillgänglig.</li>
            <li>Berätta om våningsplan, hiss och möjlighet att parkera eller lasta av. Det hjälper oss att bedöma åtkomst och tid.</li>
            <li>Välj tillval och ange när besiktningen eller nyckelöverlämningen ska ske. Vi stämmer av önskemålen och tillgängliga tider.</li>
            <li>Kom överens med oss om omfattning, pris och tillträde före städningen. Läs vår <Link href="/blogg/checklista-infor-flytt" className="iboren-gold-accent underline underline-offset-4">checklista inför flytt</Link> för fler förberedelser.</li>
          </ol>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href={quoteRequestHref("sv", context)} className="btn-primary">Skicka förfrågan för Stockholm</Link>
            <a href="tel:+46760354141" className="btn-secondary">Ring 076-035 41 41</a>
          </div>
          <p className="iboren-text-muted-dark mt-8 leading-7">Behöver du hjälp i Södertälje? Se <Link href="/flyttstadning-sodertalje" className="iboren-gold-accent underline underline-offset-4">flyttstädning i Södertälje</Link>. Ska du bo kvar kan du läsa om <Link href="/hemstadning-stockholm" className="iboren-gold-accent underline underline-offset-4">hemstädning i Stockholm</Link>.</p>
        </div>
      </section>
    </LocalServicePage>
  );
}
