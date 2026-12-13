import EnglishInfoPage from "../../EnglishInfoPage";
import { publicPageMetadata } from "../../lib/siteMetadata";

const urlPath = "/en/cleaning-stockholm";
const title = "Cleaning in Stockholm";
const description = "Choose a cleaning service in Stockholm. Get a price estimate for your home, plan a move or request a monthly quote for your office.";

export const metadata = publicPageMetadata(urlPath, { title: `${title} | Iboren`, description });

export default function CleaningStockholmPage() {
  return (
    <EnglishInfoPage
      title={title}
      city="Stockholm"
      urlPath={urlPath}
      swedishHref="/stadning-stockholm"
      eyebrow="Local cleaning services"
      description={description}
      points={[]}
      priceText="Private cleaning estimates include VAT. The time needed depends on access, the condition of the property and your choice of extras."
      faq={[
        { q: "Can I request cleaning in Stockholm without an account?", a: "Yes. Choose Get a quote next to your service. Stockholm and the service will already be selected. Add your address, preferred date and contact details." },
        { q: "How do I plan cleaning in an apartment building?", a: "Tell us your floor, whether there is a lift and where we can park. For a move, include your inspection or handover deadline." },
        { q: "When is the booking confirmed?", a: "We check availability and agree on the time, scope and final price with you before you book." },
      ]}
    />
  );
}
