import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import ServicePage from "../ServicePage";

export const metadata: Metadata = publicPageMetadata("/tjanster/kontorsstadning", {
  title: "Kontorsstädning – beräkna månadspris och be om offert | Iboren",
  description: "Se vad kontorsstädning i Södertälje eller Stockholm kan kosta per månad. Ange yta, antal toaletter och besök per vecka. Be om offert utan konto.",
});

export default function Page() {
  return (
    <ServicePage service={{
      title: "Kontorsstädning",
      intro: "Hur ofta behöver ni hjälp med arbetsplatser, mötesrum och pentry? Beräkna en månadskostnad för ert kontor i Södertälje eller Stockholm.",
      priceText: "Ange lokalens yta, antal toaletter och om det finns pentry. Ändra antalet besök per vecka för att jämföra olika upplägg.",
      included: [
        "Arbetsplatser och mötesrum enligt överenskommelse",
        "Entré och gemensamma ytor som ni vill ha städade",
        "Toaletter och pentry utifrån lokalens behov",
        "Överenskomna tider och rutiner för tillträde"
      ],
      faq: [
        { question: "Hur får vi en offert?", answer: "Fyll i uppgifterna om lokalen i prisberäknaren. Ta med uppskattningen i er förfrågan och ange vilka ytor som behöver extra tid." },
        { question: "Kan vi önska städning utanför kontorstid?", answer: "Skriv vilka dagar och tider som passar er och hur vi får tillträde till lokalen. Vi stämmer av tider och pris med er före bokning." }
      ]
    }} />
  );
}
