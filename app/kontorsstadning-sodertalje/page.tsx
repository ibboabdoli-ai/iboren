import { publicPageMetadata } from "../lib/siteMetadata";
import type { Metadata } from "next";
import LocalServicePage from "../LocalServicePage";

const faq = [
  { q: "Vad kostar kontorsstädning i Södertälje?", a: "Kontorsstädning offereras normalt utifrån lokalens storlek, frekvens, typ av ytor och önskade tider. Prisindikationen visas som företagspris, ofta per månad." },
  { q: "Gäller RUT för kontorsstädning?", a: "Nej, kontorsstädning för företag omfattas normalt inte av RUT. Priset visas som företagspris/offert." },
  { q: "Kan vi boka återkommande kontorsstädning?", a: "Ja, ange lokalens storlek, önskad frekvens, område och kontaktuppgifter så återkommer Iboren." },
  { q: "Kan städningen ske utanför kontorstid?", a: "Det kan ofta diskuteras beroende på lokal, nyckelhantering och schema. Ange önskat tidsfönster i förfrågan." }
];

export const metadata: Metadata = publicPageMetadata("/kontorsstadning-sodertalje", {
  title: "Kontorsstädning Södertälje | Företagsstädning | Iboren",
  description: "Beräkna månadspris för kontorsstädning i Södertälje. Ange yta och antal besök per vecka och be om en offert för ert företag.",
  keywords: ["kontorsstädning Södertälje", "företagsstädning Södertälje", "städfirma företag Södertälje", "kontorsstäd Södertälje"],
});

export default function Page() {
  return (
    <LocalServicePage
      city="Södertälje" service="Kontorsstädning" slug="kontorsstadning-sodertalje"
      title="Kontorsstädning i Södertälje"
      description="Kontorsstädning i Södertälje med tydlig förfrågan, företagspris och återkommande service."
      intro="Hur ofta behöver ni städning av arbetsplatser, mötesrum och pentry? Ange yta och önskade tider så tar vi fram en offert för ert kontor i Södertälje."
      priceText="Räkna på månadskostnaden med lokalens yta, antal besök per vecka, toaletter och pentry. Vi stämmer av tillträde, tider och slutpris med er."
      bullets={["För kontor och företagslokaler", "Återkommande service", "Företagspris/offert", "Tydlig förfrågan online"]}
      included={["Kontorsytor, entré, mötesrum och gemensamma ytor enligt överenskommelse", "Frekvens och tidsfönster anpassas efter verksamhetens behov", "Företagspris utan RUT", "Offert bekräftas innan uppdraget startar"]}
      faq={faq}
    />
  );
}
