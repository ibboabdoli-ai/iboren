import type { Metadata } from "next";
import Link from "next/link";
import LocalServicePage from "../LocalServicePage";
import { moveOutExample as example } from "../lib/moveOutExample";
import { estimatePrice, formatSek } from "../lib/pricingCalculator";
import { quotePriceHref } from "../lib/quoteRequest";
import { publicPageMetadata } from "../lib/siteMetadata";

const city = "Södertälje";
const service = "Flyttstädning";
const slug = "flyttstadning-sodertalje";
const description = "Se prisexempel för flyttstädning i Södertälje med och utan RUT. Ange bostadens storlek och önskat datum och be om offert utan konto.";

export const metadata: Metadata = publicPageMetadata("/flyttstadning-sodertalje", {
  title: "Flyttstädning i Södertälje – Be om offert | Iboren",
  description,
});

const priceExamples = [
  { sqm: 35, rooms: 1 },
  { sqm: 65, rooms: 3 },
  { sqm: 95, rooms: 4 },
].map(({ sqm, rooms }) => ({
  sqm,
  rooms,
  estimate: sqm === 65 ? example : estimatePrice({
    service, sqm, rooms, bathrooms: 1, frequency: "Engång", condition: "Normal",
    furnished: "Tom bostad", pets: "Nej", floor: 0, elevator: "Ja", parking: "Ja",
    access: "Normal", shortNotice: "Nej", weekend: "Nej", windows: 0,
    windowSide: "Båda sidor", balconyGlass: "Nej", officeVisits: 1, officeToilets: 1,
    kitchen: "Ja", selectedAddOns: [], useRut: true,
  }),
}));

const faq = [
  { q: "Vad kostar flyttstädning i Södertälje?", a: "Priset beror framför allt på bostadens yta, skick, antal badrum och vilka tillval du behöver. Prisberäknaren ger en uppskattning. Vi bekräftar omfattning, tid och slutpris innan du bokar." },
  { q: "Ingår fönsterputs i flyttstäd?", a: "Ange fönsterputs som tillval och berätta hur många fönster det gäller. Nämn om fönster är svåråtkomliga eller om du har en inglasad balkong, så kan vi stämma av det i offerten." },
  { q: "Hur lägger jag till ugn, kyl eller balkong?", a: "Ange det du behöver hjälp med som tillval eller i meddelandet i förfrågan. Iboren går igenom vad som ingår och vad eventuella tillval kostar i offerten före bokning." },
  { q: "Måste bostaden vara tömd?", a: "Ange om bostaden är tom eller möblerad när den ska städas. Det påverkar vilka ytor vi kommer åt, hur lång tid arbetet tar och vilket pris du får." },
  { q: "Kan jag önska en tid före besiktningen?", a: "Ja. Ange när bostaden blir tillgänglig och när besiktningen eller nyckelöverlämningen är. Vi återkommer om vilka tider som finns." },
  { q: "Gäller RUT för flyttstädning?", a: "Flyttstädning kan ge rätt till RUT om Skatteverkets villkor är uppfyllda. Avdraget gäller arbetskostnaden. Material och resor räknas inte in." }
];

const checklist = [
  "Ange adress, bostadens yta, antal rum och antal badrum.",
  "Berätta när bostaden blir tillgänglig och när nycklarna ska lämnas över.",
  "Säg om bostaden är tömd och berätta om tillgång till hiss och parkering. Vi stämmer av nycklar och tillträde separat. Skriv inte portkoder i förfrågan.",
  "Nämn önskade tillval och eventuella krav från hyresvärden eller köparen."
];

export default function Page() {
  const leadPriceExample = `65 m²: ${formatSek(example.afterRut)} efter RUT eller ${formatSek(example.beforeRut)} före RUT, inklusive moms. Exemplet gäller en tom lägenhet med tre rum, ett badrum, normalt skick och utan tillval. Tid och slutpris bekräftas före bokning.`;

  return (
    <LocalServicePage
      city={city}
      service={service}
      slug={slug}
      title="Flyttstädning i Södertälje"
      description={description}
      intro="Fyll i bostadens storlek och när du vill ha städningen. Skriv gärna när nycklarna ska lämnas och om du vill lägga till fönsterputs. Vi bekräftar vad som ingår, tid och pris innan du bokar."
      footerRequestLabel="Be om offert utan konto"
      leadPriceExample={leadPriceExample}
      priceText="Räkna på din egen bostad med yta, skick, antal badrum och eventuella tillval. Vi bekräftar vad som ingår och slutpriset innan du tackar ja."
      bullets={["Beräkna pris utifrån bostadens yta och skick", "Ange datum för besiktning eller överlämning", "Skicka förfrågan utan konto"]}
      included={[
        "Kök och badrum enligt det vi kommer överens om inför städningen.",
        "Golv och andra åtkomliga ytor i bostaden enligt offerten.",
        "Välj fönsterputs som tillval och ange antal fönster och åtkomst.",
        "Ange om du också vill ha rengöring inuti ugn, kyl/frys eller skåp, eller städning av balkong. Vi bekräftar tillval och pris i offerten.",
      ]}
      faq={faq}
    >
      <section className="iboren-section-dark py-16" aria-labelledby="flyttstad-prisexempel">
        <div className="luxe-container max-w-5xl">
          <h2 id="flyttstad-prisexempel" className="display text-3xl font-bold text-porcelain sm:text-4xl">Vad kostar flyttstädning i Södertälje?</h2>
          <p className="iboren-text-muted-dark mt-4 leading-7">Exemplen gäller tomma bostäder i normalt skick, med ett badrum, normal åtkomst och utan tillval eller tidstillägg. Beloppen är uppskattningar inklusive moms, inte fasta offerter.</p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {priceExamples.map(({ sqm, rooms, estimate }) => (
              <li key={sqm} className="iboren-card-glass min-w-0 rounded-[1.5rem] p-5">
                <h3 className="text-xl font-bold text-porcelain">{sqm} m² · {rooms} rum</h3>
                <p className="iboren-gold-accent mt-2 text-lg font-bold">{formatSek(estimate.afterRut)} efter RUT</p>
                <p className="iboren-text-muted-dark mt-1 text-sm">{formatSek(estimate.beforeRut)} före RUT</p>
              </li>
            ))}
          </ul>
          <p className="iboren-text-muted-dark mt-5 leading-7">Behöver du även fönsterputs, ugn, kyl/frys, skåp eller balkong? Lägg till det i beräkningen. Vi bekräftar vad som ingår, slutpriset och tiden innan du bokar.</p>
          <Link href={quotePriceHref("sv", { service, area: city })} className="btn-primary mt-5">Beräkna pris för din bostad</Link>
        </div>
      </section>
      <section className="iboren-page-dark py-16">
        <div className="luxe-container max-w-4xl">
          <div className="iboren-card-glass rounded-[2rem] p-6 sm:p-8">
            <h2 className="display text-3xl font-bold text-porcelain sm:text-4xl">Checklista inför ditt flyttstäd</h2>
            <ul className="iboren-text-muted-dark mt-5 list-disc space-y-3 pl-5 leading-7">
              {checklist.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <Link href="/blogg/checklista-infor-flytt" className="iboren-gold-accent mt-5 inline-flex font-bold underline underline-offset-4">
              Läs också vår checklista inför flytt
            </Link>
          </div>
        </div>
      </section>
    </LocalServicePage>
  );
}
