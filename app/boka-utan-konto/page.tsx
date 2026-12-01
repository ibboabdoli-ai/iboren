import UnifiedBookingForm from "../UnifiedBookingForm";
import { publicPageMetadata } from "../lib/siteMetadata";

export const metadata = publicPageMetadata("/boka-utan-konto", {
  title: "Skicka en städförfrågan utan konto | Iboren",
  description: "Be om pris och tid för städning i Södertälje eller Stockholm. Skicka en förfrågan utan konto och få slutligt pris innan du bokar."
});


export default function PublicBookingRequestPage() {
  return <UnifiedBookingForm language="sv" />;
}
