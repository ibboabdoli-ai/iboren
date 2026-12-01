import UnifiedBookingForm from "../../UnifiedBookingForm";
import { publicPageMetadata } from "../../lib/siteMetadata";

export const metadata = publicPageMetadata("/en/boka-utan-konto", {
  title: "Request cleaning without an account | Iboren",
  description: "Ask for a cleaning quote in Södertälje or Stockholm. Send your details without an account and confirm the price and time before booking."
});


export default function EnglishPublicBookingRequestPage() {
  return <UnifiedBookingForm language="en" />;
}
