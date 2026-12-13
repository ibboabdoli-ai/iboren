import { publicPageMetadata } from "../lib/siteMetadata";
import type { Metadata } from "next";
import LocalServicePage from "../LocalServicePage";

import { formatSek } from "../lib/pricingCalculator";
import { windowCleaningExamples } from "../lib/windowCleaningExamples";

const smallExample = windowCleaningExamples[0].estimate;
const faq = [
  { q: "Vad kostar fönsterputs i Stockholm?", a: "Priset beror på antal fönster, storlek, åtkomst, våningsplan och skick. Iborens prisberäknare ger en första indikation." },
  { q: "Gäller RUT för fönsterputs i Stockholm?", a: "Ja, fönsterputs för privatpersoner kan normalt omfattas av RUT på arbetskostnaden om Skatteverkets villkor uppfylls." },
  { q: "Kan fönsterputs kombineras med hemstädning?", a: "Ja, du kan ange fönsterputs som tillval eller välja fönsterputs som egen tjänst i förfrågan." },
  { q: "Behöver jag vara hemma?", a: "Det beror på uppdragets upplägg, åtkomst och nyckelhantering. Iboren bekräftar praktiska detaljer innan uppdraget utförs." }
];

export const metadata: Metadata = publicPageMetadata("/fonsterputs-stockholm", {
  title: "Fönsterputs Stockholm | Pris med RUT | Iboren",
  description: "Se pris för 8 fönster före och efter RUT. Välj vilka sidor du vill få putsade och be om offert för fönsterputs i Stockholm utan konto.",
  keywords: ["fönsterputs Stockholm", "putsa fönster Stockholm", "fönsterputs pris Stockholm", "RUT fönsterputs Stockholm"],
});

export default function Page() {
  return (
    <LocalServicePage
      city="Stockholm" service="Fönsterputs" slug="fonsterputs-stockholm"
      title="Fönsterputs i Stockholm"
      description="Fönsterputs i Stockholm med prisindikation, RUT-avdrag och enkel bokningsförfrågan online."
      intro="Vilka fönster går att öppna inåt? Ange antal fönster, vilka sidor du vill ha putsade och om någon ruta är svår att nå."
      leadPriceExample={`8 fönster på båda sidor, ${formatSek(smallExample.afterRut)} efter RUT eller ${formatSek(smallExample.beforeRut)} före RUT, inklusive moms. Gäller markplan, normalt skick och enkel åtkomst utan tillval.`}
      priceText="Antal fönster, spröjs och åtkomst påverkar priset. Ange inglasad balkong separat. Vi bekräftar omfattning och pris före bokning."
      bullets={["För lägenhet, villa och radhus", "RUT för privatpersoner", "Kan bokas separat eller som tillval", "Tydligt underlag innan bekräftelse"]}
      included={["Fönsterputs enligt överenskommen omfattning", "Bedömning utifrån åtkomst, fönstertyp och skick", "Möjlighet att kombinera med hemstädning eller flyttstädning", "Slutpris och praktiska detaljer bekräftas innan uppdraget utförs"]}
      faq={faq}
    />
  );
}
