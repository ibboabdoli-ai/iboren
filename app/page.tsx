import HomePage from "./HomePage";
import { publicPageMetadata } from "./lib/siteMetadata";
import StructuredData from "./StructuredData";

export const metadata = publicPageMetadata("/", {
  title: "Städning i Södertälje och Stockholm | Iboren",
  description: "Behöver du hemstädning, flyttstädning, kontorsstädning eller fönsterputs i Södertälje eller Stockholm? Se uppskattat pris eller skicka en förfrågan utan konto."
});

export default function Page() {
  return <><StructuredData /><HomePage /></>;
}
