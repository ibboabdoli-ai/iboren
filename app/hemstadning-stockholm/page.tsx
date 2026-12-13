import { publicPageMetadata } from "../lib/siteMetadata";
import type { Metadata } from "next";
import LocalServicePage from "../LocalServicePage";

import { homeCleaningExamples as examples } from "../lib/homeCleaningExamples";
import { formatSek } from "../lib/pricingCalculator";

const recurringPrice = formatSek(examples[1].estimate.afterRut);
const faq = [
  { q: "Vad kostar hemstädning i Stockholm?", a: "Priset beror på bostadens storlek, antal badrum, frekvens, adress och tillval. Iborens prisberäknare ger en uppskattning före och efter RUT." },
  { q: "Gäller RUT för hemstädning i Stockholm?", a: "Ja, hemstädning för privatpersoner kan normalt omfattas av RUT om Skatteverkets villkor uppfylls. RUT gäller arbetskostnaden." },
  { q: "Kan jag boka återkommande hemstädning i Stockholm?", a: "Ja, du kan skicka förfrågan för engångsstädning, varje vecka, varannan vecka eller var fjärde vecka." },
  { q: "Är bokningen bindande direkt?", a: "Nej. Iboren återkommer och bekräftar tid, omfattning och pris innan uppdraget blir bindande." }
];

export const metadata: Metadata = publicPageMetadata("/hemstadning-stockholm", {
  title: "Hemstädning Stockholm | Pris med RUT | Iboren",
  description: "Boka hemstädning i Stockholm med tydlig prisindikation, RUT-avdrag och enkel bokningsförfrågan online hos Iboren.",
  keywords: ["hemstädning Stockholm", "städhjälp Stockholm", "städfirma Stockholm", "RUT hemstädning Stockholm"],
  openGraph: {
    title: "Hemstädning Stockholm | Pris med RUT | Iboren",
    description: "Boka hemstädning i Stockholm med tydlig prisindikation, RUT-avdrag och enkel bokningsförfrågan online hos Iboren.",
    url: "https://iboren.se/hemstadning-stockholm",
  },
});

export default function Page() {
  return (
    <LocalServicePage
      city="Stockholm" service="Hemstädning" slug="hemstadning-stockholm"
      title="Hemstädning i Stockholm"
      description="Hemstädning i Stockholm med prisindikation, RUT-avdrag och enkel bokningsförfrågan online."
      intro="Behöver du hjälp varje vecka eller bara ibland? Välj hur ofta vi ska komma och om du vill använda eget städmaterial. Vi stämmer av pris och tid innan du bokar."
      leadPriceExample={`65 m² varannan vecka, ${recurringPrice} efter RUT eller ${formatSek(examples[1].estimate.beforeRut)} före RUT per besök, inklusive moms. Tre rum, ett badrum och eget städmaterial, utan tillval.`}
      priceText="Exemplet gäller en bostad i normalt skick med enkel åtkomst och parkering. Extra badrum, husdjur och städmaterial från oss kan påverka ditt pris."
      bullets={["För privatpersoner i Stockholm", "Engång eller återkommande städning", "Pris före och efter RUT", "Bokning med tydlig sammanfattning"]}
      included={["Dammsugning och avtorkning av vardagsytor enligt överenskommelse", "Kök och badrum utifrån vald omfattning", "Möjlighet att välja till exempel ugn, kyl/frys, balkong och fönsterputs", "Tydligt underlag innan tid och pris bekräftas"]}
      faq={faq}
    />
  );
}
