import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import ServicePage from "../ServicePage";

export const metadata: Metadata = publicPageMetadata("/tjanster/byggstadning", {
  title: "Byggstädning | Iboren",
  description: "Byggstädning i Södertälje och Stockholm efter renovering eller projekt.",
});

export default function Page() {
  return <ServicePage service={{ title: "Byggstädning", intro: "Byggstädning passar efter renovering, projekt eller arbete där ytor behöver göras redo igen.", priceText: "Priset beror på yta, skick och omfattning.", included: ["Ytor efter projekt", "Grovare rengöring", "Tydlig offert", "Planering innan start"], faq: [{ question: "När passar byggstädning?", answer: "Efter renovering, mindre projekt eller när lokaler behöver återställas." }] }} />;
}
