import { publicPageMetadata } from "../lib/siteMetadata";
import type { Metadata } from "next";
import LocalServicePage from "../LocalServicePage";

const faq = [
  { q: "Vad kostar kontorsstädning i Stockholm?", a: "Kontorsstädning offereras normalt utifrån lokalens storlek, frekvens, typ av ytor och önskade tider. Prisindikationen visas som företagspris, ofta per månad." },
  { q: "Gäller RUT för kontorsstädning i Stockholm?", a: "Nej, kontorsstädning för företag omfattas normalt inte av RUT. Priset visas som företagspris/offert." },
  { q: "Kan vi boka återkommande kontorsstädning?", a: "Ja, ange lokalens storlek, önskad frekvens, område och kontaktuppgifter så återkommer Iboren." },
  { q: "Kan städningen ske utanför kontorstid?", a: "Det kan ofta diskuteras beroende på lokal, nyckelhantering och schema. Ange önskat tidsfönster i förfrågan." }
];

export const metadata: Metadata = publicPageMetadata("/kontorsstadning-stockholm", {
  title: "Kontorsstädning Stockholm | Företagsstädning | Iboren",
  description: "Beräkna månadspris för kontorsstädning i Stockholm. Ange yta och antal besök per vecka och be om en offert för ert företag.",
  keywords: ["kontorsstädning Stockholm", "företagsstädning Stockholm", "städfirma företag Stockholm", "kontorsstäd Stockholm"],
});

export default function Page() {
  return (
    <LocalServicePage
      city="Stockholm" service="Kontorsstädning" slug="kontorsstadning-stockholm"
      title="Kontorsstädning i Stockholm"
      description="Kontorsstädning i Stockholm med tydlig förfrågan, företagspris och återkommande service."
      intro="Vill ni ha entré och toaletter städade oftare än mötesrummen? Beskriv vilka ytor ni använder mest och när vi kan komma till kontoret i Stockholm."
      priceText="Räkna på månadskostnaden med lokalens yta, antal besök per vecka, toaletter och pentry. Vi stämmer av tillträde, tider och slutpris med er."
      bullets={["För kontor och företagslokaler", "Återkommande service", "Företagspris/offert", "Tydlig förfrågan online"]}
      included={["Kontorsytor, entré, mötesrum och gemensamma ytor enligt överenskommelse", "Frekvens och tidsfönster anpassas efter verksamhetens behov", "Företagspris utan RUT", "Offert bekräftas innan uppdraget startar"]}
      faq={faq}
    />
  );
}
