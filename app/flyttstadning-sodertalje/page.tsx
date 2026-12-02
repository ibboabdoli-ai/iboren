import type { Metadata } from "next";
import Link from "next/link";
import LocalServicePage from "../LocalServicePage";
import { estimatePrice, formatSek } from "../lib/pricingCalculator";
import { publicPageMetadata } from "../lib/siteMetadata";

const city = "Södertälje";
const service = "Flyttstädning";
const slug = "flyttstadning-sodertalje";
const description = "Dags för flyttstäd i Södertälje? Se prisexempel före och efter RUT, vad som kan ingå och hur du förbereder bostaden. Skicka en förfrågan utan konto.";

export const metadata: Metadata = publicPageMetadata("/flyttstadning-sodertalje", {
  title: "Flyttstädning i Södertälje – Pris & checklista | Iboren",
  description,
});

const faq = [
  { q: "Vad kostar flyttstädning i Södertälje?", a: "Priset beror framför allt på bostadens yta, skick, antal badrum och vilka tillval du behöver. Prisberäknaren ger en uppskattning. Vi bekräftar omfattning, tid och slutpris innan du bokar." },
  { q: "Ingår fönsterputs i flyttstäd?", a: "Ange fönsterputs som tillval och berätta hur många fönster det gäller. Nämn om fönster är svåråtkomliga eller om du har en inglasad balkong, så kan vi stämma av det i offerten." },
  { q: "Måste bostaden vara tömd?", a: "Ange om bostaden är tom eller möblerad när den ska städas. Det påverkar vilka ytor vi kommer åt, hur lång tid arbetet tar och vilket pris du får." },
  { q: "Kan jag önska en tid före besiktningen?", a: "Ja. Ange när bostaden blir tillgänglig och när besiktningen eller nyckelöverlämningen är. Vi återkommer om vilka tider som finns." },
  { q: "Gäller RUT för flyttstädning?", a: "Flyttstädning kan ge rätt till RUT om Skatteverkets villkor är uppfyllda. Avdraget gäller arbetskostnaden. Material och resor räknas inte in." }
];

const checklist = [
  "Ange adress, bostadens yta, antal rum och antal badrum.",
  "Berätta när bostaden blir tillgänglig och när nycklarna ska lämnas över.",
  "Säg om bostaden är tömd och berätta om tillgång till hiss och parkering. Vi stämmer av nycklar och tillträde separat.",
  "Nämn önskade tillval och eventuella krav från hyresvärden eller köparen."
];

export default function Page() {
  const example = estimatePrice({
    service, sqm: 65, rooms: 3, bathrooms: 1, frequency: "Engång", condition: "Normal",
    furnished: "Tom bostad", pets: "Nej", floor: 0, elevator: "Ja", parking: "Ja",
    access: "Normal", shortNotice: "Nej", weekend: "Nej", windows: 8,
    windowSide: "Båda sidor", balconyGlass: "Nej", officeVisits: 1, officeToilets: 1,
    kitchen: "Ja", selectedAddOns: [], useRut: true
  });
  const priceText = `För en tömd lägenhet på 65 m² (tre rum, ett badrum, normalt skick och inga tillval) visar kalkylatorn ${formatSek(example.beforeRut)} före RUT och ${formatSek(example.afterRut)} om du har rätt till RUT. Beloppen är exempel inklusive moms. Vi bekräftar ditt slutpris före bokning.`;

  return (
    <LocalServicePage
      city={city}
      service={service}
      slug={slug}
      eyebrow="Städning inför överlämning"
      title="Flyttstädning i Södertälje"
      description={description}
      intro="Ska du lämna en lägenhet eller villa i Södertälje? Beräkna priset för ditt flyttstäd före och efter RUT. Skicka sedan önskat datum och vad som behöver städas, så stämmer vi av pris och tid före bokning."
      priceText={priceText}
      rutText="RUT kan gälla arbetskostnaden om Skatteverkets villkor är uppfyllda."
      bullets={["Beräkna pris utifrån bostadens yta och skick", "Ange datum för besiktning eller överlämning", "Skicka förfrågan utan konto"]}
      included={[
        "Kök och badrum enligt det vi kommer överens om inför städningen.",
        "Golv och andra åtkomliga ytor i bostaden enligt offerten.",
        "Ange fönsterputs, ugn, kyl/frys, skåp och balkong som tillval när du behöver dem.",
      ]}
      faq={faq}
    >
      <section className="iboren-page-dark pb-16">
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
