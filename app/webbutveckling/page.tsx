import WebsiteDevelopmentPage from "../WebsiteDevelopmentPage";
import { publicPageMetadata } from "../lib/siteMetadata";

export const metadata = publicPageMetadata("/webbutveckling", {
  title: "Bygga hemsida i Södertälje – Webbutveckling | Iboren",
  description: "Iboren utvecklar webbplatser för privatpersoner och företag. Berätta om din hemsida och få en dialog om innehåll, funktioner, omfattning, tid och pris."
});

export default function Page() {
  return <WebsiteDevelopmentPage language="sv" />;
}
