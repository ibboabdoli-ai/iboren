import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import ServicePage from "../ServicePage";

export const metadata: Metadata = publicPageMetadata("/tjanster/fonsterputs", {
  title: "Fönsterputs – beräkna pris efter antal fönster | Iboren",
  description: "Hur mycket kostar fönsterputs i Södertälje eller Stockholm? Ange antal fönster och välj insida, utsida eller båda sidor. Be om offert utan konto.",
});

export default function Page() {
  return (
    <ServicePage service={{
      title: "Fönsterputs",
      intro: "Vill du få insidan, utsidan eller båda sidor putsade? Ange hur många fönster du har i Södertälje eller Stockholm för att se ett uppskattat pris.",
      priceText: "Antalet fönster, vilka sidor du väljer och hur lätt vi kommer åt glaset påverkar priset. Ange även om du vill ha balkongglas putsat.",
      included: [
        "Puts av de fönster och sidor du väljer",
        "Balkongglas om du väljer till det",
        "Avstämning av våningsplan och åtkomst före bokning"
      ],
      faq: [
        { question: "Behöver jag ange bostadens storlek?", answer: "Nej. För enbart fönsterputs utgår vi från fönstren. Beskriv gärna i meddelandet om något fönster är svårt att nå." },
        { question: "Kan jag beställa fönsterputs separat?", answer: "Ja, du kan be om en offert för enbart fönsterputs eller välja det som tillval när du beställer städning." }
      ]
    }} />
  );
}
