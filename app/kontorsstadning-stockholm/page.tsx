import { publicPageMetadata } from "../lib/siteMetadata";
import type { Metadata } from "next";
import LocalServicePage from "../LocalServicePage";

const faq = [
  { q: "Hur jämför vi månadspriset för ett eller två besök i veckan?", a: "Fyll i kontorets yta, antal toaletter och om det finns kök eller pentry. Välj först ett besök per vecka i prisberäknaren. Ändra sedan bara antalet besök till två för att se hur uppskattningen ändras." },
  { q: "Gäller RUT för kontorsstädning?", a: "Nej, företaget får inget RUT-avdrag för kontorsstädning." },
  { q: "Kan vi få pentryt städat oftare än mötesrummen?", a: "Ja, skriv vilka ytor ni vill ha städade vid varje besök och vilka som kan vänta. Vi går igenom förslaget med er och kommer överens om en checklista innan ni bokar." },
  { q: "Kan ni städa utanför kontorstid?", a: "Ange vilka dagar och tider som passar er. Vi kontrollerar tillgängligheten och kommer överens om tillträde separat. Skriv inga port- eller larmkoder i formuläret." }
];

export const metadata: Metadata = publicPageMetadata("/kontorsstadning-stockholm", {
  title: "Kontorsstädning i Stockholm – beräkna månadspris | Iboren",
  description: "Jämför månadspris för kontorsstädning i Stockholm med ett eller två besök i veckan. Ange yta, antal toaletter och pentry. Be om offert utan konto.",
  keywords: ["kontorsstädning Stockholm", "företagsstädning Stockholm", "städfirma företag Stockholm", "kontorsstäd Stockholm"],
});

export default function Page() {
  return (
    <LocalServicePage
      city="Stockholm" service="Kontorsstädning" slug="kontorsstadning-stockholm"
      title="Kontorsstädning i Stockholm"
      description="Jämför månadskostnaden för kontorsstädning i Stockholm och be om en offert utifrån era lokaler och önskade besök."
      intro="Ett eller två besök i veckan? Jämför månadskostnaden för ert kontor i Stockholm och be om en offert utan konto. Vi bekräftar tid och pris med er före bokning."
      priceText="Räkna på månadskostnaden med lokalens yta, antal besök per vecka, toaletter och pentry. Vi stämmer av tillträde, tider och slutpris med er."
      bullets={["Ange kontorets yta i m² och antal toaletter", "Välj om lokalen har kök eller pentry", "Jämför antal besök per vecka", "Ta med uppskattningen i er förfrågan utan RUT-avdrag"]}
      included={["Entré och arbetsplatser. Ange vilka ytor som ska vara fria för avtorkning.", "Toaletter och pentry. Markera vad som behöver göras vid varje besök.", "Mötesrum. Berätta hur ofta de används och när de är lediga.", "Gemensamma utrymmen. Ange vilka som ingår i er lokal och vilka fastighetsägaren sköter."]}
      faq={faq}
    />
  );
}
