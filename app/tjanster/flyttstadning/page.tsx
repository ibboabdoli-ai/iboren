import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import ServicePage from "../ServicePage";

export const metadata: Metadata = publicPageMetadata("/tjanster/flyttstadning", {
  title: "Flyttstädning – beräkna pris och välj tillval | Iboren",
  description: "Flyttar du i Södertälje eller Stockholm? Beräkna pris utifrån bostadens storlek och skick, välj tillval och skicka en förfrågan utan konto.",
});

export default function Page() {
  return <ServicePage service={{ title: "Flyttstädning", intro: "Ska du lämna en bostad i Södertälje eller Stockholm? Ange storlek, önskat datum och om bostaden är tömd så att vi kan bedöma omfattningen av flyttstädningen.", priceText: "Prisindikationen bygger på yta, skick, badrum, om bostaden är möblerad, åtkomst och eventuella tillval. Slutligt pris bekräftas före start.", included: ["Kök och badrum enligt överenskommen omfattning", "Golvyta och andra tillgängliga ytor", "Tillval som fönster, balkong eller skåp anges i förfrågan", "Prisindikation innan du skickar förfrågan"], faq: [{ question: "Hur får jag pris för flyttstädning?", answer: "Ange bostadens yta, skick och tillval i prisberäknaren. Du får en indikation och kan sedan skicka en förfrågan." }, { question: "Behöver bostaden vara tom?", answer: "Ange om bostaden är tom eller möblerad. Det påverkar arbetsåtgången och prisindikationen." }] }} />;
}
